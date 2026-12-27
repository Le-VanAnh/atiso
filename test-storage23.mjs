import {createServer} from 'node:http'
import {once} from 'node:events'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,cpSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import snap from './tools/snapshot19.cjs'
const tmp=mkdtempSync(tmpdir()+'/s3-test-'),root=import.meta.dirname
const requests=[]
const mock=createServer(async(req,res)=>{
 const body=[]
 for await(const part of req)body.push(part)
 let bytes=Buffer.concat(body)
 if(req.headers['content-encoding']?.includes('aws-chunked')){
 const parts=[]
 while(bytes.length){
 const pos=bytes.indexOf('\r\n')
 assert(pos>0)
 const n=parseInt(bytes.subarray(0,pos).toString(),16)
 assert(Number.isFinite(n))
 if(!n)break
 parts.push(bytes.subarray(pos+2,pos+2+n))
 bytes=bytes.subarray(pos+4+n)
 }
 bytes=Buffer.concat(parts)
 }
 requests.push({path:req.url.split('?')[0],method:req.method,auth:req.headers.authorization?.startsWith('AWS4-HMAC-SHA256 '),bytes})
 res.writeHead(200,{ETag:'"fixture"'});res.end()
})
try{
 mock.listen(0,'127.0.0.1');await once(mock,'listening')
 cpSync(root+'/public',tmp+'/public',{recursive:true});process.chdir(tmp)
 execFileSync(process.execPath,[root+'/server.js','--init-only'],{env:{}})
 writeFileSync('data/up/fixture.webp','test-asset')
 delete process.env.DATABASE_URL
 Object.assign(process.env,{AWS_REGION:'us-east-1',AWS_ACCESS_KEY_ID:'fixture',AWS_SECRET_ACCESS_KEY:'fixture',S3_BUCKET:'qa-bucket',S3_ENDPOINT:'http://127.0.0.1:'+mock.address().port})
 await snap.snapshot('qa23')
 assert.equal(requests.at(-1).path,'/qa-bucket/backups/qa23/manifest.json')
 assert.equal(requests.length,3)
 for(const r of requests){
 assert.equal(r.method,'PUT');assert(r.auth)
 assert(r.bytes.equals(readFileSync(r.path.slice('/qa-bucket/backups/'.length))))
 }
 console.log('PASS S3 mock HTTP signed PUT, full SQLite snapshot, asset and manifest last')
}finally{mock.close();process.chdir(root);rmSync(tmp,{recursive:true,force:true})}
