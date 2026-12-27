const fs=require('node:fs'),crypto=require('node:crypto')
const env=process.env
module.exports=({db,tx,addCol,log,settings,catalog})=>{
 const run=(q,...a)=>db.prepare(q).run(...a),get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a)
 for(const k of ['paid','tracking','carrier','delivery','booking'])addCol('orders',k,"TEXT DEFAULT ''")
 db.exec(`
 CREATE TABLE IF NOT EXISTS transfers(ref TEXT PRIMARY KEY,code TEXT,amount INTEGER,result TEXT,at TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS movements(id INTEGER PRIMARY KEY,product INTEGER,delta INTEGER,balance INTEGER,reason TEXT,at TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS customers(phone TEXT PRIMARY KEY,note TEXT);
 CREATE TABLE IF NOT EXISTS chats(id INTEGER PRIMARY KEY,room TEXT,sender TEXT,body TEXT,at TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE INDEX IF NOT EXISTS chat_room ON chats(room,id);
 CREATE INDEX IF NOT EXISTS phone_lookup ON orders(phone);
 CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY,title TEXT,body TEXT,visible INTEGER);
 CREATE TABLE IF NOT EXISTS reviews(code TEXT,product INTEGER,stars INTEGER,body TEXT,visible INTEGER,PRIMARY KEY(code,product));
 CREATE TABLE IF NOT EXISTS subscribers(email TEXT PRIMARY KEY,at TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS context(reason TEXT);
 DELETE FROM context;
 INSERT INTO context VALUES('Sửa sản phẩm');
 CREATE TRIGGER IF NOT EXISTS opening AFTER INSERT ON products BEGIN INSERT INTO movements(product,delta,balance,reason) VALUES(new.id,new.stock,new.stock,'Tạo sản phẩm'); END;
 CREATE TRIGGER IF NOT EXISTS movement AFTER UPDATE OF stock ON products WHEN old.stock<>new.stock BEGIN
 INSERT INTO movements(product,delta,balance,reason) SELECT new.id,new.stock-old.stock,new.stock,reason FROM context; END;
 INSERT INTO movements(product,delta,balance,reason) SELECT id,stock,stock,'Số dư đầu v7' FROM products WHERE NOT EXISTS(SELECT 1 FROM movements WHERE product=products.id);`)
 for(const table of ['posts','reviews'])addCol(table,'blocks251',"TEXT DEFAULT '[]'")
 const clean=(v,n=300)=>String(v??'').trim().slice(0,n)
 const fail=m=>{throw Error(m)}
 const rooms=new Map()
 function limit(key,n){
 const now=Date.now(),v=rooms.get(key)
 if(!v||now>v.until)rooms.set(key,{until:now+60000,count:1})
 else if(++v.count>n)fail('Vui lòng chờ một phút rồi thử lại.')
 }
 const backup=()=>{
 fs.mkdirSync('data/backups',{recursive:true})
 const name='shop-'+new Date().toISOString().replace(/[:.]/g,'-')+'.db'
 db.exec("VACUUM INTO 'data/backups/"+name+"'")
 for(const f of fs.readdirSync('data/backups').filter(x=>/^shop-[0-9TZ-]+\.db$/.test(x)).sort().slice(0,-14))fs.unlinkSync('data/backups/'+f)
 return name
 }
 function daily(){try{if(!fs.existsSync('data/backups')||!fs.readdirSync('data/backups').some(f=>f.startsWith('shop-'+new Date().toISOString().slice(0,10))))backup()}catch(e){console.error('Backup',e.message)}}
 if(!process.env.DATABASE_URL){daily();setInterval(daily,3600000).unref()}
 const paid=o=>!!o.paid
 const busy=new Set()
 function crm(b){
 const q='%'+String(b.q||'').trim()+'%'
 return all(`SELECT t.*,p.name,coalesce(c.note,'') note FROM
 (SELECT phone,max(id) last,count(*) count,sum(CASE WHEN status='Hoàn thành' THEN total ELSE 0 END) spent FROM orders GROUP BY phone) t
 JOIN orders p ON p.id=t.last LEFT JOIN customers c ON c.phone=t.phone
 WHERE p.name LIKE ? OR p.phone LIKE ? ORDER BY t.last DESC LIMIT 51 OFFSET ?`,q,q,Math.max(0,parseInt(b.page)||0)*50)
 }
 async function handle({req,u,b,raw,me,send}){
 const ok=d=>send(200,d||{ok:true}),owner=me?.role==='owner'
 if(req.method!=='POST')return send(405,{error:'Cần POST'})
 const ip=(req.clientIP||req.socket.remoteAddress)
 if(u==='/api/v7/sepay'){
 const t=req.headers['x-sepay-timestamp'],sig=req.headers['x-sepay-signature']||''
 const expected='sha256='+crypto.createHmac('sha256',env.SEPAY_SECRET||'').update(t+'.'+raw).digest('hex')
 if(!env.SEPAY_SECRET||!/^\d+$/.test(t)||Math.abs(Date.now()/1000-Number(t))>300||!/^sha256=[a-f0-9]{64}$/.test(sig)||!crypto.timingSafeEqual(Buffer.from(sig),Buffer.from(expected)))return send(403,{success:false})
 if(!b.id||b.transferType!=='in'||!settings().account||String(b.accountNumber)!==settings().account||!Number.isSafeInteger(b.transferAmount)||b.transferAmount<=0)return send(400,{success:false})
 tx(()=>{
 const ref=String(b.id)
 if(get('SELECT 1 FROM transfers WHERE ref=?',ref))return
 const codes=[...new Set((clean(b.code)+' '+clean(b.content,2000)).toUpperCase().match(/HA[A-F0-9]{8}(?![A-Z0-9])/g)||[])]
 const code=codes.length===1?codes[0]:'',o=get('SELECT * FROM orders WHERE code=?',code)
 const match=o&&!o.gateway&&o.payment==='Chuyển khoản'&&!paid(o)&&o.total===b.transferAmount&&o.status!=='Đã hủy'
 if(match)run("UPDATE orders SET paid='SePay' WHERE code=?",code)
 run('INSERT INTO transfers(ref,code,amount,result) VALUES(?,?,?,?)',ref,code,b.transferAmount,match?'Đã khớp':'Cần kiểm tra')
 })
 return ok({success:true})
 }
 if(u==='/api/v7/public')return ok({posts:all('SELECT * FROM posts WHERE visible=1 ORDER BY id DESC'),reviews:all('SELECT product,stars,body,blocks251 FROM reviews WHERE visible=1'),ga:/^G-[A-Z0-9]+$/.test(env.GA_ID)?env.GA_ID:''})
 if(u==='/api/v7/news'){
 limit(ip+'news',10);const email=clean(b.email).toLowerCase()
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))fail('Email không hợp lệ')
 if(b.unsubscribe)run('DELETE FROM subscribers WHERE email=?',email)
 else if(b.consent)run('INSERT OR IGNORE INTO subscribers(email) VALUES(?)',email)
 else fail('Cần đồng ý nhận tin')
 return ok()
 }
 if(u==='/api/v7/lookup'||u==='/api/v7/review'){
 limit(ip+'lookup',20)
 if(!/^0[35789]\d{8}$/.test(clean(b.phone)))fail('Nhập 10 chữ số di động bắt đầu bằng 03, 05, 07, 08 hoặc 09.')
 const o=get('SELECT code,items,status,total,created,paid,carrier,tracking,delivery,payment FROM orders WHERE code=? AND phone=?',clean(b.code).toUpperCase(),clean(b.phone))
 if(!o)fail('Kiểm tra lại mã đơn và số điện thoại.')
 const items=JSON.parse(o.items)
 if(u.endsWith('review')){
 if(o.status!=='Hoàn thành'||!items.some(i=>i.id===Number(b.product))||!/[1-5]/.test(b.stars)||String(b.stars).length!==1||!clean(b.body))fail('Chỉ đánh giá sản phẩm đã nhận.')
 if(!run('INSERT OR IGNORE INTO reviews(code,product,stars,body,visible) VALUES(?,?,?,?,0)',o.code,Number(b.product),Number(b.stars),clean(b.body)).changes)fail('Đã gửi đánh giá cho sản phẩm này.')
 return ok()
 }
 return ok({...o,items})
 }
 if(u==='/api/v7/chat'){
 if(typeof b.room!=='string'||!/^[a-f0-9]{32}$/.test(b.room))fail('Phiên hỗ trợ không hợp lệ')
 const body=clean(b.body,700)
 if(body){
 limit(ip+'chat',15)
 run('INSERT INTO chats(room,sender,body) VALUES(?,?,?)',b.room,'Khách',body)
 if(b.ai){
 const products=catalog().map(({name,price,spec,stock,variant})=>({name,price,spec,stock,variant}))
 let answer='Danh mục hiện có\n'+products.map(p=>p.name+' · '+(p.price?p.price.toLocaleString('vi-VN')+' ₫'+(p.stock?'':' (hết hàng)'):'chưa mở bán')).join('\n')+'\nPhí giao 35.000 ₫. Miễn phí khi tiền hàng trên 1.000.000 ₫. Chọn Nhân viên để được tư vấn thêm.',sender='Trả lời tự động'
 const topic=body.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').toLowerCase()
 const rules=[
 [/chua |benh|thuoc|gan |thai ky|cong dung|dieu tri/,'Hoàng An không tư vấn điều trị. Hãy hỏi chuyên gia y tế và kiểm tra thành phần trên nhãn.'],
 [/ocop|chung nhan|chung chi/,'Cao Atiso Hoàng An tham gia kỳ đánh giá OCOP Lâm Đồng đợt 1 năm 2026. Chưa có thông tin xác nhận hạng sao. Xem hồ sơ tại mục Tại cơ sở Hoàng An.'],
 [/thanh phan|cach pha|cach dung|lieu luong|bao quan|han dung/,/\bong\b/.test(topic)?'Hãy xem thành phần và cách dùng trên đúng hộp cao ống hoặc chọn Nhân viên. Hướng dẫn pha cao hũ không áp dụng cho cao ống.':'Cao hũ gồm lá atisô tươi và chất bảo quản INS 211. Pha 3 g cao với 150–200 ml nước ấm. Để nơi khô thoáng, tránh nắng. Hạn dùng theo nhãn từng lô.'],
 [/nguon goc|vung trong|xuat xu/,'Hồ sơ cao hũ ghi nhận nguyên liệu từ Lâm Đồng. Cơ sở chế biến tại Lạc Dương.'],
 [/ctv|cong tac vien/,'Đăng nhập Tài khoản và gửi hồ sơ CTV. Hiện chỉ ghi nguồn đơn, chưa tính hoa hồng.']]
 const match=rules.find(([re])=>re.test(topic))
 if(match)answer=match[1]
 else if(env.OPENAI_API_KEY)try{
 const r=await fetch('https://api.openai.com/v1/chat/completions',{method:'POST',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+env.OPENAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:env.OPENAI_MODEL||'gpt-4.1-mini',max_completion_tokens:320,messages:[{role:'system',content:'Trả lời ngắn tiếng Việt chỉ dựa trên danh mục và FAQ sau. Không tư vấn y tế, không khẳng định công dụng, không nhận tiền, không tra đơn. Thiếu dữ liệu thì mời gặp nhân viên. '+JSON.stringify([products,settings().faq,settings().about,settings().region])},{role:'user',content:body}]})})
 const a=(await r.json()).choices?.[0]?.message?.content
 if(a){answer=a;sender='AI'}
 }catch{}
 run('INSERT INTO chats(room,sender,body) VALUES(?,?,?)',b.room,sender,answer)
 }
 }
 return ok(all('SELECT sender,body,at FROM chats WHERE room=? ORDER BY id DESC LIMIT 60',b.room).reverse())
 }
 if(!me)return send(401,{error:'Cần đăng nhập lại'})
 if(u==='/api/v7/clients')return ok(crm(b))
 if(u==='/api/v7/history')return ok(all('SELECT code,created,status,total FROM orders WHERE phone=? ORDER BY id DESC LIMIT 51 OFFSET ?',b.phone,50*Math.max(0,parseInt(b.page)||0)))
 if(u==='/api/v7/messages')return ok(all('SELECT * FROM chats ORDER BY id DESC LIMIT 500').reverse())
 if(u==='/api/v7/data')return ok({
 moves:!owner&&![me.department,...(me.extra17||'').split(',')].includes('warehouse')?[]:all('SELECT m.*,p.name FROM movements m JOIN products p ON p.id=m.product ORDER BY m.id DESC LIMIT 1000'),
 crm:!owner||b.tab&&b.tab!=='crm'?[]:crm(b),
  chats:!owner&&![me.department,...(me.extra17||'').split(',')].some(k=>['ops','care'].includes(k))?[]:all('SELECT * FROM chats ORDER BY id DESC LIMIT 500').reverse(),reviews:owner?all('SELECT * FROM reviews'):[],posts:owner?all('SELECT * FROM posts ORDER BY id DESC'):[],
 transfers:owner?all('SELECT * FROM transfers ORDER BY at DESC LIMIT 300'):[],emails:owner?all('SELECT * FROM subscribers'):[],
 backups:owner?fs.readdirSync('data/backups').sort().reverse():[],ghn:env.GHN_TOKEN&&env.GHN_SHOP_ID?(env.GHN_LIVE==='yes'?'Thật':'Thử nghiệm'):'Chưa cấu hình',ai:!!env.OPENAI_API_KEY,sepay:!!env.SEPAY_SECRET})
 const action=b.action,id=Number(b.id)||0
 if(u!=='/api/v7/manage')return send(404,{error:'Không có'})
 if(['backup','paid','post','moderate','book','unlock'].includes(action)&&!owner)return send(403,{error:'Chỉ dành cho chủ cửa hàng'})
 if(action==='backup')backup()
 else if(action==='post'){
 const parts=require('./content251').blocks(b.blocks251||'[]')
 const body=parts.length?parts.filter(x=>x.type==='text').map(x=>x.text).join('\n\n'):clean(b.body,12000)
 if(!clean(b.title)||!body||body.length>12000)fail('Cần tiêu đề và từ 1 đến 12.000 ký tự văn bản.')
 const args=[clean(b.title),body,b.visible?1:0,JSON.stringify(parts)]
 if(id)run('UPDATE posts SET title=?,body=?,visible=?,blocks251=? WHERE id=?',...args,id)
 else run('INSERT INTO posts(title,body,visible,blocks251) VALUES(?,?,?,?)',...args)
 }else if(action==='moderate'){
 if(b.blocks251)run('UPDATE reviews SET visible=?,blocks251=? WHERE code=? AND product=?',b.visible?1:0,JSON.stringify(require('./content251').blocks(b.blocks251)),b.code,id)
 else run('UPDATE reviews SET visible=? WHERE code=? AND product=?',b.visible?1:0,b.code,id)
 }
 else if(action==='note')run('INSERT OR REPLACE INTO customers VALUES(?,?)',b.phone,clean(b.note,1000))
 else if(action==='reply'&&clean(b.body)&&get('SELECT 1 FROM chats WHERE room=?',b.room))run("INSERT INTO chats(room,sender,body) VALUES(?,'Nhân viên',?)",b.room,clean(b.body,700))
 else if(action==='stock')tx(()=>{
 const n=Number(b.delta),p=get('SELECT stock FROM products WHERE id=? AND deleted=0',id)
 if(!p)fail('Không tìm thấy sản phẩm.')
 const available=' Tồn hiện tại: '+p.stock+'.'
 if(!Number.isSafeInteger(n)||!n||!Number.isSafeInteger(p.stock+n))fail('Nhập số nguyên khác 0.'+available)
 if(p.stock+n<0)fail('Xuất vượt tồn '+(-n-p.stock)+' sản phẩm.'+available)
 if(!clean(b.reason))fail('Cần nhập lý do nhập xuất.'+available)
 run('UPDATE context SET reason=?',me.username+' · '+clean(b.reason))
 run('UPDATE products SET stock=stock+? WHERE id=?',n,id)
 run("UPDATE context SET reason='Sửa sản phẩm'")
 })
 else{
 const o=get('SELECT * FROM orders WHERE id=?',id)
 if(!o||(!owner&&o.worker&&o.worker!==me.username)||o.status==='Đã hủy'||busy.has(id))fail('Không thể sửa đơn')
 if(action==='unlock'&&o.booking)run("UPDATE orders SET booking='' WHERE id=?",id)
 else if(action==='paid'&&!paid(o)&&o.payment!=='COD')run("UPDATE orders SET paid='Đối soát thủ công' WHERE id=?",id)
 else if(action==='track'&&(o.payment==='COD'||paid(o))&&clean(b.carrier)&&clean(b.tracking))run("UPDATE orders SET carrier=?,tracking=?,delivery='',booking='' WHERE id=?",clean(b.carrier),clean(b.tracking),id)
 else if(action==='book'||action==='sync'){
 const create=action==='book'
 if(!env.GHN_TOKEN||!env.GHN_SHOP_ID)fail('Chưa cấu hình GHN')
 if(create&&(!['Đã xác nhận','Đang đóng gói','Chờ lấy hàng'].includes(o.status)||o.tracking||o.booking||o.payment!=='COD'&&!paid(o)))fail('Kiểm tra trạng thái đơn, thanh toán và vận đơn đã có.')
 if(!create&&(!o.tracking||o.carrier!=='GHN'))fail('Cần mã GHN')
 const fields={}
 if(create){
 for(const k of ['weight','length','width','height']){
 const v=Number(b[k]);if(!Number.isInteger(v)||v<1||v>(k==='weight'?30000:200))fail('Kiểm tra kích thước và cân nặng');fields[k]=v
 }
 const parts=o.address.split(', '),province=parts.pop(),ward=parts.pop()
 Object.assign(fields,{to_name:o.name,to_phone:o.phone,to_address:parts.join(', '),to_province_name:province,to_ward_name:ward,is_new_to_address:true,service_type_id:2,payment_type_id:1,required_note:'KHONGCHOXEMHANG',client_order_code:o.code,content:JSON.parse(o.items).map(i=>i.name+' x '+i.qty).join(', '),cod_amount:o.payment==='COD'&&!paid(o)?o.total:0})
 run("UPDATE orders SET booking='Kiểm tra trên GHN trước khi thao tác tiếp' WHERE id=?",id)
 }
 busy.add(id)
 try{
 const url='https://'+(env.GHN_LIVE==='yes'?'':'dev-')+'online-gateway.ghn.vn/shiip/public-api/v2/shipping-order/'
 const r=await fetch(url+(create?'create':'detail?order_code='+encodeURIComponent(o.tracking)),{method:create?'POST':'GET',headers:{Token:env.GHN_TOKEN,ShopId:env.GHN_SHOP_ID,'Content-Type':'application/json'},body:create?JSON.stringify(fields):undefined,signal:AbortSignal.timeout(12000)})
 const d=await r.json()
 if(d.code!==200||!d.data?.order_code){if(create&&r.status===400)run("UPDATE orders SET booking='' WHERE id=?",id);fail('GHN chưa xác nhận. Kiểm tra tài khoản GHN và địa chỉ.')}
 run("UPDATE orders SET carrier='GHN',tracking=?,delivery=?,booking='' WHERE id=?",d.data.order_code,d.data.status||'ready_to_pick',id)
 }finally{busy.delete(id)}
 }else fail('Thao tác không hợp lệ')
 }
 log(me,action+' #'+id);return ok()
 }
 return {handle,busy}
}
