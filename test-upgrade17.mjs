import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ha17-up-'))
const old=path.resolve(process.argv[2]||'../v16')
assert(fs.existsSync(old+'/server.js'),'Provide V16 folder')
async function run(dir,fn){
 fs.cpSync(dir+'/public',tmp+'/public',{recursive:true})
 const proc=spawn(process.execPath,[dir+'/server.js'],{cwd:tmp,env:{PORT:'39218'},stdio:['ignore','pipe','inherit']})
 await once(proc.stdout,'data')
 const db=new DatabaseSync(tmp+'/data/shop.db')
 try{await fn(db)}finally{db.close();proc.kill();await once(proc,'exit')}
}
try{
 await run(old,async db=>{
 assert.equal((await (await fetch('http://127.0.0.1:39218/healthz')).json()).version,Number(process.argv[3]||16))
 db.exec("UPDATE products SET stock=19 WHERE id=1;INSERT INTO orders(code,name,phone,total,status,items) VALUES('HA12345678','QA','0900000000',43000,'Hoàn thành','[]'); INSERT INTO customers VALUES('0900000000','QA')")
 const token=(await (await fetch('http://127.0.0.1:39218/api/login',{method:'POST',body:JSON.stringify({username:'admin',password:'hoangan-local'})})).json()).token
 assert.equal((await fetch('http://127.0.0.1:39218/api/admin/user',{method:'POST',headers:{authorization:token},body:JSON.stringify({username:'staff17',password:'fixture17',active:true,role:'staff'})})).status,200)
 })
 for(let i=0;i<2;i++)await run(import.meta.dirname,async db=>{
 assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
 assert.equal(db.prepare('SELECT stock FROM products WHERE id=1').get().stock,19)
 assert.equal(db.prepare('SELECT note FROM customers').get().note,'QA')
 const token=(await (await fetch('http://127.0.0.1:39218/api/login',{method:'POST',body:JSON.stringify({username:'staff17',password:'fixture17'})})).json()).token
 const data=await (await fetch('http://127.0.0.1:39218/api/admin',{headers:{authorization:token}})).json()
 assert.equal(data.me.department,'ops');assert.equal(data.orders[0].code,'HA12345678')
 })
 console.log('PASS migration -> V25 twice: integrity, existing login, order, stock, note')
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
