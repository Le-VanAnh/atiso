import {Client} from 'pg'
import {randomBytes} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
const src=new URL(process.env.QA19_PG),root=import.meta.dirname,old=path.resolve(process.argv[2]||'../v18')
assert(['localhost','127.0.0.1','postgres-test'].includes(src.hostname))
assert(fs.existsSync(old+'/server.js'))
const schema='restore'+randomBytes(10).toString('hex'),base='http://127.0.0.1:39883'
src.searchParams.set('options','-c search_path='+schema+',public')
const tmp=fs.mkdtempSync(os.tmpdir()+'/restore23-'),c=new Client({connectionString:String(src)})
const run=(script,args,env={})=>execFileSync(process.execPath,[root+'/'+script,...args],{env,cwd:tmp,timeout:60000})
async function app(dir,env,check){
 fs.cpSync(dir+'/public',tmp+'/public',{recursive:true})
 const web=spawn(process.execPath,[dir+'/server.js'],{cwd:tmp,env:{PORT:39883,...env},stdio:['ignore','pipe','inherit']})
 try{
 await once(web.stdout,'data')
 const health=await (await fetch(base+'/healthz')).json()
 const login=await fetch(base+'/api/login',{method:'POST',body:JSON.stringify({username:'admin',password:'fixture-18-change'})})
 assert(login.ok)
 const {token}=await login.json()
 await check(health.version,token)
 }finally{web.kill();if(web.exitCode===null&&web.signalCode===null)await once(web,'exit')}
}
const env={DATABASE_URL:String(src)}
await c.connect()
await c.query('CREATE SCHEMA '+schema)
try{
 await app(old,{ADMIN_PASSWORD:'fixture-18-change'},async version=>{
 assert.equal(version,18)
 const db=new DatabaseSync(tmp+'/data/shop.db')
 db.exec(`UPDATE products SET stock=29 WHERE id=1;
 INSERT INTO orders(code,name,phone,items,total,status) VALUES('HA12345671','QA','0900000000','[]',125000,'Hoàn thành');
 INSERT INTO customers VALUES('0900000000','Kiểm tra Đà Lạt');
 INSERT INTO ads VALUES('2026-12-27','google','qa',1500);
 INSERT INTO documents(title,content) VALUES('QA',x'255044462d00ff');`)
 db.close();fs.writeFileSync(tmp+'/data/up/a.webp','fixture18')
 })
 run('server.js',['--init-only'])
 run('migrate19.js',['data/shop.db'],env)
 const check=async(version,token)=>{
 assert.equal(version,25)
 const d=await (await fetch(base+'/api/admin',{headers:{authorization:token}})).json()
 assert.equal(d.orders[0].code,'HA12345671')
 assert.equal(d.products.find(x=>x.id===1).stock,29)
 }
 await app(root,env,check)
 run('tools/snapshot19.cjs',['save','snapshot'],env)
 fs.renameSync(tmp+'/data',tmp+'/original')
 run('tools/snapshot19.cjs',['restore','snapshot','data'])
 const restored=new DatabaseSync(tmp+'/data/shop.db')
 assert.equal(restored.prepare('SELECT note FROM customers').get().note,'Kiểm tra Đà Lạt')
 assert.equal(restored.prepare('SELECT amount FROM ads').get().amount,1500)
 assert.equal(restored.prepare('SELECT hex(content) value FROM documents').get().value,'255044462D00FF')
 restored.close()
 assert.equal(fs.readFileSync(tmp+'/data/up/a.webp','utf8'),'fixture18')
 await app(root,{},check)
 console.log('PASS V18 SQLite → V25 PostgreSQL → snapshot → V25 SQLite; original login, order, stock, CRM Unicode, spend, binary document and media')
}finally{await c.query('DROP SCHEMA '+schema+' CASCADE');await c.end();fs.rmSync(tmp,{recursive:true,force:true})}
