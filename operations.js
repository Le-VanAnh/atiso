const crypto=require('node:crypto')
const today=()=>new Date(Date.now()+25200000).toISOString().slice(0,10)
const check=(v,msg='Dữ liệu chưa hợp lệ')=>{if(!v)throw Error(msg)}
const clean=(v,n=150)=>String(v??'').trim().slice(0,n)
const money=n=>{n=Number(n||0);check(Number.isSafeInteger(n)&&n>=0&&n<=1e12,'Số tiền hoặc số lượng không hợp lệ');return n}
function date(v){if(!v)return '';check(/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().startsWith(v),'Ngày không hợp lệ');return v}
const windowOK=(a,b)=>{check(!a||!b||a<=b,'Ngày kết thúc phải sau ngày bắt đầu');return (!a||a<=today())&&(!b||b>=today())}
module.exports=({db,addCol,tx,auth,log,member,status,settings,SES,revoke})=>{
 const run=(q,...p)=>db.prepare(q).run(...p),get=(q,...p)=>db.prepare(q).get(...p),all=(q,...p)=>db.prepare(q).all(...p)
 for(const [table,cols] of Object.entries({products:'sku family variant dealFrom dealTo',orders:'worker expires gateway',members:'verified',chats:'assigned'}))
 for(const c of cols.split(' '))addCol(table,c,"TEXT DEFAULT ''")
 for(const [t,cols] of Object.entries({products:'cost sale',orders:'cost freight refunded'}))for(const c of cols.split(' '))addCol(t,c,'INTEGER DEFAULT 0')
 db.exec(`
 UPDATE products SET sku='HA-'||id WHERE sku='';
 CREATE UNIQUE INDEX IF NOT EXISTS skus ON products(sku COLLATE NOCASE) WHERE sku<>'';
 CREATE TABLE IF NOT EXISTS batches(id INTEGER PRIMARY KEY,pid INTEGER,label TEXT,made TEXT,expiry TEXT,cost INTEGER,remaining INTEGER CHECK(remaining>=0),UNIQUE(pid,label));
 CREATE INDEX IF NOT EXISTS batch_product ON batches(pid,expiry);
 CREATE TABLE IF NOT EXISTS picks(code TEXT,batch INTEGER,qty INTEGER,PRIMARY KEY(code,batch));
 CREATE TABLE IF NOT EXISTS timeline(id INTEGER PRIMARY KEY,code TEXT,actor TEXT,event TEXT,at TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE INDEX IF NOT EXISTS timeline_code ON timeline(code);
 CREATE TABLE IF NOT EXISTS cases15(code TEXT PRIMARY KEY,kind TEXT,reason TEXT,state TEXT DEFAULT 'Chờ duyệt',note TEXT DEFAULT '',restock INTEGER DEFAULT 0,at TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS payout(id INTEGER PRIMARY KEY,code TEXT,amount INTEGER,reference TEXT UNIQUE,actor TEXT,at TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS offers(code TEXT PRIMARY KEY,start TEXT,stop TEXT,sku TEXT,email TEXT,free INTEGER);
 CREATE TABLE IF NOT EXISTS ads(day TEXT,source TEXT,campaign TEXT,amount INTEGER,PRIMARY KEY(day,source,campaign));
 CREATE TABLE IF NOT EXISTS pages15(slug TEXT PRIMARY KEY,title TEXT,body TEXT,image TEXT,pid INTEGER,active INTEGER);
 CREATE TABLE IF NOT EXISTS traffic(day TEXT,session TEXT,source TEXT,campaign TEXT,PRIMARY KEY(day,session,source,campaign));
 CREATE TABLE IF NOT EXISTS cod15(ref TEXT PRIMARY KEY,code TEXT UNIQUE);
 CREATE TABLE IF NOT EXISTS clicks15(code TEXT PRIMARY KEY,gclid TEXT,gbraid TEXT,wbraid TEXT,fbclid TEXT);
 CREATE TABLE IF NOT EXISTS reminders(buyer INTEGER PRIMARY KEY,cart TEXT,updated TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE INDEX IF NOT EXISTS expires_idx ON orders(expires) WHERE expires<>'';
 CREATE INDEX IF NOT EXISTS assigned_worker ON orders(worker);
 CREATE TRIGGER IF NOT EXISTS batch_guard BEFORE UPDATE OF stock ON products
 WHEN new.stock < (SELECT coalesce(sum(remaining),0) FROM batches WHERE pid=new.id)
 BEGIN SELECT RAISE(ABORT,'Cần xuất theo lô. Không thể giảm tồn xuống dưới số lượng trong lô.'); END;
 CREATE TRIGGER IF NOT EXISTS default_sku AFTER INSERT ON products WHEN new.sku='' BEGIN UPDATE products SET sku='HA-'||new.id WHERE id=new.id; END;
 `)
 const mail=require('./mail')({db,run,get,all,check,clean,member,log,revoke})
 const gateway=require('./payment')({db,run,get,check,clean,tx})
 const event=(code,actor,text)=>run('INSERT INTO timeline(code,actor,event) VALUES(?,?,?)',code,actor,text)
 const byCode=code=>get('SELECT * FROM orders WHERE code=?',code)
 const sale=p=>p.sale>0&&p.sale<p.price&&windowOK(p.dealFrom,p.dealTo)?p.sale:p.price
 let sold={},next=0
 function catalog(){
 if(Date.now()>next){
 sold=Object.fromEntries(all("SELECT j.value->>'id' pid,sum(j.value->>'qty') n FROM orders o,json_each(o.items) j WHERE o.status='Hoàn thành' GROUP BY 1").map(x=>[x.pid,x.n]))
 next=Date.now()+60000
 }
 const rows=all(`SELECT p.*,p.stock-coalesce((SELECT sum(remaining) FROM batches WHERE pid=p.id AND expiry<?),0) available FROM products p WHERE visible=1 AND deleted=0 ORDER BY p.id`,today())
 return rows.map(({cost,available,...p})=>({...p,sold:sold[p.id]||0,stock:available,price:sale(p),basePrice:p.price}))
 }
 function pick(p,q,code,dry){
 let left=q,cost=0,free=p.stock
 const batches=all('SELECT * FROM batches WHERE pid=? AND remaining>0 ORDER BY expiry,id',p.id)
 for(const lot of batches){
 free-=lot.remaining
 if(lot.expiry<today()||!left)continue
 const n=Math.min(lot.remaining,left);cost+=n*lot.cost;left-=n
 if(!dry){run('UPDATE batches SET remaining=remaining-? WHERE id=?',n,lot.id);run('INSERT INTO picks VALUES(?,?,?)',code,lot.id,n)}
 }
 check(left<=free,'Hết hàng có thể bán hoặc lô đã hết hạn.');return cost+left*p.cost
 }
 function restore(o){
 for(const i of JSON.parse(o.items))run('UPDATE products SET stock=stock+? WHERE id=?',i.qty,i.id)
 run('UPDATE batches SET remaining=remaining+(SELECT qty FROM picks WHERE code=? AND batch=batches.id) WHERE id IN (SELECT batch FROM picks WHERE code=?)',o.code,o.code)
 }
 function created(code,buyer,cost,method,ad){
 if(ad&&typeof ad==='object'){
 const ids=['gclid','gbraid','wbraid','fbclid'].map(k=>/^[A-Za-z0-9_-]{1,500}$/.test(ad[k]||'')?String(ad[k]):'')
 if(ids.some(Boolean))run('INSERT INTO clicks15 VALUES(?,?,?,?,?)',code,...ids)
 }
 const mins=Math.round(Math.max(5,Math.min(10080,Number(process.env.HOLD_MINUTES)||60)))
 const gateway=['vnpay','momo','zalopay'].includes(method)?method:''
 run("UPDATE orders SET cost=?,gateway=?,expires=CASE WHEN ?='cod' THEN '' ELSE datetime('now',?) END WHERE code=?",cost,gateway,method,'+'+mins+' minutes',code)
 if(buyer)run('DELETE FROM reminders WHERE buyer=?',buyer)
 event(code,'Hệ thống','Tạo đơn và trừ kho');mail.notify(code,'Đã nhận đơn')
 }
 function expire(){
 const rows=all("SELECT id FROM orders WHERE expires<>'' AND expires<=CURRENT_TIMESTAMP AND status='Mới' AND paid='' AND tracking='' AND booking='' LIMIT 500")
 for(const r of rows)try{status(r.id,'Đã hủy','Hết hạn thanh toán')}catch(e){console.error(e.message)}
 }
 setInterval(expire,60000).unref()
 function conditions(code,items,buyer){
 const v=get('SELECT * FROM offers WHERE code=?',code)
 if(!v)return {}
 return {free:v.free,invalid:!windowOK(v.start,v.stop)||(v.sku&&!items.some(i=>i.sku===v.sku))||(v.email&&get("SELECT email FROM members WHERE verified<>'' AND id=?",buyer||0)?.email!==v.email)}
 }
 const stockReason=(r,fn)=>{run('UPDATE context SET reason=?',r);fn();run("UPDATE context SET reason='Sửa sản phẩm'")}
 function edit(b){
 const id=money(b.id),sku=clean(b.sku,50).toUpperCase(),p=get('SELECT * FROM products WHERE id=? AND deleted=0',id)
 check(p&&/^[A-Z0-9._-]+$/.test(sku),'SKU cần chữ, số hoặc . _ -')
 check(!/^HA-[0-9]+$/.test(sku)||sku==='HA-'+id,'SKU dạng HA-số dành cho hệ thống');check(!money(b.sale)||money(b.sale)<p.price,'Giá ưu đãi phải thấp hơn giá gốc')
 windowOK(date(b.start),date(b.stop))
 run('UPDATE products SET sku=?,family=?,variant=?,sale=?,dealFrom=?,dealTo=?,cost=? WHERE id=?',sku,clean(b.family),clean(b.variant),money(b.sale),date(b.start),date(b.stop),money(b.cost),id)
 }
 function metrics(b){
 const from=date(b.from)||today().slice(0,8)+'01',to=date(b.to)||today()
 check(from<=to)
 const args=[from,to],where="created>=datetime(?,'-7 hours') AND created<datetime(?,'+17 hours')"
 const sum=get(`SELECT count(*) orders,count(distinct phone) buyers, count(*) FILTER(WHERE status='Hoàn thành') done,
 count(*) FILTER(WHERE status='Đã hủy') cancelled,
 count(*) FILTER(WHERE status='Hoàn thành' AND payment='COD' AND paid='') cod,
 sum(CASE WHEN status='Hoàn thành' THEN total ELSE 0 END) gross,
 sum(CASE WHEN status='Hoàn thành' THEN refunded ELSE 0 END) refunds,
 sum(CASE WHEN status='Hoàn thành' THEN cost ELSE 0 END) costs,sum(freight) fees FROM orders WHERE ${where}`,...args)
 const spend=get('SELECT sum(amount) spend FROM ads WHERE day BETWEEN ? AND ?',...args).spend||0
 const visits=get('SELECT count(*) n FROM traffic WHERE day BETWEEN ? AND ?',...args).n
 const channels=all(`WITH sales AS (SELECT source,campaign,count(*) n,sum(CASE WHEN status='Hoàn thành' THEN total-refunded ELSE 0 END) net,count(*) FILTER(WHERE status='Hoàn thành') done FROM orders WHERE ${where} GROUP BY 1,2), spend AS (SELECT source,campaign,sum(amount) cost FROM ads WHERE day BETWEEN ? AND ? GROUP BY 1,2)
 SELECT source,campaign,n,net,done,cost FROM sales FULL OUTER JOIN spend USING(source,campaign) ORDER BY net DESC`,...args,...args)
 return {...sum,spend,visits,from,to,channels,returns:get("SELECT count(*) n FROM cases15 JOIN orders USING(code) WHERE "+where,...args).n,staff:all("SELECT worker,count(*) n,count(*) FILTER(WHERE status='Hoàn thành') done FROM orders WHERE "+where+" GROUP BY worker",...args)}
 }
 async function handle(req,res,u,b,send){
 const me=auth(req),buyer=member(req),ok=(x={ok:true})=>send(200,x),owner=me?.role==='owner'
 if(u.startsWith('/api/v15/pay/'))return gateway.handle(req,res,u,b,send)
 if(req.method!=='POST')return send(405,{error:'Cần POST'})
 const a=u.slice('/api/v15/'.length)
 if(a.startsWith('mail/'))return mail.handle(a.slice(5),req,b,me,buyer,send)
 if(a==='public')return ok({pages:all('SELECT * FROM pages15 WHERE active=1'),payments:gateway.enabled(),sandbox:process.env.PAY_MODE==='sandbox',reviews:all('SELECT product,stars,body,blocks251 FROM reviews WHERE visible=1 ORDER BY rowid DESC LIMIT 6')})
 if(a==='visit'){
 check(/^[a-zA-Z0-9-]{16,50}$/.test(b.session))
 run('INSERT OR IGNORE INTO traffic VALUES(?,?,?,?)',today(),b.session,clean(b.source)||'direct',clean(b.campaign));return ok()
 }
 if(a==='cart'){
 if(buyer){if(Array.isArray(b.items)&&b.items.length)run('INSERT OR REPLACE INTO reminders VALUES(?,?,CURRENT_TIMESTAMP)',buyer.id,JSON.stringify(b.items.slice(0,20).map(x=>[money(x.id),money(x.qty)])));else run('DELETE FROM reminders WHERE buyer=?',buyer.id)}
 return ok()
 }
 if(a==='request'){
 const o=byCode(clean(b.code))
 check(buyer&&o&&o.buyer===buyer.id,'Vui lòng đăng nhập vào tài khoản mua hàng')
 if(b.kind==='Hủy'){
 check(o.status==='Mới'&&!o.paid&&!o.tracking&&!o.booking,'Liên hệ cửa hàng để xử lý đơn đã xác nhận hoặc đã thu tiền')
 status(o.id,'Đã hủy','Khách hàng')
 }else{
 check(o.status==='Hoàn thành'&&['Đổi','Trả'].includes(b.kind)&&clean(b.reason),'Kiểm tra đơn và lý do')
 check(run('INSERT OR IGNORE INTO cases15(code,kind,reason) VALUES(?,?,?)',o.code,b.kind,clean(b.reason,500)).changes,'Đã có yêu cầu')
 event(o.code,'Khách hàng',b.kind+' · '+clean(b.reason))
 }
 return ok()
 }
 if(a==='my'){
 if(!buyer)return send(401,{error:'Đăng nhập lại'})
 return ok({verified:!!buyer.verified,cases:all('SELECT c.* FROM cases15 c JOIN orders o USING(code) WHERE o.buyer=?',buyer.id)})
 }
 if(!me||me.role==='partner')return send(403,{error:'Thiếu quyền'})
 if(!owner&&!['assign','history','dispatch','batch','work','lot','lotOut','lots','case','cases','memo'].includes(a))return send(403,{error:'Chỉ admin'})
 const id=money(b.id),who=me.username
 if(a==='history')return ok({events:all('SELECT * FROM timeline WHERE code=? ORDER BY id DESC',clean(b.code)),lots:all('SELECT label,expiry,qty FROM picks JOIN batches ON batches.id=picks.batch WHERE code=?',clean(b.code))})
 if(a==='work')return ok({people:all("SELECT username FROM users WHERE active=1 AND role IN ('staff','owner')"),overdue:get("SELECT count(*) n FROM orders WHERE status IN('Mới','Đã xác nhận') AND created<datetime('now','-24 hours')").n})
 if(a==='conversions'){
 const from=date(b.from)||today().slice(0,8)+'01',to=date(b.to)||today()
 return ok(all(`SELECT code,gclid,gbraid,wbraid,fbclid,datetime(created,'+7 hours') placed,total-refunded net FROM clicks15 JOIN orders USING(code) WHERE created>=datetime(?,'-7 hours') AND created<datetime(?,'+17 hours') AND status='Hoàn thành' ORDER BY created`,from,to))
 }
 if(a==='metrics')return ok(metrics(b))
 if(a==='lots')return ok(all('SELECT b.*,p.name,p.sku FROM batches b JOIN products p ON p.id=b.pid ORDER BY b.expiry'))
 if(a==='cases')return ok(all("SELECT c.*,o.total,o.refunded FROM cases15 c JOIN orders o USING(code) ORDER BY c.rowid DESC LIMIT 300"))
 if(a==='manage')return ok({receipts:all('SELECT * FROM receipts15 ORDER BY rowid DESC LIMIT 200'),pages:all('SELECT * FROM pages15'),offers:all('SELECT * FROM offers'),cod:all("SELECT code,total,paid,carrier,tracking FROM orders WHERE status='Hoàn thành' AND payment='COD' AND paid='' ORDER BY id LIMIT 300"),refunds:all('SELECT * FROM payout ORDER BY id DESC LIMIT 200'),abandoned:all("SELECT m.email,r.* FROM reminders r JOIN members m ON m.id=r.buyer WHERE r.updated<datetime('now','-1 hour') ORDER BY updated DESC LIMIT 100")})
 if(a==='batch'){
 check(Array.isArray(b.rows)&&b.rows.length&&b.rows.length<=100)
 return ok(b.rows.map(r=>{
 try{
 const o=get('SELECT * FROM orders WHERE id=?',money(r.id))
 check(o&&o.status===r.before,'Đơn vừa thay đổi')
 if(b.action==='assign'){
 const worker=owner?clean(b.worker):who
 check(!['Hoàn thành','Đã hủy'].includes(o.status)&&get("SELECT id FROM users WHERE active=1 AND role<>'partner' AND username=?",worker),'Không thể phân công')
 check(owner||!o.worker||o.worker===who,'Đã có người nhận')
 run('UPDATE orders SET worker=? WHERE id=?',worker,o.id);event(o.code,who,'Giao cho '+worker)
 }else{
 check(owner||!o.worker||o.worker===who,'Đã có người nhận')
 check(['Đã xác nhận','Đang đóng gói','Chờ lấy hàng','Đang giao','Hoàn thành'].includes(b.action))
 check(o.payment==='COD'||o.paid,'Chưa thanh toán')
 status(o.id,b.action,who)
 }
 return {code:o.code,ok:true}
 }catch(err){return {id:r.id,error:err.message}}
 }))
 }
 return tx(()=>{
 const code=clean(b.code).toUpperCase()
 if(a==='case'){check(code,'Nhập mã đơn hàng.');check(clean(b.reason),'Nhập lý do đổi trả.')}
 const o=byCode(code)
 if(a==='edit')edit(b)
 else if(a==='import'){
 check(Array.isArray(b.rows)&&b.rows.length&&b.rows.length<=300)
 for(const row of b.rows)edit(row)
 }else if(a==='lot'){
 check(clean(b.label),'Nhập mã lô.')
 check(b.made,'Chọn ngày sản xuất.')
 check(b.expiry,'Chọn hạn dùng.')
 check(Number.isSafeInteger(Number(b.qty))&&Number(b.qty)>0,'Số lượng nhập phải là số nguyên dương.')
 const n=money(b.qty),made=date(b.made),end=date(b.expiry)
 check(made<=today(),'Ngày sản xuất không được sau hôm nay.')
 check(end>=today(),'Hạn dùng đã qua.')
 check(n&&clean(b.label)&&made&&end&&made<=today()&&end>=today()&&get('SELECT id FROM products WHERE id=? AND deleted=0',id),'Kiểm tra lô, ngày và số lượng')
 run('INSERT INTO batches(pid,label,made,expiry,cost,remaining) VALUES(?,?,?,?,?,?)',id,clean(b.label),made,end,money(b.cost),n)
 stockReason('Nhập lô '+clean(b.label),()=>run('UPDATE products SET stock=stock+? WHERE id=?',n,id))
 }else if(a==='lotOut'){
 const lot=get('SELECT * FROM batches WHERE id=?',id),n=money(b.qty)
 check(lot&&n>0&&lot.remaining>=n&&clean(b.reason))
 run('UPDATE batches SET remaining=remaining-? WHERE id=?',n,id)
 stockReason('Xuất lô '+lot.label+' '+clean(b.reason),()=>run('UPDATE products SET stock=stock-? WHERE id=?',n,lot.pid))
 }else if(a==='offer'){
 const code=clean(b.voucher).toUpperCase()
 check(code,'Nhập mã giảm giá.')
 check(get('SELECT code FROM vouchers WHERE code=?',code),'Không tìm thấy mã giảm giá. Tạo mã trước khi đặt điều kiện.')
 windowOK(date(b.start),date(b.stop))
 run('INSERT OR REPLACE INTO offers VALUES(?,?,?,?,?,?)',code,date(b.start),date(b.stop),clean(b.sku).toUpperCase(),clean(b.email).toLowerCase(),b.free?1:0)
 }else if(a==='spend'){
 check(date(b.day)&&clean(b.source))
 run('INSERT OR REPLACE INTO ads VALUES(?,?,?,?)',b.day,clean(b.source),clean(b.campaign),money(b.amount))
 }else if(a==='page'){
 check(typeof b.slug==='string'&&/^[a-z0-9-]{2,60}$/.test(b.slug),'Đường dẫn cần 2–60 chữ thường, chữ số hoặc dấu gạch ngang.')
 check(clean(b.title),'Nhập tiêu đề trang.')
 check(!b.image||/^((\/img|\/up)\/|https:\/\/)/.test(b.image),'Ảnh phải dùng HTTPS hoặc đường dẫn /img/ hay /up/.')
 check(!money(b.pid)||get('SELECT id FROM products WHERE id=? AND visible=1 AND deleted=0',money(b.pid)),'Sản phẩm không hiển thị')
 run('INSERT OR REPLACE INTO pages15 VALUES(?,?,?,?,?,?)',b.slug,clean(b.title),clean(b.body,8000),clean(b.image,500),money(b.pid),b.active?1:0)
 }else{
 check(o,'Không tìm thấy đơn')
 if(a==='case'){
 check(o.status==='Hoàn thành'&&clean(b.reason)&&['Đổi','Trả'].includes(b.kind))
 run('INSERT INTO cases15(code,kind,reason) VALUES(?,?,?)',code,b.kind,clean(b.reason))
 }else if(a==='decision'){
 const c=get('SELECT * FROM cases15 WHERE code=?',code)
 const allowed={'Chờ duyệt':['Đồng ý','Từ chối'],'Đồng ý':['Đã nhận hàng'],'Đã nhận hàng':['Đã xử lý']}
 check(c&&allowed[c.state]?.includes(b.state),'Sai bước đổi trả')
 const put=b.state==='Đã nhận hàng'&&b.restock&&!c.restock
 if(put)stockReason('Khách trả '+code,()=>restore(o))
 run('UPDATE cases15 SET state=?,note=?,restock=? WHERE code=?',b.state,clean(b.note),put?1:c.restock,code)
 }else if(a==='refund'){
 const n=money(b.amount)
 check(n&&n<=o.total-o.refunded&&o.paid&&clean(b.reference),'Kiểm tra số tiền đã thu, đã hoàn và mã giao dịch')
 run('INSERT INTO payout(code,amount,reference,actor) VALUES(?,?,?,?)',code,n,clean(b.reference),who)
 run('UPDATE orders SET refunded=refunded+? WHERE code=?',n,code)
 }else if(a==='reconcile'){
 check(o.payment==='COD'&&o.status==='Hoàn thành'&&!o.paid&&money(b.amount)===o.total&&clean(b.reference),'Thu hộ chưa khớp')
 check(run('INSERT OR IGNORE INTO cod15 VALUES(?,?)',clean(b.reference),code).changes,'Mã thu hộ đã được ghi nhận')
 run('UPDATE orders SET paid=?,freight=? WHERE code=?','COD '+clean(b.reference),money(b.freight),code)
 }else if(a==='fee')run('UPDATE orders SET freight=? WHERE code=?',money(b.freight),code)
 else if(a==='memo')check(clean(b.note))
 else bad()
 event(code,who,[a,b.kind,b.reason,b.state,b.note,b.reference,b.amount].filter(Boolean).map(v=>clean(v)).join(' · '))
 }
 log(me,a+' '+(code||id));return ok()
 })
 }
 function bad(){throw Error('Thao tác không hợp lệ')}
 return {handle,created,catalog,sale,pick,restore,event,expire,conditions,gateway,mail}
}
