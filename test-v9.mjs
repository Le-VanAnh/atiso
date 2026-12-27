import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import vm from 'node:vm'
process.chdir(import.meta.dirname)
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'v9-'))
fs.cpSync('public',tmp+'/public',{recursive:true})
const base='http://127.0.0.1:39107',child=spawn(process.execPath,[path.resolve('server.js'),'--fixture-v24'],{cwd:tmp,env:{PORT:'39107',ADMIN_PASSWORD:'local_testing'},stdio:['ignore','pipe','inherit']})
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
 await call('m/register',user,'','',400)
 const m=(p,b={},s)=>call('m/'+p,b,a,'',s)
 await m('portal',{},403);await m('admin/list',{},403)
 await call('admin',{},a,'',401)
 const form={channel:'TikTok',profile:'QA',agree:true}
 await m('apply',form);await m('apply',form,400)
 const {rows}=await adm('list',{state:'pending'}),id=rows[0].id
 await adm('review',{id,state:'rejected',note:'Cần thêm thông tin'})
 assert.equal((await m('me')).application.state,'rejected')
 await m('apply',form);await adm('review',{id,state:'approved'});await adm('review',{id,state:'approved'},400)
 const {ref}=await m('me'),partner=(await m('portal')).token
 assert.ok(ref);await call('admin',{},'',partner,403)
 await call('admin/product',{id:1,originalStock:0,originalPrice:0,price:90000,stock:4,name:'QA',visible:true},'',admin)
 const c=(await call('m/register',{...user,email:'other@example.org'})).token
 const dv=JSON.parse(fs.readFileSync('public/dvhc.json')),province=Object.keys(dv)[0]
 const b={name:'Test',phone:'0900000000',address:'X',province,ward:dv[province][0],payment:'cod',items:[{id:1,qty:1}],requestId:randomUUID(),expectedTotal:125000,attribution:{ref,source:'facebook',medium:'cpc',campaign:'Sample'}}
 const {code}=await call('orders',b,c,'',201)
 assert.equal((await call('orders',b,c,'',201)).code,code)
 const history=await call('partner/history',{username:'other'},'',partner)
 assert.equal(history.orders.length,1);assert.equal(history.orders[0].key,'••••'+code.slice(-4));assert.equal(history.commission,null)
 assert(!JSON.stringify(history).includes(b.phone));assert(!JSON.stringify(history).includes(code))
 await call('partner/history',{},a,'',403)
 await call('admin/user',{username:'secondctv',role:'partner',active:true,password:'sample-test'},'',admin)
 const partner2=(await call('login',{username:'secondctv',password:'sample-test'})).token
 assert.equal((await call('partner/history',{ref},'',partner2)).orders.length,0)
 assert.equal((await m('me')).orders.length,0)
 assert.equal((await call('m/me',{},c)).orders[0].code,code)
 await call('admin/status',{id:1,status:'Hoàn thành'},'',admin)
 const result=(await adm('sources')).rows[0]
 assert.equal(result.n,1);assert.equal(result.revenue,125000);assert.equal(result.source,'facebook');assert.equal(result.entry,'affiliate');assert.ok(result.partner)
 await call('orders',{...b,requestId:randomUUID()},a,'',201)
 assert.equal((await call('admin',{},'',admin)).orders[0].entry,'web')
 await adm('lock',{id,active:false});await m('me',{},401)
 await call('partner/order',b,'',partner,403)
 await call('orders',{...b,requestId:randomUUID()},'','',201)
 assert.equal((await call('admin',{},'',admin)).orders[0].affiliate,null)
 await adm('lock',{id,active:true})
 const second=(await call('m/login',user)).token
 await call('m/logout',{},second);await call('m/me',{},second,'',401)
 assert.match(await(await fetch(base+'/tai-khoan')).text(),/account.js/)
 const src=fs.readFileSync('public/growth.js','utf8')
 for(const allow of ['yes','no']){
 const scripts=[],ctx={crypto:{randomUUID},localStorage:{haTracking:allow},sessionStorage:{},URLSearchParams,location:{search:'?utm_source=google&utm_campaign=abc&ref='+ref,pathname:'/'},window:{},fetch:async()=>({json:async()=>({tt:'TESTPIXEL',gtm:'GTM-ABC',pixel:'123456789',ga:'G-ABC123',ads:'AW-123',label:'test'})}),lines:()=>[],document:{createElement:()=>({}),head:{append:s=>scripts.push(s.src)},querySelector:()=>({firstChild:{},querySelectorAll:()=>[],addEventListener(){}}),addEventListener(){}}}
 ctx.window=ctx
 vm.runInNewContext(src,ctx);await new Promise(r=>setImmediate(r))
 assert.equal(ctx.attribution.ref,ref);assert.equal(ctx.attribution.source,'google')
 assert.equal(scripts.length,allow==='yes'?4:0)
 if(allow==='yes'){
 ctx.purchase({code,total:125000});ctx.purchase({code,total:125000})
 assert.equal(ctx.dataLayer.filter(x=>x[1]==='conversion').length,1)
 assert.equal(ctx.ttq.filter(x=>x[1]==='Purchase').length,1)
 assert.equal(ctx.ttq.find(x=>x[1]==='Purchase')[3].event_id,code)
 assert.equal(ctx.measure18().path18[0].source,'google')
 assert.equal(ctx.dataLayer.filter(x=>x.event==='ha_purchase').length,1)
 assert.equal(ctx.fbq.queue.filter(x=>x[1]==='Purchase').length,1)
 }}
 console.log('PASS v9',n,'API responses + ad tags simulated')
}finally{child.kill();await once(child,'exit');fs.rmSync(tmp,{recursive:true,force:true})}
