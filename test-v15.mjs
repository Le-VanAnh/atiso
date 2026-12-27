import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import vm from 'node:vm'
process.chdir(import.meta.dirname)
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'v15-'))
fs.cpSync('public',tmp+'/public',{recursive:true})
const base='http://127.0.0.1:39115',child=spawn(process.execPath,['--require',path.resolve('test15.cjs'),path.resolve('server.js'),'--fixture-v24'],{cwd:tmp,env:{DATABASE_URL:process.env.QA19_DB||'',DEBUG_SQL19:'yes',PAY_MODE:'sandbox',VNP_TMN:'local',VNP_SECRET:'fixture',RESEND_KEY:'fixture',MAIL_FROM:'dev@example.org',SITE_URL:'https://shop.example.org',MOMO_PARTNER:'test',MOMO_ACCESS:'sample',MOMO_SECRET:'test',ZALO_APP:'12',ZALO_KEY1:'key',ZALO_KEY2:'key',PORT:'39115',ADMIN_PASSWORD:'local_testing'},stdio:['ignore','pipe','inherit']})
let n=0
const call=async(p,b={},member='',authorization='',status=200)=>{
 const r=await fetch(base+'/api/'+p,{method:'POST',headers:{'X-Member':member,authorization},body:JSON.stringify(b)})
 const d=await r.json();assert.equal(r.status,status,p+' '+d.error);n++;return d
}
try{
 await once(child.stdout,'data')
 const admin=(await call('login',{username:'admin',password:'local_testing'})).token
 const {DatabaseSync}=await import('node:sqlite'),{createHmac}=await import('node:crypto')
 let pg
 if(process.env.QA19_DB){
 const lib=await import('pg');lib.types.setTypeParser(20,Number)
 pg=new lib.Client({connectionString:process.env.QA19_DB});await pg.connect()
 }
 const db=pg||new DatabaseSync(tmp+'/data/shop.db')
 const get=async(q,...a)=>pg?(await pg.query(q.replace('?','$1'),a)).rows[0]:db.prepare(q).get(...a)
 const op=(p,b={},status=200)=>call('v15/'+p,b,'',admin,status)
 const user={name:'QA',phone:'0900000000',email:'qa@example.org',password:randomUUID()}
 const member=(await call('m/register',user)).token
 const my=(p,b={},s)=>call('v15/'+p,b,member,'',s)
 await my('metrics',{},403)
 await my('mail/verify')
 const token=(await get("SELECT body FROM outbox")).body.split('=').pop()
 await my('mail/complete',{token})
 await my('mail/complete',{token},400)
 assert.equal((await my('my')).verified,true)
 await call('admin/product',{...(await call('products'))[0],price:100000,stock:0,originalPrice:0,originalStock:0},'',admin)
 await op('edit',{id:1,sku:'TEST1',family:'tea',variant:'A',sale:90000,cost:22000})
 await op('import',{rows:[{id:1,sku:'T'},{id:2,sku:'T'}]},400)
 const lot={id:1,qty:5,made:'2020-01-01',cost:30000}
 await op('lot',{...lot,label:'B',expiry:'2099-01-01'})
 await op('lot',{...lot,label:'A',expiry:'2098-01-01',cost:20000})
 const [item]=await call('products')
 assert.equal(item.cost,undefined);assert.equal(item.sku,'TEST1');assert.equal(item.price,90000);assert.equal(item.stock,10)
 await call('admin/voucher',{code:'SALE',value:10000,type:'fixed',qty:5,active:true},'',admin)
 await op('offer',{voucher:'SALE',sku:'TEST1',free:true,email:user.email})
 const dv=JSON.parse(fs.readFileSync('public/dvhc.json')),province=Object.keys(dv)[0]
 const b={clickIds:{gclid:'Click_15'},name:'Test',phone:user.phone,address:'X',province,ward:dv[province][0],payment:'cod',items:[{id:1,qty:2}],requestId:randomUUID(),expectedTotal:170000,voucher:'SALE',attribution:{source:'facebook',campaign:'X'}}
 assert.ok((await call('quote',b)).note)
 assert.equal((await call('quote',b,member)).total,170000)
 await my('cart',b)
 const {code}=await call('orders',b,member,'',201)
 assert.equal((await get('SELECT count(*) n FROM reminders')).n,0)
 assert.equal((await op('lots'))[0].remaining,3)
 assert.equal((await op('history',{code})).lots[0].label,'A')
 const employees=[]
 for(const username of ['staff1','staff2']){
 const password=randomUUID()
 await call('admin/user',{username,role:'staff',active:true,password},'',admin)
 employees.push((await call('login',{username,password})).token)
 }
 const rows=[{id:1,before:'Mới'}]
 const results=await Promise.all(employees.map(x=>call('v15/batch',{action:'assign',rows},'',x)))
 assert.equal(results.filter(x=>x[0].ok).length,1)
 const other=employees[results[0][0].ok?1:0]
 await call('admin/status',{id:1,status:'Hoàn thành'},'',other,400)
 await call('v15/reconcile',{code},'',other,403)
 assert.ok((await op('batch',{rows,action:'Đã xác nhận'}))[0].ok)
 await call('admin/status',{id:1,status:'Hoàn thành'},'',admin)
 await op('reconcile',{code,amount:1000,reference:'rc'},400)
 await op('reconcile',{code,amount:170000,freight:23000,reference:'rc'})
 await my('request',{code,kind:'Trả',reason:'Kiểm thử'})
 for(const state of ['Đồng ý','Đã nhận hàng','Đã xử lý'])await op('decision',{code,state,restock:true})
 await op('decision',{code,state:'Đã nhận hàng',restock:true},400)
 assert.equal((await op('lots'))[0].remaining,5)
 await op('refund',{code,amount:20000,reference:'RF1'})
 await op('refund',{code,amount:20000,reference:'RF1'},400)
 await op('refund',{code,amount:151000,reference:'RF2'},400)
 await op('page',{slug:'tet',title:'Tết',active:true,pid:1})
 assert.equal((await my('public')).pages[0].slug,'tet')
 await op('spend',{day:new Date(Date.now()+25200000).toISOString().slice(0,10),source:'facebook',campaign:'X',amount:12000})
 await my('visit',{session:randomUUID(),source:'facebook',campaign:'X'})
 const r=await op('metrics')
 assert.equal((await op('conversions'))[0].gclid,'Click_15');assert.match(await (await fetch(base+'/products.xml')).text(),/90000 VND/)
 assert.equal(r.gross,170000);assert.equal(r.visits,1);assert.equal(r.costs,40000);assert.equal(r.channels[0].net,150000);assert.equal(r.channels[0].cost,12000)
 for(const payment of ['bank','vnpay','momo','zalopay']){
 const requestId=randomUUID(),d=await call('orders',{...b,requestId,payment},member,'',201)
 if(payment==='bank'){await my('request',{code:d.code,kind:'Hủy'});continue}
 const {url}=await my('pay/start',{requestId,code:d.code})
 assert.ok(url.startsWith('https://'))
 if(payment==='vnpay'){
 const ipn=async amount=>{
 const query=new URLSearchParams({vnp_Amount:amount,vnp_ResponseCode:'00',vnp_TmnCode:'local',vnp_TransactionNo:'37',vnp_TransactionStatus:'00',vnp_TxnRef:d.code})
 query.sort()
 const sig=createHmac('sha512','fixture').update(query.toString()).digest('hex')
 return (await (await fetch(base+'/api/v15/pay/vnpay?'+query+'&vnp_SecureHash='+sig)).json()).RspCode
 }
 assert.equal(await ipn(100),'04');assert.equal(await ipn(17000000),'00');assert.equal(await ipn(17000000),'02')
 await my('request',{code:d.code,kind:'Hủy'},400)
 }else if(payment==='zalopay'){
 const data=JSON.stringify({app_id:12,app_trans_id:'261226_'+d.code,amount:d.total,zp_trans_id:200})
 const mac=createHmac('sha256','key').update(data).digest('hex')
 await my('pay/zalopay',{data,mac:'invalid'},400)
 assert.equal((await my('pay/zalopay',{data,mac})).return_code,1)
 }else{
 const payload={amount:d.total,extraData:'',message:'ok',orderId:d.code,orderInfo:'order',orderType:'wallet',partnerCode:'test',payType:'qr',requestId:d.code,responseTime:1000,resultCode:0,transId:91}
 const msg='accessKey=sample&'+Object.entries(payload).map(x=>x.join('=')).join('&')
 payload.signature=createHmac('sha256','test').update(msg).digest('hex')
 const reply=await fetch(base+'/api/v15/pay/momo',{method:'POST',body:JSON.stringify(payload)})
 assert.equal(reply.status,204)
 }

 }
 assert.equal((await op('manage')).receipts.length,3)
 await op('work');await op('cases');await op('mail/queue')
 const before=(await get('SELECT stock FROM products WHERE id=1')).stock
 const pending=await call('orders',{...b,payment:'bank',requestId:randomUUID()},member,'',201)
 if(pg)await pg.query("UPDATE orders SET expires='2000-01-01' WHERE code=$1",[pending.code])
 else db.prepare("UPDATE orders SET expires='2000-01-01' WHERE code=?").run(pending.code)
 child.kill();await once(child,'exit')
 const repeat=spawn(process.execPath,[path.resolve('server.js'),'--fixture-v24'],{cwd:tmp,env:{PORT:'39115'},stdio:['ignore','pipe','inherit']})
 try{
 await once(repeat.stdout,'data')
 assert.equal((await get('SELECT status FROM orders WHERE code=?',pending.code)).status,'Đã hủy')
 assert.equal((await get('SELECT stock FROM products WHERE id=1')).stock,before)
 if(!pg)assert.equal((await get('PRAGMA integrity_check')).integrity_check,'ok')
 }finally{repeat.kill();await once(repeat,'exit')}
 if(pg)await pg.end();else db.close()
 console.log('PASS v15',n,'API responses + FEFO, staff collision, returns, finance, channels, signed sandbox IPN')
}finally{child.kill();if(child.exitCode===null&&child.signalCode===null)await once(child,'exit');fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5})}
