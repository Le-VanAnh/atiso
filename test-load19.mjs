import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
process.chdir(import.meta.dirname)
const tmp=fs.mkdtempSync(os.tmpdir()+'/load19-')
fs.cpSync('public',tmp+'/public',{recursive:true})
const base='http://127.0.0.1:39819/api/',child=spawn(process.execPath,[import.meta.dirname+'/server.js'],{cwd:tmp,env:{PORT:39819,STRICT_QUOTE24:'yes',REDIS_URL:process.env.QA19_REDIS||''},stdio:['ignore','pipe','inherit']})
async function post(path,body={},authorization='',status=200){
 const r=await fetch(base+path,{method:'POST',headers:{authorization},body:JSON.stringify(body),signal:AbortSignal.timeout(60000)}).catch(err=>{console.error('Transport error',path,'exit',child.exitCode,child.signalCode);throw err})
 const d=await r.json();if(status)assert.equal(r.status,status,path+' '+d.error);return status?d:r.status
}
try{
await once(child.stdout,'data')
const a=(await post('login',{username:'admin',password:'hoangan-local'})).token
const user={username:'refqa',password:'sample-pass',role:'partner',active:true}
await post('admin/user',user,a)
const t=(await post('login',user)).token
const dv=JSON.parse(fs.readFileSync('public/dvhc.json')),province=Object.keys(dv)[0]
const payload=()=>({name:'QA',phone:'0900000001',province,ward:dv[province][0],address:'Test',payment:'cod',items:[{id:1,qty:1}],expectedTotal:135000,confirmedLines:[{id:1,qty:1,price:100000}],confirmedFees:{ship:35000,discount:0},requestId:randomUUID()})
const N=Number(process.env.LOAD19||500)
await post('admin/product',{id:1,name:'QA',stock:N,price:100000,originalPrice:150000,originalStock:1000,visible:true},a)
const same=payload();same.requestId=same.requestId.replaceAll('-','')
assert.equal(new Set((await Promise.all(Array.from({length:20},()=>post('orders',same,'',201)))).map(x=>x.code)).size,1)
const receipt={requestId:same.requestId,phone:same.phone}
assert.equal((await post('receipt21',receipt)).total,135000)
await post('receipt21',receipt,t,404)
await post('receipt21',{...receipt,phone:'0900000002'},'',404)
const via=payload();via.requestId=via.requestId.replaceAll('-','')
const ctv=await post('partner/order',via,t,201)
assert.equal((await post('receipt21',via,t)).code,ctv.code)
await post('receipt21',via,'',404)
console.log('PASS receipt owner scope, wrong phone, CTV separation')
const dt=[],ids=new Set(),start=performance.now()
for(let i=0;i<N-11;i+=50){if(i%1000===0)console.log("orders",i);await Promise.all(Array.from({length:Math.min(50,N-11-i)},async()=>{
 const now=performance.now(),o=await post('partner/order',payload(),t,201);ids.add(o.code);dt.push(performance.now()-now)
}))}
assert.equal(ids.size,N-11)
const end=await Promise.all(Array.from({length:30},()=>post('partner/order',payload(),t,0)))
assert.equal(end.filter(s=>s===201).length,9);assert.equal(end.filter(s=>s===400).length,21)
const result=await post('admin',{},a)
assert.equal(result.slice.count,N);assert.equal(result.products.find(x=>x.id===1).stock,0)
console.log('PASS',N,'orders burst 50; retry x20 = 1; race 30 for 9 = 9; stock 0;',Math.round(performance.now()-start),'ms p95',Math.round(dt.sort((a,b)=>a-b)[Math.floor(.95*dt.length)]),'ms')
const now=performance.now()
await Promise.all(Array.from({length:1000},async()=>{const res=await fetch(base+'products',{signal:AbortSignal.timeout(60000)});assert.equal(res.status,200);assert.equal((await res.json()).find(x=>x.id===1).stock,0)}))
console.log('PASS 1000 parallel catalog requests',Math.round(performance.now()-now),'ms')
}finally{child.kill();await once(child,'exit');fs.rmSync(tmp,{recursive:true,force:true})}
