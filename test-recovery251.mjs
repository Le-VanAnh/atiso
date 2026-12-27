import {Client} from 'pg'
import {randomBytes} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
const src=new URL(process.env.QA19_PG),root=import.meta.dirname,old=path.resolve(process.argv[2]||'../v241')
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
 const login=await fetch(base+'/api/login',{method:'POST',body:JSON.stringify({username:'admin',password:'fixture-25-change'})})
 assert(login.ok)
 const {token}=await login.json()
 await check(health.version,token)
 }finally{web.kill();if(web.exitCode===null&&web.signalCode===null)await once(web,'exit')}
}
const env={DATABASE_URL:String(src)}
await c.connect()
await c.query('CREATE SCHEMA '+schema)
try{
 await app(old,{ADMIN_PASSWORD:'fixture-25-change'},async version=>{
 assert.equal(version,25)
 const db=new DatabaseSync(tmp+'/data/shop.db')
 db.exec(`UPDATE products SET stock=29 WHERE id=1;
 INSERT INTO orders(code,name,phone,items,total,status) VALUES('HA12345671','QA','0900000000','[]',125000,'Hoàn thành');
 INSERT INTO customers VALUES('0900000000','Kiểm tra Đà Lạt');
 INSERT INTO ads VALUES('2026-12-27','google','qa',1500);
 INSERT INTO documents(title,content) VALUES('QA',x'255044462d00ff');`)
 db.close();fs.writeFileSync(tmp+'/data/up/a.webp','fixture18')
 })
 // Existing V25 database
 run('migrate19.js',['data/shop.db'],env)
 const check=async(version,token)=>{
 assert.equal(version,25)
 const d=await (await fetch(base+'/api/admin',{headers:{authorization:token}})).json()
 assert.equal(d.orders[0].code,'HA12345671')
 assert.equal(d.products.find(x=>x.id===1).stock,29)
 }
 await app(root,env,async(v,t)=>{
 await check(v,t)
 const send=async(path,body)=>{const r=await fetch(base+'/api/'+path,{method:'POST',headers:{authorization:t},body:JSON.stringify(body)});assert.equal(r.status,200,await r.text())}
 const blocks251=[{type:'image',src:'/ha/11.webp'},{type:'text',text:'Giữ nguyên tiếng Việt'}]
 await send('v7/manage',{action:'post',title:'Thử V25.1',visible:true,blocks251})
 await send('admin/settings',{layout251:JSON.stringify({chuyen:{title:'Đà Lạt',seconds:6,images:[blocks251[0]]}})})
 })
 run('tools/snapshot19.cjs',['save','snapshot'],env)
 fs.renameSync(tmp+'/data',tmp+'/original')
 run('tools/snapshot19.cjs',['restore','snapshot','data'])
 const restored=new DatabaseSync(tmp+'/data/shop.db')
 assert.equal(restored.prepare('SELECT note FROM customers').get().note,'Kiểm tra Đà Lạt')
 assert.equal(restored.prepare('SELECT amount FROM ads').get().amount,1500)
 assert.equal(restored.prepare('SELECT hex(content) value FROM documents').get().value,'255044462D00FF')
 assert.equal(JSON.parse(restored.prepare("SELECT blocks251 FROM posts WHERE title='Thử V25.1'").get().blocks251)[1].text,'Giữ nguyên tiếng Việt')
 assert.equal(JSON.parse(restored.prepare("SELECT v FROM settings WHERE k='layout251'").get().v).chuyen.title,'Đà Lạt')
 restored.close()
 assert.equal(fs.readFileSync(tmp+'/data/up/a.webp','utf8'),'fixture18')
 await app(root,{},check)
 console.log('PASS V25 SQLite → V25.1 PostgreSQL → snapshot → V25.1 SQLite; original login, order, stock, CRM Unicode, spend, binary document and media + new blocks + gallery')
}finally{await c.query('DROP SCHEMA '+schema+' CASCADE');await c.end();fs.rmSync(tmp,{recursive:true,force:true})}
