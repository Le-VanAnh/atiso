// Internal services. A single immediate transaction protects validation and mutation.
module.exports=({db,tx,log,addCol,biz})=>{
const all=(q,...p)=>db.prepare(q).all(...p),one=(q,...p)=>db.prepare(q).get(...p),run=(q,...p)=>db.prepare(q).run(...p)
addCol('users','extra17',"TEXT DEFAULT ''")
addCol('work17','approved17','INTEGER DEFAULT 0')
db.exec(`
CREATE TABLE IF NOT EXISTS target17(month TEXT,worker TEXT,metric TEXT,goal INTEGER,PRIMARY KEY(month,worker,metric));
CREATE TABLE IF NOT EXISTS bill17(ref TEXT PRIMARY KEY,kind TEXT,party TEXT,amount INTEGER,due TEXT,actor TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS receipt17(ref TEXT PRIMARY KEY,bill TEXT,amount INTEGER,actor TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS bill17_pay ON receipt17(bill);
CREATE TABLE IF NOT EXISTS count17(id INTEGER PRIMARY KEY,pid INTEGER,lot INTEGER,base INTEGER,actual INTEGER,reason TEXT,actor TEXT,state TEXT DEFAULT 'Chờ duyệt',reviewer TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS dealer17(phone TEXT PRIMARY KEY,name TEXT,level TEXT,contact TEXT,active INTEGER,version INTEGER,uid INTEGER);
CREATE TABLE IF NOT EXISTS profile17(phone TEXT PRIMARY KEY,name TEXT,tag TEXT,channel TEXT,version INTEGER);
CREATE TABLE IF NOT EXISTS notice17(id INTEGER PRIMARY KEY,recipient TEXT,body TEXT,actor TEXT,seen INTEGER DEFAULT 0,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS unread17 ON notice17(recipient,seen,id);
CREATE TABLE IF NOT EXISTS done17(job INTEGER PRIMARY KEY,worker TEXT,metric TEXT,month TEXT,ontime INTEGER);
CREATE TABLE IF NOT EXISTS pack17(code TEXT PRIMARY KEY,actor TEXT,created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TRIGGER IF NOT EXISTS assign17 AFTER INSERT ON work17 BEGIN
 INSERT INTO notice17(recipient,body,actor) VALUES(new.worker,'Việc mới #'||new.id,'Hệ thống'); END;
CREATE TRIGGER IF NOT EXISTS change17 AFTER UPDATE OF worker ON work17 WHEN new.worker<>old.worker BEGIN
 INSERT INTO notice17(recipient,body,actor) VALUES(new.worker,'Được chuyển giao #'||new.id,'Hệ thống'); END;
CREATE TRIGGER IF NOT EXISTS finish17 AFTER UPDATE OF stage ON work17 WHEN new.stage<>old.stage BEGIN
 DELETE FROM done17 WHERE job=new.id;
 INSERT INTO done17 SELECT new.id,new.worker,new.kind,strftime('%Y-%m','now','+7 hours'),CASE WHEN old.due='' THEN NULL ELSE old.due>=strftime('%Y-%m-%dT%H:%M','now','+7 hours') END WHERE new.stage IN ('Đã chốt','Đã đóng','Hoàn tất'); END;
INSERT OR IGNORE INTO done17 SELECT id,worker,kind,strftime('%Y-%m',updated,'+7 hours'),NULL FROM work17 WHERE stage IN ('Đã chốt','Đã đóng','Hoàn tất');
`)
const need=(x,m='Dữ liệu không hợp lệ')=>{if(!x)throw Error(m)}
const roles=u=>[u.department,...(u.extra17||'').split(',').filter(Boolean)]
const actions={home:'*',read:'*',broadcast:'',target:'',profile:'sales care',saveProfile:'',dealer:'',bill:'finance',collect:'finance',count:'warehouse',review:'',pack:'warehouse ops'}
return (u,b,send)=>{
 const boss=u.role==='owner',has=k=>boss||roles(u).includes(k),who=u.username,a=b.action||'home'
 if(!Object.hasOwn(actions,a)||!boss&&actions[a]!=='*'&&!actions[a].split(' ').some(has))return send(403,{error:'Ngoài quyền được cấp'})
 const text=(k,n=120)=>{const v=String(b[k]??'').trim();need(v&&v.length<=n,'Kiểm tra trường '+k);return v}
 const num=(k,min=1)=>{const v=text(k);need(/^\d+$/.test(v)&&+v>=min&&+v<=1e12,'Sai số lượng hoặc số tiền');return +v}
 const date=k=>{let v=text(k);need(/^\d{4}-\d\d-\d\d$/.test(v)&&new Date(v).toISOString().startsWith(v),'Sai ngày');return v}
 const now=new Date(Date.now()+25200000).toISOString().slice(0,16),day=now.slice(0,10),month=b.month||day.slice(0,7)
 need(/^\d{4}-(0[1-9]|1[012])$/.test(month))
 const open="stage NOT IN ('Đã chốt','Không mua','Đã đóng','Hoàn tất')"
 const alerts=()=>({notes:all('SELECT * FROM notice17 WHERE recipient=? ORDER BY seen,id DESC LIMIT 50',who),late:all("SELECT id,due FROM work17 WHERE worker=? AND due<>'' AND due<=? AND "+open+" ORDER BY due LIMIT 50",who,now)})
 if(a==='home'){
 if(b.alerts)return send(200,alerts())
 const result={...alerts(),day,month,boss,who,people:boss?all("SELECT username FROM users WHERE active=1 AND role!='partner'"):[],kpis:all(`WITH keys AS (SELECT worker,metric FROM target17 WHERE month=? UNION SELECT worker,metric FROM done17 WHERE month=?) SELECT k.worker,k.metric,t.goal,count(d.job) actual,sum(d.ontime) timely,count(d.ontime) timed FROM keys k LEFT JOIN target17 t ON t.worker=k.worker AND t.metric=k.metric AND t.month=? LEFT JOIN done17 d ON d.worker=k.worker AND d.metric=k.metric AND d.month=? WHERE ? OR k.worker=? GROUP BY k.worker,k.metric,t.goal`,month,month,month,month,+boss,who)}
 if(has('finance')){
 result.bills=all(`SELECT b.*,b.amount-coalesce(sum(r.amount),0) balance FROM bill17 b LEFT JOIN receipt17 r ON b.ref=r.bill GROUP BY b.ref ORDER BY (b.amount-coalesce(sum(r.amount),0))>0 DESC,due`)
 result.receipts=all('SELECT * FROM receipt17 ORDER BY rowid DESC LIMIT 200')}
 if(has('warehouse')||has('ops'))result.pack=all("SELECT o.code,o.items,o.status,p.actor FROM orders o LEFT JOIN pack17 p ON p.code=o.code WHERE o.status IN ('Đã xác nhận','Đang đóng gói','Chờ lấy hàng') ORDER BY o.id LIMIT 300")
 if(has('warehouse')){
 result.stock=all("SELECT id,name,stock,sku FROM products WHERE deleted=0 ORDER BY id")
 result.lots=all('SELECT id,label,pid,remaining FROM batches')
 result.counts=all("SELECT c.*,p.name FROM count17 c JOIN products p ON p.id=c.pid ORDER BY c.state='Chờ duyệt' DESC,c.id DESC LIMIT 300")}
 if(boss){result.partners=all("SELECT id,username,active FROM users WHERE role='partner'")
 result.dealers=all("SELECT d.*,u.username,(SELECT count(*) FROM orders WHERE agent=u.username OR referral=(SELECT ref FROM referrals WHERE uid=u.id)) orders FROM dealer17 d LEFT JOIN users u ON u.id=d.uid")}
 result.crm=has('sales')||has('care')
 return send(200,result)
 }
 if(a==='profile'){
 const p=text('phone');need(/^0\d{9}$/.test(p))
 if(!boss&&!one('SELECT id FROM work17 WHERE phone=? AND worker=? AND approved17=1 AND '+open,p,who))return send(403,{error:'Cần hồ sơ mở do quản trị giao'})
 const orders=all('SELECT code,status,created,total,refunded,source,campaign,agent,items FROM orders WHERE phone=? ORDER BY id DESC',p)
 const paid=orders.filter(o=>o.status==='Hoàn thành'),net=paid.reduce((s,o)=>s+o.total-(o.refunded||0),0)
 const recent=paid[0]?.created,days=recent?Math.floor((Date.now()-Date.parse(recent.replace(' ','T')+'Z'))/86400000):null
 return send(200,{profile:one('SELECT * FROM profile17 WHERE phone=?',p)||{phone:p,version:0},member:one('SELECT name,created FROM members WHERE phone=?',p),note:one('SELECT note FROM customers WHERE phone=?',p)?.note,orders:orders.slice(0,50),n:paid.length,net,days,group:!paid.length?'Tiềm năng':days>90?'Cần chăm lại':paid.length>=5?'Thân thiết':paid.length>1?'Mua lại':'Mới',history:all('SELECT a.*,w.title FROM activity17 a JOIN work17 w ON w.id=a.job WHERE w.phone=? AND (? OR w.worker=?) ORDER BY a.id DESC LIMIT 100',p,+boss,who),cases:all('SELECT c.code,c.kind,c.state FROM cases15 c JOIN orders o ON o.code=c.code WHERE o.phone=?',p)})
 }
 const result=tx(()=>{
 let ref=''
 if(a==='read')run("UPDATE notice17 SET seen=1 WHERE id IN (SELECT id FROM notice17 WHERE recipient=? AND seen=0 AND id<=? ORDER BY id DESC LIMIT 50)",who,num('id'))
 if(a==='broadcast'||a==='target'){
 const worker=text('worker');need(one("SELECT id FROM users WHERE active=1 AND role!='partner' AND username=?",worker))
 ref=worker
 if(a==='broadcast')run('INSERT INTO notice17(recipient,body,actor)VALUES(?,?,?)',worker,text('body',500),who)
 else{need(['lead','task','ticket'].includes(b.metric));run('INSERT OR REPLACE INTO target17 VALUES(?,?,?,?)',month,worker,b.metric,num('goal'))}}
 if(a==='saveProfile'||a==='dealer'){
 const p=text('phone');need(/^0\d{9}$/.test(p));const v=num('version',0)
 const table=a==='dealer'?'dealer17':'profile17'
 need((one('SELECT version FROM '+table+' WHERE phone=?',p)?.version||0)===v,'Hồ sơ đã thay đổi, tải lại')
 if(a==='dealer'){
 const uid=b.uid?num('uid'):null
 if(uid)need(one("SELECT id FROM users WHERE id=? AND role='partner'",uid)&&!one('SELECT phone FROM dealer17 WHERE uid=? AND phone<>?',uid,p),'CTV không hợp lệ hoặc đã liên kết')
 run('INSERT OR REPLACE INTO dealer17 VALUES(?,?,?,?,?,?,?)',p,text('name'),text('level'),text('contact'),+!!b.active,v+1,uid)}
 else run('INSERT OR REPLACE INTO profile17 VALUES(?,?,?,?,?)',p,text('name'),text('tag'),text('channel'),v+1)
 ref=p.slice(-4)}
 if(a==='bill'){
 ref=text('ref');need(['Thu','Trả'].includes(b.kind));need(!one('SELECT ref FROM bill17 WHERE ref=?',ref),'Trùng mã công nợ')
 run('INSERT INTO bill17(ref,kind,party,amount,due,actor)VALUES(?,?,?,?,?,?)',ref,b.kind,text('party'),num('amount'),date('due'),who)}
 if(a==='collect'){
 ref=text('ref');const bill=text('bill'),n=num('amount')
 need(!one('SELECT ref FROM receipt17 WHERE ref=?',ref),'Trùng mã chứng từ')
 need(one('SELECT amount-coalesce((SELECT sum(amount) FROM receipt17 WHERE bill=?),0) balance FROM bill17 WHERE ref=?',bill,bill)?.balance>=n,'Vượt dư nợ hoặc sai mã')
 run('INSERT INTO receipt17(ref,bill,amount,actor) VALUES(?,?,?,?)',ref,bill,n,who)}
 if(a==='count'){
 const pid=num('pid'),lot=num('lot',0),base=num('base',0)
 need(one('SELECT id FROM products WHERE id=? AND deleted=0',pid))
 need((lot?one('SELECT remaining n FROM batches WHERE id=? AND pid=?',lot,pid):one('SELECT stock n FROM products WHERE id=?',pid))?.n===base,'Tồn đã thay đổi')
 need(!one("SELECT id FROM count17 WHERE pid=? AND lot=? AND state='Chờ duyệt'",pid,lot),'Đã có phiếu chờ duyệt')
 ref=run('INSERT INTO count17(pid,lot,base,actual,reason,actor) VALUES(?,?,?,?,?,?)',pid,lot,base,num('actual',0),text('reason'),who).lastInsertRowid}
 if(a==='review'){
 ref=num('id');const c=one("SELECT * FROM count17 WHERE id=? AND state='Chờ duyệt'",ref)
 need(c,'Phiếu đã xử lý')
 if(b.approve===true){
 need(c.actor!==who,'Cần admin khác duyệt phiếu của mình')
 const delta=c.actual-c.base
 if(!c.lot)need(c.actual>=one('SELECT coalesce(sum(remaining),0) n FROM batches WHERE pid=?',c.pid).n,'Tồn thực tế nhỏ hơn tổng tồn theo lô, hãy kiểm kê từng lô')
 if(c.lot)need(run('UPDATE batches SET remaining=? WHERE id=? AND pid=? AND remaining=?',c.actual,c.lot,c.pid,c.base).changes,'Lô đã thay đổi')
 run('UPDATE context SET reason=?','Kiểm kê #'+ref+' · '+who)
 need(run('UPDATE products SET stock=stock+? WHERE id=? AND deleted=0 AND stock+?>=0 AND (? OR stock=?)',delta,c.pid,delta,c.lot,c.base).changes,'Tồn đã thay đổi')
 run("UPDATE context SET reason='Sửa sản phẩm'")}
 run('UPDATE count17 SET state=?,reviewer=? WHERE id=?',b.approve===true?'Đã duyệt':'Từ chối',who,ref)}
 if(a==='pack'){
 ref=text('code');const o=one("SELECT * FROM orders WHERE code=? AND status IN ('Đã xác nhận','Đang đóng gói')",ref)
 need(o&&(!o.booking)&&(o.payment==='COD'||o.paid)&&!one('SELECT code FROM pack17 WHERE code=?',ref),'Đơn không thể đóng gói')
 need(JSON.parse(o.items).every(i=>Number(b.qty?.[i.id])===i.qty),'Số lượng chưa khớp')
 run('INSERT INTO pack17(code,actor) VALUES(?,?)',ref,who)
 run("UPDATE orders SET status='Chờ lấy hàng' WHERE code=?",ref)
 run("INSERT INTO timeline(code,actor,event) VALUES(?,?,'Đã kiểm đếm · Chờ lấy hàng')",ref,who)}
 if(a!=='read')log(u,'V17 '+a+' '+ref)
 return {ok:true,ref}
 })
 return send(200,result)
}
}
