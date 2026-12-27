import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ha17-'))
fs.cpSync(import.meta.dirname+'/public',tmp+'/public',{recursive:true})
const child=spawn(process.execPath,[import.meta.dirname+'/server.js','--fixture-v24'],{cwd:tmp,env:{DATABASE_URL:process.env.QA19_DB||'',DEBUG_SQL19:'yes',PORT:'39217'},stdio:['ignore','pipe','inherit']})
let n=0
async function req(t,u,b={},status=200){
 const r=await fetch('http://127.0.0.1:39217/api/'+u,{method:'POST',headers:{authorization:t},body:JSON.stringify(b)})
 const d=await r.json();assert.equal(r.status,status,u+' '+(d.error||''));n++;return d
}
try{
 await once(child.stdout,'data')
 const login=async username=>(await req('','login',{username,password:'hoangan-local'})).token
 const a=await login('admin'),users={}
 const call=(t,action,b={},status=200)=>req(t,'suite17',{action,...b},status)
 for(const [name,department,extra17] of [['seller','sales','warehouse'],['book','finance',''],['agent','ops','']]){
 await req(a,'admin/user',{username:name,name,role:name==='agent'?'partner':'staff',department,extra17,password:'hoangan-local',active:true})
 users[name]=await login(name)}
 const {seller,book,agent}=users
 await call(agent,'home',{},403)
 const home=await call(seller,'home');assert(home.stock&&!home.bills&&home.crm)
 await call(seller,'bill',{},403);await call(book,'target',{},403)
 const phone='0900000000',worker='seller'
 const lead={worker,phone,kind:'lead',title:'test',stage:'Mới',action:'save',priority:'Cao'}
 const {id}=await req(seller,'work17',lead)
 await call(seller,'profile',{phone},403)
 await req(a,'work17',{...lead,id,version:1})
 await call(a,'saveProfile',{phone,name:'QA',tag:'VIP',channel:'Web',version:0})
 assert.equal((await call(seller,'profile',{phone})).profile.tag,'VIP')
 await call(a,'target',{worker,metric:'lead',goal:5})
 await req(seller,'work17',{...lead,id,version:2,stage:'Đã chốt'})
 await call(seller,'profile',{phone},403)
 assert.equal((await call(seller,'home')).kpis[0].actual,1)
 await call(a,'broadcast',{worker,body:'check'})
 const notes=(await call(seller,'home')).notes
 await call(seller,'read',{id:Math.max(...notes.map(x=>x.id))})
 assert((await call(seller,'home')).notes.every(x=>x.seen))
 await call(book,'bill',{kind:'Thu',party:'QA',ref:'B1',amount:100,due:'2026-12-01'})
 const pay={bill:'B1',amount:60,ref:'R1'}
 await call(book,'collect',pay);await call(book,'collect',pay,400)
 await call(book,'collect',{...pay,ref:'R2'},400)
 await call(book,'collect',{...pay,amount:40,ref:'R3'})
 assert.equal((await call(book,'home')).bills[0].balance,0)
 const count={pid:1,lot:0,actual:10,base:0,reason:'đếm'}
 let c=await call(seller,'count',count)
 await call(seller,'review',{id:c.ref,approve:true},403)
 await call(a,'review',{id:c.ref,approve:true})
 await call(a,'review',{id:c.ref,approve:true},400)
 assert.equal((await call(seller,'home')).stock[0].stock,10)
 c=await call(seller,'count',{...count,base:10,actual:8})
 await req(seller,'v7/manage',{action:'stock',id:1,delta:1,reason:'QA'})
 await call(a,'review',{id:c.ref,approve:true},400)
 await call(a,'review',{id:c.ref,approve:false})
 const partner=(await call(a,'home')).partners[0]
 await call(a,'dealer',{phone,version:0,uid:partner.id,name:'QA',level:'A',contact:'QA',active:true})
 assert.equal((await call(a,'home')).dealers[0].username,'agent')
 const {DatabaseSync}=await import('node:sqlite')
 if(process.env.QA19_DB)(await import('pg')).types.setTypeParser(20,Number)
 const pg=process.env.QA19_DB&&new (await import('pg')).Client({connectionString:process.env.QA19_DB})
 if(pg)await pg.connect()
 const db=pg?{prepare:s=>({run:x=>pg.query(s.replace('?','$1'),[x]),get:async()=> (await pg.query(s)).rows[0]}),exec:s=>pg.query(s),close:()=>pg.end()}:new DatabaseSync(tmp+'/data/shop.db')
 await db.prepare("INSERT INTO orders(code,status,payment,items) VALUES('HA00000123','Đã xác nhận','COD',?)").run(JSON.stringify([{id:1,qty:2}]))
 const pack={code:'HA00000123',qty:{1:2}}
 await call(seller,'pack',{...pack,qty:{1:1}},400)
 await call(seller,'pack',pack)
 await call(seller,'pack',pack,400)
 assert.equal((await db.prepare('SELECT status FROM orders').get()).status,'Chờ lấy hàng')
 await req(seller,'work17',{...lead,id,version:3},400)
 await call(book,'bill',{kind:'Trả',party:'QA',ref:'B2',amount:200,due:'2026-12-31'})
 await Promise.all(['Q1','Q2'].map(async ref=>{
 const response=await fetch('http://127.0.0.1:39217/api/suite17',{method:'POST',headers:{authorization:book},body:JSON.stringify({action:'collect',amount:150,bill:'B2',ref})})
 assert([200,400].includes(response.status));n++
 }))
 assert.equal((await call(book,'home')).bills.find(x=>x.ref==='B2').balance,50)
 await db.exec("INSERT INTO batches(pid,label,made,expiry,cost,remaining) VALUES(1,'LOT','2026-01-01','2030-01-01',10,5)")
 const lot=await call(seller,'count',{...count,lot:1,base:5,actual:2})
 await call(a,'review',{id:lot.ref,approve:true})
 assert.equal((await db.prepare('SELECT stock FROM products WHERE id=1').get()).stock,8)
 assert.equal((await db.prepare('SELECT remaining FROM batches').get()).remaining,2)
 const self=await call(a,'count',{...count,base:8,actual:9})
 await call(a,'review',{id:self.ref,approve:true},400)
 await call(a,'review',{id:self.ref,approve:false})
 const uid=(await req(a,'admin')).users.find(x=>x.username==='seller').id
 await req(a,'admin/user',{id:uid,role:'staff',department:'sales',extra17:'',active:true,name:'seller'})
 await call(seller,'home',{},403)
 assert(!(await call(await login('seller'),'home')).stock)
 await db.close()
 console.log('PASS V17 final',n,'HTTP responses: roles, scoped CRM, KPI, notices, AR, inventory, dealer, packing')
}finally{child.kill();await once(child,'exit');fs.rmSync(tmp,{recursive:true,force:true})}
