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
const base='http://127.0.0.1:39124',child=spawn(process.execPath,['--require',path.resolve('test24.cjs'),path.resolve('server.js'),'--fixture-v24'],{cwd:tmp,env:{STRICT_QUOTE24:'yes',VERIFY_CTV24:'yes',TWILIO_SID:'qa',TWILIO_TOKEN:'qa',TWILIO_VERIFY_SID:'qa',DATABASE_URL:process.env.QA19_DB||'',DEBUG_SQL19:'yes',PAY_MODE:'sandbox',VNP_TMN:'local',VNP_SECRET:'fixture',RESEND_KEY:'fixture',MAIL_FROM:'dev@example.org',SITE_URL:'https://shop.example.org',MOMO_PARTNER:'test',MOMO_ACCESS:'sample',MOMO_SECRET:'test',ZALO_APP:'12',ZALO_KEY1:'key',ZALO_KEY2:'key',PORT:'39124',ADMIN_PASSWORD:'local_testing'},stdio:['ignore','pipe','inherit']})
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
 const adm=(p,b={},s)=>call(p,b,'',admin,s)
 await call('m/register',{...user,phone:'0000000000'},'','',400)
 await call('m/register',{...user,email:'a@-bad.vn'},'','',400)
 const member=(await call('m/register',user)).token
 const my=(p,b={},s)=>call(p,b,member,'',s)
 const form={channel:'TikTok',profile:'QA',agree:true}
 await my('m/apply',form,400)
 await my('m/phone24',{},400)
 await my('v15/mail/verify')
 const token=(await get("SELECT body FROM outbox")).body.split('=').pop()
 await my('v15/mail/complete',{token})
 await my('m/apply',form,400)
 await my('m/phone24');await my('m/phone24',{},400)
 await my('m/phone24',{code:'123456'},400)
 assert.equal((await my('m/me')).phoneVerified,false)
 await new Promise(r=>setTimeout(r,2100))
 await my('m/phone24',{code:'582604'})
 assert.equal((await my('m/me')).phoneVerified,true)
 await my('m/apply',form)
 await my('m/profile',{...user,phone:'0900000001'})
 assert.equal((await my('m/me')).phoneVerified,false)
 await adm('m/admin/review',{id:1,state:'approved'},400)
 console.log('PASS register, CTV verification gates, mock email + SMS, throttle, wrong OTP, changed number')
 assert.match((await op('lot',{},400)).error,/mã lô/)
 assert.match((await op('page',{},400)).error,/Đường dẫn/)
 assert.match((await op('offer',{},400)).error,/Nhập mã/)
 assert.match((await op('offer',{voucher:'NOPE'},400)).error,/Không tìm thấy mã/)
 assert.match((await call('v7/lookup',{code:'HA00000001',phone:'0000000000'},'','',400)).error,/10 chữ số/)
 const coupon={code:'TRY',value:1,type:'percent',active:false,qty:1,min:1}
 await adm('admin/voucher',coupon)
 assert.match((await adm('admin/voucher',{...coupon,value:101,originalQty:1},400)).error,/100%/)
 const existing=(await adm('admin')).vouchers.find(v=>v.code==='TRY')
 assert.equal(existing.value,1);assert.equal(existing.active,0)
 console.log('PASS lot, offer, landing, phone format, 101% rejected without overwriting disabled voucher')
 const product=(id,price,originalPrice=0,originalStock=0)=>adm('admin/product',{id,price,originalStock,originalPrice,stock:5,name:'QA '+id,visible:true})
 await product(0,1000);await product(1,2000)
 const stock=(delta,reason)=>adm('v7/manage',{action:'stock',id:3,delta,reason},400)
 assert.match((await stock(-6,'QA')).error,/vượt tồn 1.*5/)
 assert.match((await stock(-1,'')).error,/lý do.*5/)
 assert.match((await op('case',{},400)).error,/mã đơn/)
 assert.match((await op('case',{code:'HA'},400)).error,/lý do/)
 console.log('PASS stock delta, reason, return fields')
 const dv=JSON.parse(fs.readFileSync('public/dvhc.json')),province=Object.keys(dv)[0]
 const items=[{id:3,qty:1},{id:1,qty:1}]
 const quote=async()=>{const q=await call('quote',{items});return {expectedTotal:q.total,confirmedLines:q.items,confirmedFees:{ship:q.ship,discount:q.discount}}}
 const b={name:'QA',phone:user.phone,address:'Test',province,ward:dv[province][0],payment:'cod',items,requestId:randomUUID(),...await quote()}
 await call('orders',{...b,confirmedLines:undefined,confirmedFees:undefined},'','',400)
 await product(3,800,1000,5);await product(1,2200,2000,5)
 assert.match((await call('orders',b,'','',400)).error,/thay đổi/)
 assert.equal((await get('SELECT stock FROM products WHERE id=3')).stock,5)
 assert.equal((await get('SELECT count(*) n FROM orders')).n,0)
 Object.assign(b,await quote())
 const order=await call('orders',b,'','',201)
 assert.equal((await call('orders',b,'','',201)).code,order.code)
 assert.equal((await get('SELECT stock FROM products WHERE id=3')).stock,4)
 await adm('v7/manage',{action:'stock',delta:-4,id:3,reason:'QA'})
 await call('orders',{...b,requestId:randomUUID()},'','',400)
 assert.equal((await get('SELECT count(*) n FROM orders')).n,1)
 console.log('PASS equal-total stale prices rolled back, retry once, stock lost after quote;',n,'responses')
 if(pg)await pg.end();else db.close()
}finally{child.kill();fs.rmSync(tmp,{recursive:true,force:true})}
