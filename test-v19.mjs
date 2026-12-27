import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import assert from 'node:assert/strict'
import ads from './ads19.js'
process.chdir(import.meta.dirname)
const tmp=fs.mkdtempSync(os.tmpdir()+'/ha19-')
fs.cpSync('public',tmp+'/public',{recursive:true})
const base='http://127.0.0.1:39419/api/',child=spawn(process.execPath,[import.meta.dirname+'/server.js','--fixture-v24'],{cwd:tmp,env:{PORT:39419,REDIS_URL:process.env.QA19_REDIS||''},stdio:['ignore','pipe','inherit']})
async function post(path,body={},authorization='',status=200){
 const r=await fetch(base+path,{method:'POST',headers:{authorization},body:JSON.stringify(body)})
 const d=await r.json();assert.equal(r.status,status,path+' '+d.error);return d
}
try{
await once(child.stdout,'data')
const login=async()=>(await post('login',{username:'admin',password:'hoangan-local'})).token
const a=await login(),other=await login()
const call=(action,b={},s)=>post('ops19',{action,...b},a,s)
await post('ops19',{action:'report'},'',403)
await post('admin/user',{username:'testops',password:'password19',role:'staff',active:true},a)
const staff=await post('login',{username:'testops',password:'password19'})
await post('ops19',{action:'report'},staff.token,403)
const r=await call('report')
assert.equal(r.sessions.length,3)
assert(!JSON.stringify(r).includes(other))
await call('revoke',{id:r.sessions.find(x=>!x.current&&x.uid===1).id})
await post('admin',{},other,401)
await call('ghn',{},400)
await call('ads',{source:'google',day:'2026-01-01'},400)
await post('growth18',{action:'report'},a)
for(let i=0;i<3;i++){assert(Array.isArray(await (await fetch(base+'products')).json()));await new Promise(r=>setTimeout(r,100))}
if(process.env.QA19_REDIS)assert((await call('report')).stats.hits>0)
const e={META_GRAPH_VERSION:'v23.0',META_AD_ACCOUNT:'1',META_AD_TOKEN:'fixture',GOOGLE_ADS_VERSION:'v23',GOOGLE_CUSTOMER_ID:'1',GOOGLE_ACCESS_TOKEN:'fixture',GOOGLE_DEVELOPER_TOKEN:'fixture',TT_ADVERTISER_ID:'1',TT_AD_TOKEN:'fixture',TT_ACCOUNT_CURRENCY:'VND'}
for(const [k,v] of Object.entries({facebook:{data:[{campaign_name:'tet',spend:'500',account_currency:'VND'}]},google:[{results:[{campaign:{name:'tet'},customer:{currencyCode:'VND'},metrics:{costMicros:'500000000'}}]}],tiktok:{data:{list:[{metrics:{campaign_name:'tet',spend:'500'}}],page_info:{total_page:1}}}})){
 const rows=await ads(k,'2026-12-26',e,async()=>({ok:true,json:async()=>v}))
 assert.equal(rows[0].amount,500)
 await assert.rejects(ads(k,'2026-12-26',e,async()=>({ok:false,status:401})))
}
console.log('PASS V19',r.db,'owner, revoke, catalog, BI, 3 Ads mocks',process.env.QA19_REDIS?'Redis hits':'')
}finally{child.kill();await once(child,'exit');fs.rmSync(tmp,{recursive:true,force:true})}
