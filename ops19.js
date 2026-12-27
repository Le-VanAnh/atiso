const crypto=require('node:crypto')
module.exports=({db,SES,log,tx,ops})=>{
 const e=process.env,all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a)
 const stats={requests:0,errors:0,slow:0,hits:0,alerts:0},ns='ha19:'+crypto.randomUUID()+':'
 db.exec(`CREATE INDEX IF NOT EXISTS shipping19 ON orders(carrier,status,id);
 CREATE INDEX IF NOT EXISTS due19 ON outbox(state,due);
 CREATE TABLE IF NOT EXISTS jobs19(code TEXT PRIMARY KEY,tries INTEGER DEFAULT 0,due TEXT DEFAULT CURRENT_TIMESTAMP,state TEXT DEFAULT 'queued');
 CREATE INDEX IF NOT EXISTS jobs19_due ON jobs19(state,due);
 CREATE TABLE IF NOT EXISTS imports19(source TEXT,day TEXT,n INTEGER,at TEXT DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(source,day));`)
 let cache,epoch=0,lastAlert=0,busy=false
 function alert(kind){
 if(!e.ALERT_URL?.startsWith('https://')||Date.now()-lastAlert<300000)return
 lastAlert=Date.now();stats.alerts++
 fetch(e.ALERT_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({service:'hoang-an',kind,at:new Date()}),redirect:'error',signal:AbortSignal.timeout(5000)}).catch(()=>console.error('Alert delivery failed'))
 }
 if(e.REDIS_URL){
 cache=require('redis').createClient({url:e.REDIS_URL,disableOfflineQueue:true,socket:{connectTimeout:1500}})
 cache.on('error',()=>alert('redis'));cache.connect().catch(()=>alert('redis'))
 }
 function observe(req,res){
 const start=Date.now()
 if(req.method!=='GET'&&req.url.startsWith('/api/'))epoch++
 res.once('finish',()=>{stats.requests++
 if(req.method!=='GET'&&req.url.startsWith('/api/'))epoch++
 if(res.statusCode>=500){stats.errors++;alert('http5xx')}
 if(Date.now()-start>2000)stats.slow++
 })
 }
 async function catalog(){
 if(!cache?.isReady)return ops.catalog()
 const v=epoch,key=ns+v
 try{
 const hit=await Promise.race([cache.get(key),new Promise(r=>setTimeout(r,100,null))])
 if(hit&&epoch===v){stats.hits++;return JSON.parse(hit)}
 }catch{}
 const list=ops.catalog()
 if(epoch===v)cache.set(key,JSON.stringify(list),{EX:3}).catch(()=>{})
 return list
 }
 const id=t=>crypto.createHash('sha256').update(t).digest('hex').slice(0,24)
 function report(req){
 return {db:e.DATABASE_URL?'PostgreSQL':'SQLite',redis:cache?.isReady?'OK':cache?'Mất kết nối':'Tắt',stats,uptime:Math.floor(process.uptime()),
 sessions:[...SES].filter(([,s])=>s.exp>Date.now()).map(([t,s])=>({id:id(t),uid:s.id,current:t===req.headers.authorization,exp:s.exp})),
 pendingRefunds:all("SELECT code,total,refunded,total-refunded pending FROM orders WHERE status='Đã hủy' AND paid<>'' AND total>refunded ORDER BY id DESC LIMIT 200"),
 cod:all("SELECT code,total,freight,tracking FROM orders WHERE payment='COD' AND status='Hoàn thành' AND paid='' ORDER BY id DESC LIMIT 200"),
 mismatch:all("SELECT ref,code,amount,result,at FROM transfers WHERE result!='Đã khớp' UNION ALL SELECT reference,code,amount,state,at FROM receipts15 WHERE state!='Khớp' ORDER BY at DESC LIMIT 200"),
 refunds:all('SELECT p.code,p.reference,p.amount,p.actor,p.at,o.refunded,o.total FROM payout p JOIN orders o ON p.code=o.code ORDER BY p.id DESC LIMIT 200'),
 delivery:all("SELECT code,tracking,delivery,status FROM orders WHERE delivery IN ('delivered','delivery_fail','return','returned','cancel','exception','damage','lost') AND status NOT IN ('Đã hủy','Hoàn thành') ORDER BY id DESC LIMIT 200"),
 jobs:all('SELECT state,count(*) n FROM jobs19 GROUP BY state'),imports:all('SELECT * FROM imports19 ORDER BY at DESC LIMIT 20')}
 }
 function enqueue(){
 if(!e.GHN_TOKEN||!e.GHN_SHOP_ID)throw Error('Thiếu cấu hình GHN')
 return run("INSERT OR IGNORE INTO jobs19(code) SELECT code FROM orders WHERE tracking<>'' AND carrier='GHN' AND status NOT IN ('Đã hủy','Hoàn thành')").changes
 }
 async function tick(){
 if(busy||!e.GHN_TOKEN||!e.GHN_SHOP_ID)return
 const j=db.prepare("SELECT j.*,o.tracking FROM jobs19 j JOIN orders o ON j.code=o.code WHERE j.state='queued' AND j.due<=CURRENT_TIMESTAMP ORDER BY due LIMIT 1").get()
 if(!j)return
 busy=true
 try{
 const r=await fetch('https://'+(e.GHN_LIVE==='yes'?'':'dev-')+'online-gateway.ghn.vn/shiip/public-api/v2/shipping-order/detail?order_code='+encodeURIComponent(j.tracking),{headers:{Token:e.GHN_TOKEN,ShopId:e.GHN_SHOP_ID},redirect:'error',signal:AbortSignal.timeout(9000)})
 const d=await r.json()
 if(!r.ok||d.code!==200||d.data?.order_code!==j.tracking||!d.data.status)throw Error('GHN')
 tx(()=>{const st=String(d.data.status).slice(0,70)
 if(run("UPDATE orders SET delivery=? WHERE code=? AND tracking=? AND carrier='GHN' AND delivery<>?",st,j.code,j.tracking,st).changes)ops.event(j.code,'GHN',st)
 run('DELETE FROM jobs19 WHERE code=?',j.code)})
 }catch{run("UPDATE jobs19 SET tries=tries+1,state=?,due=datetime('now','+5 minutes') WHERE code=?",j.tries>=4?'failed':'queued',j.code);alert('ghn')}
 finally{busy=false}
 }
 setInterval(()=>tick().catch(()=>alert('queue')),2000).unref()
 if(e.GHN_SYNC19==='yes')setInterval(()=>{try{enqueue()}catch{alert('ghn-config')}},900000).unref()
 async function act(b,actor,req){
 if(b.action==='report')return report(req)
 if(b.action==='revoke'){
 for(const [t] of SES)if(id(t)===b.id&&req.headers.authorization!==t){SES.delete(t);log(actor,'Thu hồi phiên '+b.id);return {ok:true}}
 throw Error('Không tìm thấy phiên khác')
 }
 if(b.action==='ghn'){const n=enqueue();run("UPDATE jobs19 SET state='queued',tries=0,due=CURRENT_TIMESTAMP WHERE state='failed'");log(actor,'Đồng bộ GHN');return {n}}
 if(b.action==='ads'){
 const rows=await require('./ads19')(b.source,b.day)
 if(!SES.has(req.headers.authorization))throw Error('Phiên hết hạn')
 return tx(()=>{for(const x of rows){
 if(!Number.isSafeInteger(x.amount))throw Error('Vượt giới hạn')
 run('INSERT OR REPLACE INTO ads VALUES(?,?,?,?)',x.day,x.source,x.campaign,x.amount)}
 run('INSERT OR REPLACE INTO imports19(source,day,n) VALUES(?,?,?)',b.source,b.day,rows.length)
 log(actor,'Nhập Ads '+b.source+' '+b.day+' '+rows.length);return {n:rows.length}})
 }
 throw Error('Sai thao tác')
 }
 return {act,observe,catalog,alert,tick,enqueue}
}
