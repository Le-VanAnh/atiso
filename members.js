const crypto=require('node:crypto')
module.exports=({db,addCol,tx,log,SES,auth})=>{
 const run=(q,...a)=>db.prepare(q).run(...a),get=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a)
 db.exec(`CREATE TABLE IF NOT EXISTS members(id INTEGER PRIMARY KEY,email TEXT UNIQUE,name TEXT,phone TEXT,address TEXT,salt TEXT,hash TEXT,active INTEGER DEFAULT 1,created TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS applications(member INTEGER PRIMARY KEY,channel TEXT,profile TEXT,message TEXT,state TEXT,note TEXT DEFAULT '',reviewer TEXT,updated TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS referrals(uid INTEGER PRIMARY KEY,ref TEXT UNIQUE);`)
 addCol('users','member','INTEGER')
 addCol('orders','buyer','INTEGER')
 for(const col of ['referral','source','medium','campaign','creative','keyword','entry'])addCol('orders',col,"TEXT DEFAULT ''")
 db.exec('CREATE UNIQUE INDEX IF NOT EXISTS member_partner ON users(member);CREATE INDEX IF NOT EXISTS buyer_orders ON orders(buyer,id);CREATE INDEX IF NOT EXISTS channel_orders ON orders(source,campaign);')
 const clean=(x,n=120)=>String(x??'').trim().slice(0,n),random=()=>crypto.randomBytes(24).toString('hex'),bad=m=>{throw Error(m)}
 const phone24=require('./phone24')({get,run,tx,bad})
 function ref(uid){
 let r=get('SELECT ref FROM referrals WHERE uid=?',uid)
 if(!r){r={ref:random().slice(0,16)};run('INSERT INTO referrals VALUES(?,?)',uid,r.ref)}
 return r.ref
 }
 const sessions=new Map(),rates=new Map()
 function revoke(id){for(const [k,s] of SES)if(s.id===id)SES.delete(k)}
 function member(req){
 const session=sessions.get(req.headers['x-member'])
 if(session?.exp>Date.now())return get('SELECT * FROM members WHERE active=1 AND id=?',session.id)
 }
 const pass=(p,s)=>new Promise((resolve,reject)=>crypto.scrypt(p,s,32,(e,k)=>e?reject(e):resolve(k.toString('hex'))))
 function attribute(code,b,buyer,agent){
 const a=b.attribution||{},key=clean(a.ref,32)
 const p=agent?null:get("SELECT u.id,u.member FROM referrals r JOIN users u ON u.id=r.uid WHERE r.ref=? AND u.active=1 AND (u.member IS NULL OR u.member IN(SELECT id FROM members WHERE active=1)) AND u.role='partner'",key)
 const referral=p&&(!buyer||buyer!==p.member)?key:''
 run('UPDATE orders SET buyer=?,referral=?,source=?,medium=?,campaign=?,creative=?,keyword=?,entry=? WHERE code=?',buyer||null,referral,agent?'CTV':clean(a.source)|| (referral?'affiliate':'direct'),agent?'manual':clean(a.medium),agent?'':clean(a.campaign),agent?'':clean(a.content),agent?'':clean(a.term),agent?'ctv':referral?'affiliate':'web',code)
 }
 async function handle(req,u,b,send){
 const ok=(x={ok:true})=>send(200,x),admin=auth(req)
 if(req.method!=='POST')return send(405,{error:'Cần POST'})
 if(u==='/api/m/tracking')return ok({ga:process.env.GA_ID||'',ads:process.env.GOOGLE_ADS_ID||'',label:process.env.GOOGLE_ADS_LABEL||'',pixel:process.env.META_PIXEL_ID||'',gtm:process.env.GTM_ID||'',tt:process.env.TIKTOK_PIXEL_ID||''})
 if(u.startsWith('/api/m/admin/')){
 if(admin?.role!=='owner')return send(403,{error:'Cần quyền quản trị'})
 const id=Number(b.id)
 if(u.endsWith('/list')){
 const q='%'+clean(b.q)+'%',state=clean(b.state)
 const rows=all(`SELECT m.id,m.email,m.name,m.phone,m.active,a.state,a.channel,a.profile,a.message,a.note,a.updated,a.reviewer,u.username,u.active partnerActive FROM members m LEFT JOIN applications a ON a.member=m.id LEFT JOIN users u ON u.member=m.id WHERE (m.name LIKE ? OR m.email LIKE ? OR m.phone LIKE ?) AND (?='' OR a.state=?) ORDER BY CASE WHEN a.state='pending' THEN 0 ELSE 1 END,m.id DESC LIMIT 31 OFFSET ?`,q,q,q,state,state,30*Math.max(0,parseInt(b.page)||0))
 return ok({rows,pending:get("SELECT count(*) n FROM applications WHERE state='pending'").n})
 }
 if(u.endsWith('/review'))return tx(()=>{
 const m=get('SELECT * FROM members WHERE id=? AND active=1',id)
 if(!m||!['approved','rejected'].includes(b.state))bad('Không thể duyệt hồ sơ này')
 if(b.state==='approved')phone24.check(m)
 if(!run("UPDATE applications SET state=?,note=?,reviewer=?,updated=CURRENT_TIMESTAMP WHERE member=? AND state='pending'",b.state,clean(b.note,400),admin.username,id).changes)bad('Hồ sơ đã được xử lý')
 if(b.state==='approved'){
 const uid=run("INSERT INTO users(username,name,salt,hash,role,active,member) VALUES(?,?,?,?,'partner',1,?)",'ctv-'+random().slice(0,10),m.name,random(),random(),id).lastInsertRowid
 ref(uid)
 }
 log(admin,'CTV '+b.state+' #'+id);return ok()
 })
 if(u.endsWith('/lock')){
 const active=b.active===true?1:0
 if(!run('UPDATE members SET active=? WHERE id=?',active,id).changes)bad('Không tìm thấy khách')
 for(const [k,v] of sessions)if(v.id===id)sessions.delete(k)
 const p=get('SELECT id FROM users WHERE member=?',id);if(p)revoke(p.id)
 log(admin,(active?'Mở':'Khóa')+' khách #'+id);return ok()
 }
 if(u.endsWith('/sources')){
 const from=clean(b.from,10)||'1970-01-01',to=clean(b.to,10)||'2999-01-01'
 if(from>to)bad('Kiểm tra khoảng thời gian')
 const rows=all(`SELECT o.source,o.medium,o.campaign,o.creative,o.entry,coalesce(u.username,o.agent) partner,count(*) n,sum(o.status='Hoàn thành') done,sum(o.status='Đã hủy') cancelled,sum(CASE WHEN o.status='Hoàn thành' THEN o.total ELSE 0 END) revenue FROM orders o LEFT JOIN referrals r ON r.ref=o.referral LEFT JOIN users u ON u.id=r.uid WHERE o.created>=datetime(?,'-7 hours') AND o.created<datetime(?,'+17 hours') GROUP BY 1,2,3,4,5,6 ORDER BY n DESC`,from,to)
 return ok({rows,links:all("SELECT id,username,name FROM users WHERE role='partner' AND active=1 AND (member IS NULL OR member IN(SELECT id FROM members WHERE active=1))").map(p=>({...p,ref:ref(p.id)}))})
 }
 return send(404,{error:'Không tìm thấy'})
 }
 if(['/api/m/register','/api/m/login'].includes(u)){
 const ip=(req.clientIP||req.socket.remoteAddress),now=Date.now()
 let rate=rates.get(ip)
 if(!rate||now>rate.until){rate={n:0,until:now+60000};rates.set(ip,rate)}
 if(++rate.n>40)return send(429,{error:'Thử lại sau một phút'})
 const email=clean(b.email,254).toLowerCase(),password=String(b.password||'')
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length<8||password.length>128)bad('Kiểm tra email và mật khẩu 8–128 ký tự.')
 let m=get('SELECT * FROM members WHERE email=?',email)
 if(u.endsWith('/register')){
 if(email.includes('..')||!(/^[^\s@.][^\s@]*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(email))||email.includes('.@'))bad('Email không hợp lệ.')
 if(!clean(b.name)||!/^0[35789]\d{8}$/.test(b.phone))bad('Kiểm tra tên và số điện thoại.')
 const salt=random(),hash=await pass(password,salt)
 if(!run("INSERT OR IGNORE INTO members(email,name,phone,address,salt,hash) VALUES(?,?,?,'',?,?)",email,clean(b.name),b.phone,salt,hash).changes)bad('Email đã đăng ký.')
 m=get('SELECT * FROM members WHERE email=?',email)
 }else if(!m||!m.active||await pass(password,m.salt)!==m.hash)return send(401,{error:'Thông tin không đúng hoặc tài khoản đã khóa.'})
 const token=random()
 for(const [k,v] of sessions)if(v.exp<=now)sessions.delete(k)
 sessions.set(token,{id:m.id,exp:now+86400000});return ok({token})
 }
 const m=member(req)
 if(!m)return send(401,{error:'Vui lòng đăng nhập lại.'})
 const p=get("SELECT * FROM users WHERE member=? AND role='partner'",m.id)
 if(u==='/api/m/phone24'){await phone24.verify(m,b);return ok()}
 if(u==='/api/m/logout'){
 sessions.delete(req.headers['x-member']);if(p)revoke(p.id);return ok()
 }
 if(u==='/api/m/me'){
 const {id,email,name,phone,address}=m
 return ok({...phone24.info(m),email,name,phone,address,application:get('SELECT state,note FROM applications WHERE member=?',id),ref:p?.active?ref(p.id):'',orders:all('SELECT code,created,total,status,items,tracking,carrier FROM orders WHERE buyer=? ORDER BY id DESC LIMIT 21 OFFSET ?',id,20*Math.max(0,parseInt(b.page)||0))})
 }
 if(u==='/api/m/profile'){
 if(!clean(b.name)||!/^0[35789]\d{8}$/.test(b.phone))bad('Tên hoặc điện thoại không hợp lệ.')
 tx(()=>{if(m.phone!==b.phone)run("DELETE FROM tokens15 WHERE uid=? AND kind='phone24'",m.id)
 run('UPDATE members SET name=?,phone=?,address=? WHERE id=?',clean(b.name),b.phone,clean(b.address,280),m.id)});return ok()
 }
 if(u==='/api/m/apply'){
 phone24.check(m)
 if(!clean(b.channel)||!clean(b.profile)||!b.agree)bad('Cần kênh bán, hồ sơ và xác nhận.')
 if(!run(`INSERT INTO applications(member,channel,profile,message,state) VALUES(?,?,?,?,'pending') ON CONFLICT(member) DO UPDATE SET channel=excluded.channel,profile=excluded.profile,message=excluded.message,state='pending',note='',reviewer=NULL,updated=CURRENT_TIMESTAMP WHERE applications.state='rejected'`,m.id,clean(b.channel),clean(b.profile,300),clean(b.message,600)).changes)bad('Đã có hồ sơ chờ duyệt hoặc đã được duyệt.')
 return ok()
 }
 if(u==='/api/m/portal'&&p?.active){
 const token=random();SES.set(token,{id:p.id,exp:Date.now()+28800000});log(p,'Mở cổng CTV');return ok({token})
 }
 return send(403,{error:'Chưa được cấp quyền CTV.'})
 }
 return {member,attribute,handle,invalidate(id){for(const [k,v] of sessions)if(v.id===id)sessions.delete(k);const p=get('SELECT id FROM users WHERE member=?',id);if(p)revoke(p.id)}}
}
