import {DatabaseSync} from 'node:sqlite'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import assert from 'node:assert/strict'
import ops19 from './ops19.js'
import snap from './tools/snapshot19.cjs'
const root=import.meta.dirname,tmp=fs.mkdtempSync(os.tmpdir()+'/test-ops19-')
fs.cpSync(root+'/public',tmp+'/public',{recursive:true})
process.chdir(tmp)
try{
execFileSync(process.execPath,[root+'/server.js','--init-only'],{env:{}})
const db=new DatabaseSync('data/shop.db')
db.exec("INSERT INTO orders(code,carrier,tracking,delivery,status,payment,total)VALUES('HA12345678','GHN','X1','','Đang giao','COD',100000)")
process.env.GHN_TOKEN='mock';process.env.GHN_SHOP_ID='mock'
delete process.env.S3_BUCKET;delete process.env.DATABASE_URL;delete process.env.REDIS_URL;delete process.env.ALERT_URL
let events=0
const x=ops19({db,SES:new Map(),ops:{event:()=>events++},tx:f=>f()})
assert.equal(x.enqueue(),1);assert.equal(x.enqueue(),0)
global.fetch=async()=>({ok:true,json:async()=>({code:200,data:{order_code:'X2',status:'delivered'}})})
await x.tick()
assert.equal(db.prepare('SELECT tries FROM jobs19').get().tries,1)
assert.equal(events,0)
for(const status of ['delivery_fail','delivery_fail','returned']){
 global.fetch=async()=>({ok:true,json:async()=>({code:200,data:{order_code:'X1',status}})})
 x.enqueue();db.exec('UPDATE jobs19 SET due=CURRENT_TIMESTAMP');await x.tick()
}
assert.equal(events,2)
assert.equal(db.prepare('SELECT delivery FROM orders').get().delivery,'returned')
assert.equal(db.prepare('SELECT paid FROM orders').get().paid,'')
db.close()
fs.writeFileSync('data/up/file.webp','qa')
await snap.snapshot('backup')
snap.restore('backup','restored')
assert.equal(fs.readFileSync('restored/up/file.webp','utf8'),'qa')
fs.appendFileSync('backup/shop.db','x')
assert.throws(()=>snap.restore('backup','bad'))
console.log('PASS GHN mock mismatched ID, retry, failure, return, duplicate, no fake payment, media restore and damaged backup rejection')
}finally{process.chdir(root);fs.rmSync(tmp,{recursive:true,force:true})}
