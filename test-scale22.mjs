import {Client} from 'pg'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
process.chdir(import.meta.dirname)
const src=new URL(process.env.QA19_PG)
assert(['localhost','127.0.0.1','postgres-test'].includes(src.hostname))
const schema='scale'+randomBytes(10).toString('hex')
src.searchParams.set('options','-c search_path='+schema+',public')
const c=new Client({connectionString:String(src)}),tmp=fs.mkdtempSync(os.tmpdir()+'/scale22-')
let web
await c.connect()
await c.query('CREATE SCHEMA '+schema)
try{
 fs.cpSync('public',tmp+'/public',{recursive:true})
 execFileSync(process.execPath,[import.meta.dirname+'/server.js','--init-only'],{cwd:tmp,env:{}})
 const env={PORT:'39222',DATABASE_URL:String(src),DEBUG_SQL19:'yes'}
 execFileSync(process.execPath,['migrate19.js',tmp+'/data/shop.db'],{env})
 const q=s=>c.query(s)
 const size=Number(process.env.SCALE22||2000000)
 assert([2000,20000,200000,2000000].includes(size))
 const n=size/4
 await q(`INSERT INTO users(username,role,active) SELECT 'qa'||i,CASE WHEN i<=9 THEN 'owner' WHEN i<=109 THEN 'staff' ELSE 'partner' END,0 FROM generate_series(1,1109) i`)
 await q(`INSERT INTO members(email,phone,active) SELECT i||'@example.invalid','09'||lpad(i::text,8,'0'),0 FROM generate_series(1,${n}) i`)
 for(let i=0;i<size;i+=100000){
 await q(`INSERT INTO orders(code,name,phone,buyer,items,total,cost,freight,status,source,campaign,payment,paid)
 SELECT 'QA'||i,'QA','09'||lpad(((i-1)%${n}+1)::text,8,'0'),(i-1)%${n}+1,'[]',120000,50000,10000,'Hoàn thành','google','qa','COD','QA'
 FROM generate_series(${i+1},${Math.min(i+100000,size)}) i`)
 if(i%500000===0)console.log('Seeded through',Math.min(i+100000,size))
 }
 await q('ANALYZE orders')
 console.log('Synthetic rows',size,'orders',n,'member profiles and 1110 accounts incl inactive fixtures')
 web=spawn(process.execPath,[import.meta.dirname+'/server.js','--fixture-v24'],{cwd:tmp,env,stdio:['ignore','pipe','inherit']})
 await once(web.stdout,'data')
 let token=''
 async function api(p,b){
 const t=performance.now()
 const r=await fetch('http://127.0.0.1:39222/api/'+p,{method:'POST',headers:{authorization:token},body:JSON.stringify(b),signal:AbortSignal.timeout(90000)})
 const d=await r.json()
 console.log(p,r.status,Math.round(performance.now()-t),'ms')
 assert(r.ok,d.error)
 return d
 }
 token=(await api('login',{username:'admin',password:'hoangan-local'})).token
 assert.equal((await api('admin/orders',{q:'0900000001'})).count,4)
 assert.equal((await api('admin/orders',{})).count,size)
 const r=await api('growth18',{action:'report'})
 assert.equal(r.total.orders,size);assert.equal(r.total.profit,size*60000)
 assert.equal(r.total.fresh,n);assert.equal(r.segments['Mua lại'],n);assert.equal(r.ltv,480000)
 const next=await api('growth18',{action:'report'})
 assert.equal(next.cached,true);assert.equal(next.total.net,r.total.net)
 console.log('PASS totals, first purchase, search, LTV, segments')
}finally{
 if(web)web.kill()
 await c.query('DROP SCHEMA '+schema+' CASCADE');await c.end()
 fs.rmSync(tmp,{recursive:true,force:true})
}
