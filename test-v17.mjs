import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ha17-'))
fs.cpSync(import.meta.dirname+'/public',tmp+'/public',{recursive:true})
const child=spawn(process.execPath,[import.meta.dirname+'/server.js','--fixture-v24'],{cwd:tmp,env:{PORT:'39217'},stdio:['ignore','pipe','inherit']})
let n=0
async function req(t,u,b={},status=200){
 const r=await fetch('http://127.0.0.1:39217/api/'+u,{method:'POST',headers:{authorization:t},body:JSON.stringify(b)})
 const d=await r.json();assert.equal(r.status,status,u+' '+(d.error||''));n++;return d
}
try{
 await once(child.stdout,'data')
 const login=async username=>(await req('','login',{username,password:'hoangan-local'})).token
 const a=await login('admin'),users={}
 for(const department of ['ops','sales','care','marketing','finance','warehouse']){
 await req(a,'admin/user',{username:department,name:department,department,password:'hoangan-local',role:'staff',active:true})
 const t=users[department]=await login(department)
 assert.equal((await req(t,'admin')).me.department,department)
 for(const u of ['admin/product','admin/delete','admin/voucher','admin/user','admin/report','v7/clients','upload'])await req(t,u,{},403)
 await req(t,'admin/orders',{csv:true},403)
 if(department!=='ops')await req(t,'admin/orders',{},403)
 }
 const save={action:'save',kind:'lead',title:'Mẫu',worker:'sales',phone:'0900000000',priority:'Cao',stage:'Hẹn lại',due:'2025-01-01T12:00'}
 const {id}=await req(a,'work17',save)
 await req(a,'work17',save,400)
 assert.equal((await req(users.sales,'work17',{filter:'late'})).rows.length,1)
 assert.equal((await req(users.care,'work17')).rows.length,0)
 await req(users.care,'work17',{action:'detail',id},400)
 await req(users.sales,'work17',{...save,id,version:1,worker:'care'},400)
 await req(users.sales,'work17',{...save,id,version:1,note:'Gọi lại'})
 await req(a,'work17',{...save,id,version:1},400)
 await req(a,'work17',{...save,id,version:2,worker:'care'})
 await req(users.sales,'work17',{action:'detail',id},400)
 assert.equal((await req(users.care,'work17',{action:'detail',id})).history.length,3)
 await req(users.care,'work17',{...save,kind:'ticket',worker:'care',stage:'Tiếp nhận'})
 await req(users.warehouse,'work17',{...save,kind:'task',worker:'warehouse',stage:'Cần làm'})
 await req(users.warehouse,'work17',{...save,worker:'warehouse'},400)
 await req(users.warehouse,'v7/manage',{action:'stock',id:1,delta:1,reason:'Kiểm kê'})
 await req(users.sales,'v7/manage',{action:'stock'},403)
 const closed=await req(a,'work17',{...save,title:'QA completed',kind:'task',worker:'warehouse',stage:'Hoàn tất'})
 assert.equal((await req(users.warehouse,'work17',{filter:'done'})).rows[0].id,closed.id)
 assert.equal((await req(users.warehouse,'work17',{filter:'open'})).rows.some(x=>x.id===closed.id),false)
 assert.equal((await req(users.care,'work17',{filter:'done'})).rows.length,0)
 console.log('PASS completed tasks filter, active queue and department isolation')
 console.log('PASS V17',n,'HTTP responses, six departments, isolation, assignment, version conflicts, overdue, audit, stock')
}finally{child.kill();await once(child,'exit');fs.rmSync(tmp,{recursive:true,force:true})}
