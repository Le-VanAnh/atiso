const crypto=require('node:crypto')
module.exports=({db,run,get,all,check,clean,revoke,log})=>{
 const e=process.env,base=(e.SITE_URL||'http://localhost:3000').replace(/\/$/,'')
 const ready=!!(e.RESEND_KEY&&e.MAIL_FROM),sms=!!(e.TWILIO_SID&&e.TWILIO_TOKEN&&e.TWILIO_FROM)
 db.exec(`CREATE TABLE IF NOT EXISTS tokens15(digest TEXT PRIMARY KEY,uid INTEGER,kind TEXT,until TEXT);
 CREATE TABLE IF NOT EXISTS outbox(id INTEGER PRIMARY KEY,kind TEXT,dest TEXT,title TEXT,body TEXT,tries INTEGER DEFAULT 0,state TEXT DEFAULT 'Chờ',due TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE INDEX IF NOT EXISTS outbox_due ON outbox(state,due);`)
 const digest=s=>crypto.createHash('sha256').update(s).digest('hex')
 const enqueue=(kind,to,title,text)=>run('INSERT INTO outbox(kind,dest,title,body) VALUES(?,?,?,?)',kind,to,title,text)
 function notify(code,text){
 const o=get('SELECT o.phone,m.email,m.verified FROM orders o LEFT JOIN members m ON o.buyer=m.id WHERE o.code=?',code)
 if(ready&&o.verified)enqueue('email',o.email,'Hoàng An · '+code,text+' · '+code+'\n'+base+'/tai-khoan')
 if(sms&&e.SMS_ORDERS==='yes')enqueue('sms','+84'+o.phone.slice(1),'',code+' · '+text)
 }
 let busy=false
 async function drain(){
 if(busy)return
 busy=true
 try{
 const x=get("SELECT * FROM outbox WHERE state='Chờ' AND due<=CURRENT_TIMESTAMP ORDER BY id LIMIT 1")
 if(!x)return
 if(x.kind==='marketing'&&!get('SELECT 1 FROM subscribers WHERE email=?',x.dest))return run("UPDATE outbox SET state='Đã hủy' WHERE id=?",x.id)
 let ok=false
 try{
 const tel=x.kind==='sms'
 if(tel?sms:ready){
 const r=await fetch(tel?'https://api.twilio.com/2010-04-01/Accounts/'+encodeURIComponent(e.TWILIO_SID)+'/Messages.json':'https://api.resend.com/emails',{
 method:'POST',signal:AbortSignal.timeout(8000),
 headers:tel?{Authorization:'Basic '+Buffer.from(e.TWILIO_SID+':'+e.TWILIO_TOKEN).toString('base64')}:{Authorization:'Bearer '+e.RESEND_KEY,'Content-Type':'application/json','Idempotency-Key':'ha-'+digest(x.dest+x.body+x.id)},
 body:tel?new URLSearchParams({To:x.dest,From:e.TWILIO_FROM,Body:x.body}):JSON.stringify({from:e.MAIL_FROM,to:[x.dest],subject:x.title,text:x.body})})
 ok=r.ok
 }
 }catch{}
 run("UPDATE outbox SET tries=tries+1,state=?,due=datetime('now','+2 minutes'),body=CASE WHEN ? THEN '' ELSE body END WHERE id=?",ok?'Đã gửi':x.tries>=2?'Lỗi':'Chờ',+ok,x.id)
 }finally{busy=false}
 }
 if(ready||sms)setInterval(()=>drain().catch(console.error),1200).unref()
 const rates=new Map()
 async function handle(a,req,b,me,buyer,send){
 const ok=x=>send(200,x||{ok:true})
 if(a==='queue'||a==='send'){
 check(me?.role==='owner','Chỉ admin')
 if(a==='queue')return ok({ready,sms,rows:all('SELECT id,kind,title,state,tries FROM outbox ORDER BY id DESC LIMIT 60')})
 check(ready&&clean(b.title)&&clean(b.body)&&b.confirm,'Kiểm tra cấu hình và xác nhận gửi')
 const list=all('SELECT email FROM subscribers')
 for(const row of list)enqueue('marketing',row.email,clean(b.title),clean(b.body,5000)+'\n\nHủy đăng ký tại mục nhận tin trên '+base)
 log(me,'Gửi chiến dịch tới '+list.length+' địa chỉ');return ok({count:list.length})
 }
 if(a==='reset'||a==='verify'){
 check(ready,'Chưa bật email. Vui lòng liên hệ cửa hàng.')
 const email=a==='verify'?buyer?.email:clean(b.email,200).toLowerCase()
 check(email,'Thiếu email')
 for(const [key,v] of rates)if(v<Date.now())rates.delete(key)
 if(rates.has(email))return ok()
 rates.set(email,Date.now()+60000)
 const m=get('SELECT id FROM members WHERE active=1 AND email=?',email)
 if(m){
 const token=crypto.randomBytes(32).toString('hex')
 run("DELETE FROM tokens15 WHERE until<CURRENT_TIMESTAMP OR (uid=? AND kind=?)",m.id,a)
 run("INSERT INTO tokens15 VALUES(?,?,?,datetime('now','+30 minutes'))",digest(token),m.id,a)
 enqueue('account',email,a==='reset'?'Đặt lại mật khẩu':'Xác minh email','Liên kết dùng một lần trong 30 phút\n'+base+'/tai-khoan#'+a+'='+token)
 }
 return ok()
 }
 check(a==='complete')
 const h=digest(clean(b.token)),m=get('SELECT * FROM tokens15 WHERE digest=? AND until>CURRENT_TIMESTAMP',h)
 check(m,'Liên kết đã dùng hoặc hết hạn')
 if(m.kind==='reset'){
 check(typeof b.password==='string'&&b.password.length>=8&&b.password.length<=128,'Mật khẩu từ 8 đến 128 ký tự')
 const salt=crypto.randomBytes(16).toString('hex')
 const hash=await new Promise((yes,no)=>crypto.scrypt(b.password,salt,32,(err,k)=>err?no(err):yes(k.toString('hex'))))
 check(run('DELETE FROM tokens15 WHERE digest=? AND until>CURRENT_TIMESTAMP',h).changes)
 run("UPDATE members SET salt=?,hash=?,verified=CURRENT_TIMESTAMP WHERE id=?",salt,hash,m.uid)
 revoke(m.uid)
 }else{
 run("UPDATE members SET verified=CURRENT_TIMESTAMP WHERE id=?",m.uid)
 run('DELETE FROM tokens15 WHERE digest=?',h)
 }
 return ok()
 }
 return {handle,notify}
}
