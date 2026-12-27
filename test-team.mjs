import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import os from 'node:os'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
process.chdir(import.meta.dirname)
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'ha-team-'))
fs.cpSync('public',temp+'/public',{recursive:true})
fs.copyFileSync('provision.cjs',temp+'/provision.cjs')
const child=spawn(process.execPath,[path.resolve('server.js'),'--fixture-v24'],{cwd:temp,env:{PORT:'39106',ADMIN_PASSWORD:'sample-test-pass'},stdio:['ignore','pipe','inherit']})
async function req(route,t='',b,code=200,method=b?'POST':'GET'){
 const r=await fetch('http://127.0.0.1:39106'+route,{method,headers:{authorization:t},body:b?typeof b==='string'?b:JSON.stringify(b):undefined})
 const text=await r.text();assert.equal(r.status,code,route+' '+text.slice(0,90))
 return text.startsWith('{')||text.startsWith('[')?JSON.parse(text):text
}
try{
 await once(child.stdout,'data')
 const csv=execFileSync(process.execPath,['provision.cjs'],{cwd:temp,encoding:'utf8'}).trim()
 const users=[['admin','sample-test-pass','owner'],...fs.readFileSync(path.join(temp,csv),'utf8').split('\r\n').slice(1).map(x=>x.split(','))]
 const sessions={owner:[],staff:[],partner:[]}
 for(const [username,password,role] of users){
 const login=await req('/api/login','',{username,password});assert.equal(login.role,role);sessions[role].push(login.token)
 }
 assert.deepEqual(Object.values(sessions).map(a=>a.length),[3,10,50])
 const a=sessions.owner[0],p=sessions.partner[0],s=sessions.staff[0]
 await req('/ctv')
 for(const url of ['/api/admin','/api/admin/orders','/api/admin/report','/api/v7/data','/api/v7/manage','/api/upload','/api/admin/product','/api/admin/user','/api/admin/status','/api/v7/clients'])await req(url,p,{},403)
 await req('/api/partner/order',s,{},403)
 const pdf='%PDF-1.4\nTest\n%%EOF'
 await req('/api/docs?title=QA',a,pdf)
 const [doc]=await req('/api/docs',p)
 assert.equal(await req('/api/docs/'+doc.id,p),pdf)
 await req('/api/docs',s,null,403)
 await req('/api/docs','',null,403)
 await req('/api/docs',p,pdf,403)
 await req('/api/docs/'+doc.id,a,null,200,'DELETE')
 await req('/api/docs/'+doc.id,p,null,404)
 await req('/api/admin/product',a,{id:1,name:'QA',stock:500,price:100000,visible:true,originalPrice:0,originalStock:0})
 const dv=JSON.parse(fs.readFileSync(temp+'/public/dvhc.json')),province=Object.keys(dv)[0]
 const base={province,ward:dv[province][0],address:'QA',payment:'cod',items:[{id:1,qty:1}],expectedTotal:135000,name:'QA'}
 const dt=[],codes=new Set(),workers=[...sessions.owner,...sessions.staff]
 const start=performance.now()
 for(let i=0;i<10;i++)await Promise.all([
 ...sessions.partner.map(async(t,j)=>{
 const begin=performance.now()
 const result=await req('/api/partner/order',t,{...base,phone:'0900000'+String(50*i+j).padStart(3,'0'),requestId:randomUUID()},201)
 codes.add(result.code);dt.push(performance.now()-begin)
 }),...workers.map(t=>req('/api/admin/orders',t,{}))])
 dt.sort((a,b)=>a-b)
 console.log('500 orders, 130 reads, seconds:',((performance.now()-start)/1000).toFixed(2),'p95 ms:',Math.ceil(dt[474]))
 assert.equal(codes.size,500)
 const db=new DatabaseSync(temp+'/data/shop.db')
 assert.equal(db.prepare('select count(distinct agent) n from orders').get().n,50)
 const d=await req('/api/admin',a)
 assert.equal(d.products[0].stock,0);assert.equal(d.orders.length,20);assert.equal(d.slice.count,500)
 assert.equal((await req('/api/admin/orders',s,{q:'ctv01'})).count,10)
 assert.equal((await req('/api/v7/clients',a,{page:9})).length,50)
 await req('/api/admin/status',s,{id:1,before:'Mới',status:'Đã xác nhận'})
 await req('/api/admin/status',a,{id:1,before:'Mới',status:'Đã hủy'},409)
 await req('/api/admin/user',a,{id:d.users.find(u=>u.username==='ctv01').id,role:'partner',name:'test',active:false})
 await req('/api/docs',p,null,403)
 console.log('PASS 63 users, roles, PDF, pagination, CRM, stock, session revocation')
 db.close()
}finally{child.kill();await once(child,'exit');fs.rmSync(temp,{recursive:true,force:true})}
