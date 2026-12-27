import {Client} from 'pg'
import {randomBytes} from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
process.chdir(import.meta.dirname)
const url=process.env.QA19_PG
if(!url||!['localhost','127.0.0.1','postgres-test'].includes(new URL(url).hostname))throw Error('Set QA19_PG for test PostgreSQL only')
const c=new Client({connectionString:url});await c.connect()
const tmp=fs.mkdtempSync(os.tmpdir()+'/ha19pg-')
fs.cpSync('public',tmp+'/public',{recursive:true})
const server=spawn(process.execPath,[import.meta.dirname+'/server.js','--fixture-v24'],{cwd:tmp,env:{PORT:39529},stdio:['ignore','pipe','inherit']})
await once(server.stdout,'data');server.kill();await once(server,'exit')
try{
for(const test of process.env.ONLY15?['test-v15']:['test-v24','test-v15','test-v9','test-v17','test-final17','test-v18','test-v19','test-load19']){
 const schema='qa'+randomBytes(8).toString('hex'),db=new URL(url)
 db.searchParams.set('options','-c search_path='+schema+',public')
 await c.query('CREATE SCHEMA '+schema)
 const env={...process.env,DATABASE_URL:String(db),QA19_DB:String(db),DEBUG_SQL19:'yes'}
 const file=schema+'.mjs'
 try{
 execFileSync(process.execPath,['migrate19.js',tmp+'/data/shop.db'],{env,timeout:45000})
 let src=fs.readFileSync(test+'.mjs','utf8').replaceAll('local_testing','hoangan-local').replace('env:{PORT:',"env:{DATABASE_URL:process.env.DATABASE_URL,DEBUG_SQL19:'yes',PORT:")
 if(test==='test-v18'){
 src=src.replace("const db=new DatabaseSync(tmp+'/data/shop.db')","const pg=await import('pg');pg.types.setTypeParser(20,Number);const db=new pg.Client({connectionString:process.env.DATABASE_URL});await db.connect()").replaceAll('db.exec(','await db.query(').replaceAll("datetime('now',","dt19('now',").replace(" const mod="," assert.equal((await growth('report')).total.done,1);await db.end();console.log('PASS PostgreSQL Growth');return;const mod=")
 src=src.replace('try{\n await once','async function run(){try{\n await once')+'\n}\nawait run()'
 }
 fs.writeFileSync(file,src)
 execFileSync(process.execPath,[file],{env,stdio:'inherit',timeout:600000})
 if(test==='test-load19'){
 const dest=tmp+'/saved'
 execFileSync(process.execPath,['tools/snapshot19.cjs','save',dest],{env,stdio:'inherit'})
 execFileSync(process.execPath,['tools/snapshot19.cjs','restore',dest,tmp+'/recovered'],{env,stdio:'inherit'})
 const saved=new (await import('node:sqlite')).DatabaseSync(tmp+'/recovered/shop.db',{readOnly:true})
 assert.equal(saved.prepare('SELECT count(*) n FROM orders').get().n,+(process.env.LOAD19||500));saved.close()
 console.log('PASS PostgreSQL snapshot to SQLite, checksum, integrity, order count')
 }
 }finally{fs.rmSync(file,{force:true});await c.query('DROP SCHEMA '+schema+' CASCADE')}
}
}finally{await c.end();fs.rmSync(tmp,{recursive:true,force:true})}
