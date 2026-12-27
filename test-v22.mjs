import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
const tmp=fs.mkdtempSync(os.tmpdir()+'/ha22-')
fs.cpSync(import.meta.dirname+'/public',tmp+'/public',{recursive:true})
const child=spawn(process.execPath,[import.meta.dirname+'/server.js','--fixture-v24'],{cwd:tmp,env:{PORT:'39922'},stdio:['ignore','pipe','inherit']})
let token=''
async function post(p,b,status=200){
 const r=await fetch('http://127.0.0.1:39922/api/'+p,{method:'POST',headers:{authorization:token},body:JSON.stringify(b)})
 const d=await r.json();assert.equal(r.status,status,d.error);return d
}
try{
await once(child.stdout,'data')
token=(await post('login',{username:'admin',password:'hoangan-local'})).token
const db=new DatabaseSync(tmp+'/data/shop.db')
db.exec("INSERT INTO orders(code,phone,total,items,paid,status) VALUES('HA00000000','0900000001',50000,'[]','test','Đã hủy')")
const insert=db.prepare("INSERT INTO orders(code,phone,total,items,cost,freight,refunded,paid,status) VALUES(?,?,120000,'[]',50000,10000,10000,'QA','Hoàn thành')")
for(let i=0;i<210;i++)insert.run('QA'+i,'090'+String(i%105).padStart(7,'0'))
const report=()=>post('ops19',{action:'report'})
assert.equal((await report()).pendingRefunds[0].pending,50000)
const refund={code:'HA00000000',amount:20000,reference:'QA22'}
await post('v15/refund',refund)
await post('v15/refund',refund,400)
assert.equal((await report()).pendingRefunds[0].pending,30000)
await post('v15/refund',{...refund,amount:30000,reference:'QA22B'})
assert.equal((await report()).pendingRefunds.length,0)
const r=await post('growth18',{action:'report'})
assert.equal(r.total.net,210*110000);assert.equal(r.total.profit,210*50000)
assert.equal(r.total.cancel,1);assert.equal(r.total.fresh,105)
assert.equal(r.rfm.length,100);assert.equal(r.segments['Mua lại'],105);assert.equal(r.ltv,220000)
db.close()
console.log('PASS 105 customers, 210 completed orders, net profit inputs, segment totals beyond top 100, cancelled payment, partial + duplicate + full refund')
}finally{child.kill();await once(child,'exit');fs.rmSync(tmp,{recursive:true,force:true})}
