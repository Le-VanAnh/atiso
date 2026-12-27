import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import assert from 'node:assert/strict'
import {createHmac,randomUUID} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import vm from 'node:vm'
process.chdir(import.meta.dirname)
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ha7-'))
fs.cpSync('public',tmp+'/public',{recursive:true})
const secret=randomUUID(),port=39644,base='http://127.0.0.1:'+port
const started=()=>{
const child=spawn(process.execPath,['--require',path.resolve('test-provider.cjs'),path.resolve('server.js'),'--fixture-v24'],{cwd:tmp,env:{PORT:String(port),ADMIN_PASSWORD:'LocalTesting',SEPAY_SECRET:secret,GHN_TOKEN:'test',GHN_SHOP_ID:'123',OPENAI_API_KEY:'local-test'},stdio:['ignore','pipe','inherit']})
return child}
let child=started(),token='',n=0
const stop=async()=>{if(child.exitCode===null){child.kill();await once(child,'exit')}}
async function api(url,b={},status=200,headers={}){
 const r=await fetch(base+'/api/'+url,{method:'POST',headers:{authorization:token,...headers},body:JSON.stringify(b)})
 const x=await r.json()
 assert.equal(r.status,status,url+' '+x.error);n++;return x
}
const v=(p,...a)=>api('v7/'+p,...a),m=(action,b={},s)=>v('manage',{action,...b},s)
try{
 await once(child.stdout,'data')
 for(const url of ['/','/admin','/admin/','/san-pham/1','/robots.txt','/sitemap.xml','/shop.js','/manage.js','/s.css']){
 const r=await fetch(base+url);assert.equal(r.status,200)
 const t=await r.text();if(url==='/san-pham/1')assert.match(t,/@context/)
 if(url.endsWith('.js'))new Function(t)
 }
 assert.equal((await fetch(base+'/san-pham/99')).status,404)
 await v('data',{},401)
 const login=async()=>token=(await api('login',{username:'admin',password:'LocalTesting'})).token
 await login()
 await api('admin/settings',{account:'111222'})
 await api('admin/product',{id:1,name:'Cao',stock:3,price:150000,visible:true,originalStock:0,originalPrice:0})
 await m('stock',{id:1,delta:-4,reason:'test'},400)
 await m('stock',{id:1,delta:2,reason:'nhập'})
 const dv=JSON.parse(fs.readFileSync('public/dvhc.json')),province=Object.keys(dv)[0]
 const b={requestId:randomUUID(),name:'Khách thử',phone:'0900000000',province,ward:dv[province][0],address:'Nhà số 1',payment:'bank',items:[{id:1,qty:1}],expectedTotal:185000}
 const {code}=await api('orders',b,201)
 const find={code,phone:b.phone}
 await v('lookup',{code,phone:'0900000001'},400)
 const o=await v('lookup',find);assert.equal(o.address,undefined);assert.equal(o.paid,'')
 const payload={id:111,content:code,accountNumber:'111222',transferAmount:185000,transferType:'in'}
 const hook=(b,s=200,t=String(Math.floor(Date.now()/1000)))=>v('sepay',b,s,{'x-sepay-timestamp':t,'x-sepay-signature':'sha256='+createHmac('sha256',secret).update(t+'.'+JSON.stringify(b)).digest('hex')})
 await v('sepay',payload,403);await hook(payload,403,'123');await hook({...payload,accountNumber:'0'},400)
 await hook({...payload,id:112,transferAmount:100})
 assert.equal((await v('lookup',find)).paid,'')
 await hook(payload);await hook(payload)
 assert.equal((await v('lookup',find)).paid,'SePay')
 let x=await v('data');assert.equal(x.transfers.length,2);assert.equal(x.moves[0].balance,4);assert.match(x.moves[0].reason,/Đặt hàng/)
 await m('note',{phone:b.phone,note:'Gọi trước'})
 assert.equal((await v('data')).crm[0].note,'Gọi trước')
 await api('admin/status',{id:1,status:'Đã xác nhận'})
 await m('book',{id:1,weight:500,length:12,width:12,height:14})
 await m('book',{id:1},400);await m('sync',{id:1})
 assert.equal((await v('lookup',find)).delivery,'delivering')
 const review={...find,stars:5,product:1,body:'Cao'}
 await v('review',review,400)
 await api('admin/status',{id:1,status:'Hoàn thành'})
 await v('review',review);await v('review',review,400)
 assert.equal((await v('public')).reviews.length,0)
 await m('moderate',{code,id:1,visible:true});await m('post',{title:'Đà Lạt',body:'Hoa',visible:true})
 assert.equal((await v('public')).reviews.length,1);assert.equal((await v('public')).posts[0].title,'Đà Lạt')
 const room='a'.repeat(32)
 assert.equal((await v('chat',{room,body:'Chào',ai:true})).at(-1).sender,'AI')
 await m('reply',{room,body:'Dạ'})
 assert.equal((await v('chat',{room})).at(-1).body,'Dạ')
 assert.deepEqual(await v('chat',{room:'b'.repeat(32)}),[])
 await v('news',{email:'qa@example.com',consent:true});assert.equal((await v('data')).emails.length,1)
 await v('news',{email:'qa@example.com',unsubscribe:true});assert.equal((await v('data')).emails.length,0)
 await m('backup')
 x=await v('data');assert.equal(x.backups.length,2)
 const file=tmp+'/data/backups/'+x.backups[0]
 const copy=new DatabaseSync(file,{readOnly:true})
 assert.equal(copy.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
 assert.equal(copy.prepare('SELECT paid FROM orders').get().paid,'SePay');copy.close()
 await stop();fs.copyFileSync(file,tmp+'/data/shop.db');child=started();await once(child.stdout,'data')
 await login();assert.equal((await v('lookup',find)).status,'Hoàn thành')
 const els={},node=k=>els[k]??={classList:{toggle(){}},value:'',add(){},addEventListener(){},remove(){},setAttribute(){},insertAdjacentHTML(){},querySelector:()=>node('inner')}
 const ctx={MutationObserver:class{observe(){}},window:{},document:{querySelector:node,querySelectorAll:()=>[],addEventListener(){},getElementById:node},crypto:globalThis.crypto,addEventListener(){},localStorage:{},setInterval(){},setTimeout,clearTimeout,location:{hash:'',pathname:'/'},Option:class{},IntersectionObserver:class{observe(){}},fetch:(u,b)=>fetch(base+u,b)}
 for(const [file,js] of [['index','shop'],['admin','manage']]){
 const c=vm.createContext({...ctx,window:{}})
 if(file==='admin'){for(const name of ['sections251','edit251']){vm.runInContext(fs.readFileSync('public/'+name+'.js','utf8'),c);Object.assign(c,c.window)}}
 vm.runInContext(fs.readFileSync('public/'+file+'.html','utf8').split('<script>')[1].split('</script>')[0],c)
 vm.runInContext(fs.readFileSync('public/'+js+'.js','utf8'),c)
 if(file==='admin'){
 await vm.runInContext('T='+JSON.stringify(token)+';load()',c)
 assert.match(node('#rows').innerHTML,/Đồng bộ GHN/)
 for(const tab of ['stock','crm','services','editor','inbox']){
 vm.runInContext('tab="'+tab+'";show()',c)
 for(let i=0;i<60&&node('#app').textContent==='Đang tải…';i++){await new Promise(r=>setTimeout(r,5));if(node('#app').innerHTML?.startsWith('<h2>'))break}
 assert.match(node('#app').innerHTML,/<h2>/);node('#app').innerHTML=''
 }
 }else{await vm.runInContext('load()',c);assert.match(node('#list').innerHTML,/san-pham\/1/)}
 }
 console.log('PASS v7',n,'API responses, provider mocks, SEO, SQLite restore, UI scripts (DOM simulation)')
}finally{await stop();fs.rmSync(tmp,{recursive:true,force:true})}
