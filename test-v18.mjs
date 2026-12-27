import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import vm from 'node:vm'
process.chdir(import.meta.dirname)
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'v18-'))
fs.cpSync('public',tmp+'/public',{recursive:true})
const base='http://127.0.0.1:39280',child=spawn(process.execPath,[path.resolve('server.js'),'--fixture-v24'],{cwd:tmp,env:{PORT:'39280',LOYALTY18:'yes',TIKTOK_PIXEL_ID:'ABCDE123',SITE_URL:'https://example.invalid',ADS_SYNC_TOKEN:'a'.repeat(32),ADMIN_PASSWORD:'local_testing'},stdio:['ignore','pipe','inherit']})
let n=0
const call=async(p,b={},member='',authorization='',status=200)=>{
 const r=await fetch(base+'/api/'+p,{method:'POST',headers:{'X-Member':member,authorization},body:JSON.stringify(b)})
 const d=await r.json();assert.equal(r.status,status,p+' '+d.error);n++;return d
}
try{
 await once(child.stdout,'data')
 const admin=(await call('login',{username:'admin',password:'local_testing'})).token
 const adm=(p,b={},s)=>call('m/admin/'+p,b,'',admin,s)
 const user={name:'Demo',phone:'0900000000',email:'qa@example.org',password:randomUUID()}
 const a=(await call('m/register',user)).token
 const {DatabaseSync}=await import('node:sqlite')
 const db=new DatabaseSync(tmp+'/data/shop.db')
 const growth=(action,p={},t=admin,status=200)=>call('growth18',{action,...p},'',t,status)
 const loyalty=(action,b={},status=200)=>call('growth18',{action,...b},a,'',status)
 const date=new Date(Date.now()+25200000).toISOString().slice(0,10)
 await growth('report',{},'',403)
 await call('admin/user',{username:'ads',password:'password18',role:'staff',department:'marketing',active:true},'',admin)
 const ads=(await call('login',{username:'ads',password:'password18'})).token
 await growth('report',{},ads)
 await growth('cost',{},ads,403)
 await call('admin/product',{id:1,originalStock:0,originalPrice:0,price:1000000,stock:5,name:'QA',visible:true},'',admin)
 const page={slug:'test18',a:'Mẫu <test>',b:'Khác',body:'QA',pid:1,cta:'Mua',active:true}
 await growth('page',page)
 const html=await (await fetch(base+'/go/test18')).text()
 assert(html.includes('&#60;test&#62;')&&html.includes('/san-pham/1'))
 assert((await (await fetch(base+'/sitemap.xml')).text()).includes('/go/test18'))
 const session=randomUUID(),hit={slug:page.slug,session}
 const choice=await growth('visit',hit,'')
 assert.deepEqual(await growth('visit',hit,''),choice)
 await growth('page',{...page,a:'Sửa'},admin,400)
 const rows=[{day:date,source:'tiktok',campaign:'test',amount:30000}]
 await growth('cost',{rows},'Bearer '+'a'.repeat(32))
 await growth('cost',{rows})
 await growth('cost',{rows:[{...rows[0],amount:1},{...rows[0],amount:-1}]},admin,400)
 db.exec("UPDATE products SET cost=500000;UPDATE members SET verified=CURRENT_TIMESTAMP")
 const dv=JSON.parse(fs.readFileSync('public/dvhc.json')),province=Object.keys(dv)[0]
 const b={name:'Test',phone:user.phone,address:'X',province,ward:dv[province][0],payment:'cod',items:[{id:1,qty:1}],requestId:randomUUID(),expectedTotal:1035000,attribution:{source:'tiktok',campaign:'test'},sid18:session,slug18:page.slug,measure18:true,path18:[{source:'google'},{source:'tiktok'}]}
 const order=await call('orders',b,a,'',201)
 assert.deepEqual(await call('orders',b,a,'',201),order)
 assert.equal((await growth('report')).total.net,0)
 await call('admin/status',{id:1,status:'Hoàn thành'},'',admin)
 const r=await growth('report')
 assert.equal((await growth('report')).cached,true)
 assert.equal((await growth('report',{refresh:true})).cached,false)
 assert.equal(r.total.profit,505000);assert.equal(r.total.cac,30000)
 assert.equal(r.visits[0].converted,1);assert.equal(r.paths[0].key,'google → tiktok')
 assert.equal(r.rfm[0].f,1);assert.equal((await growth('report',{},ads)).rfm.length,0)
 assert.equal((await loyalty('loyalty')).points,100)
 const code=(await loyalty('exchange',{requestId:randomUUID()})).codes[0].voucher
 await loyalty('exchange',{requestId:randomUUID()},400)
 const quote={items:b.items,voucher:code}
 assert.equal((await call('quote',quote,a)).discount,20000)
 assert.equal((await call('quote',quote)).discount,0)
 assert.equal((await growth('draft',{pid:1})).ai,false)
 await growth('flow',{kind:'cart',title:'QA',body:'QA',hours:2,active:true})
 db.exec("INSERT INTO subscribers(email) SELECT email FROM members; INSERT INTO reminders VALUES(1,'[[1,1]]',datetime('now','-3 hours'))")
 const mod=(await import('./growth18.js')).default
 Object.assign(process.env,{SITE_URL:'https://example.invalid',AUTO18:'yes',RESEND_KEY:'mock',MAIL_FROM:'qa',TIKTOK_PIXEL_ID:'ABCDE123',TIKTOK_TOKEN:'mock'})
 const x=mod({db,tx:f=>f()})
 assert.equal(x.flow(),1);assert.equal(x.flow(),0)
 for(const kind of ['after','winback'])await growth('flow',{kind,title:'QA',body:'QA',hours:2,active:true})
 db.exec("UPDATE orders SET created=datetime('now','-3 hours')")
 assert.equal(x.flow(),0)
 db.exec("UPDATE timeline SET at=datetime('now','-3 hours') WHERE event='Hoàn thành'")
 assert.equal(x.flow(),2);assert.equal(x.flow(),0)
 db.exec("DELETE FROM subscribers;DELETE FROM sent18")
 assert.equal(x.flow(),0)
 x.capture('off',{},user.phone,1,[],'')
 x.capture('ok',{measure18:true},user.phone,1,[],'')
 global.fetch=async()=>({ok:false})
 await x.deliver()
 assert.equal(db.prepare("SELECT tries FROM tt18 WHERE state='queued'").get().tries,1)
 db.exec("UPDATE tt18 SET due=CURRENT_TIMESTAMP")
 let payload
 global.fetch=async(url,init)=>{payload=JSON.parse(init.body);return {ok:true,json:async()=>({code:0})}}
 await x.deliver()
 assert.equal(payload.data[0].event_id,'ok');assert(!JSON.stringify(payload).includes(user.phone))
 assert.equal(db.prepare("SELECT count(*) n FROM tt18 WHERE state='sent'").get().n,1)
 db.close()
 console.log('PASS V18',n,'HTTP responses + consent, report, A/B, access, email queue, voucher, TikTok mock')
}finally{child.kill();await once(child,'exit');fs.rmSync(tmp,{recursive:true,force:true})}
