const {Worker,isMainThread,parentPort,MessageChannel,receiveMessageOnPort}=require('node:worker_threads')
if(!isMainThread){
 const pg=require('pg')
 for(const id of [20,1700])pg.types.setTypeParser(id,Number)
 const client=new pg.Client({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:8000,statement_timeout:24000})
 const ready=client.connect().then(async()=>{await client.query("SET TIME ZONE 'UTC'");if(!(await client.query("SELECT pg_try_advisory_lock(190021) locked")).rows[0].locked)throw Error('Đã có tiến trình web khác');return null}).catch(e=>e)
 const plans=new Map()
 const {port,sig}=require('node:worker_threads').workerData
 parentPort.on('message',async({q,a})=>{
 try{
 const err=await ready;if(err)throw err
 if(a.length&&!plans.has(q)&&plans.size<600)plans.set(q,'ha'+plans.size)
 const r=plans.has(q)?await client.query({name:plans.get(q),text:q,values:a}):await client.query(q,a)
 port.postMessage({rows:r.rows,changes:r.rowCount})
 }catch(e){port.postMessage({error:e.message})}
 finally{Atomics.store(sig,0,1);Atomics.notify(sig,0)}
 })
}else module.exports=function(){
 const sig=new Int32Array(new SharedArrayBuffer(4)),{port1,port2}=new MessageChannel()
 const worker=new Worker(__filename,{workerData:{sig,port:port2},transferList:[port2]});worker.unref();port1.unref()
 function query(q,a=[]){
 Atomics.store(sig,0,0)
 worker.postMessage({q,a})
 if(Atomics.wait(sig,0,0,33000)==='timed-out')process.exit(70)
 const r=receiveMessageOnPort(port1).message
 if(r.error){if(process.env.DEBUG_SQL19)console.error(q,r.error);throw Error(r.error)}
 return r
 }
 const schema=Object.fromEntries(query('SELECT name,meta FROM schema19').rows.map(x=>[x.name,x.meta]))
 if(!schema.brand25){
 const sql='CREATE TABLE IF NOT EXISTS brand25(k TEXT PRIMARY KEY,v TEXT NOT NULL)'
 const meta=[{name:'k',pk:1},{name:'v',pk:0}]
 query('BEGIN')
 try{
 query(sql)
 query('INSERT INTO schema19(name,meta) VALUES($1,$2)',['brand25',JSON.stringify(meta)])
 query('UPDATE ddl19 SET def=def || $1::jsonb',[JSON.stringify([{type:'table',sql}])])
 query('COMMIT');schema.brand25=meta
 }catch(e){query('ROLLBACK');throw e}
 }
 for(const table of ['posts','reviews']){
 if(schema[table].some(c=>c.name==='blocks251'))continue
 query('BEGIN')
 try{
 const meta=query('SELECT meta FROM schema19 WHERE name=$1 FOR UPDATE',[table]).rows[0].meta
 if(!meta.some(c=>c.name==='blocks251')){
 const sql="ALTER TABLE "+table+" ADD COLUMN blocks251 TEXT DEFAULT '[]'"
 query(sql.replace('ADD COLUMN','ADD COLUMN IF NOT EXISTS'))
 meta.push({name:'blocks251',pk:0,type:'TEXT',cid:meta.length})
 query('UPDATE schema19 SET meta=$1 WHERE name=$2',[JSON.stringify(meta),table])
 query('UPDATE ddl19 SET def=def || $1::jsonb',[JSON.stringify([{type:'table',sql}])])
 }
 query('COMMIT');schema[table]=meta
 }catch(e){query('ROLLBACK');throw e}
 }
 const keys={requestid:'requestId',requestbody:'requestBody',dealfrom:'dealFrom',dealto:'dealTo'}
 function run(q,a){
 if(q.startsWith('PRAGMA table_info'))return {rows:schema[q.match(/\((\w+)/)[1]].map(c=>({name:c.name}))}
 let i=0
 const insert=q.match(/INSERT (?:OR (?:REPLACE|IGNORE) )?INTO (\w+)/i)
 if(insert){
 const cols=schema[insert[1]]||[]
 if(/INSERT OR REPLACE/i.test(q)){
 const pk=cols.filter(c=>c.pk).map(c=>c.name)
 q=q.replace(/ OR REPLACE/i,'')+' ON CONFLICT ('+pk+') DO UPDATE SET '+cols.filter(c=>!c.pk).map(c=>c.name+'=excluded.'+c.name)
 }
 if(/INSERT OR IGNORE/i.test(q))q=q.replace(/ OR IGNORE/i,'')+' ON CONFLICT DO NOTHING'
 if(cols[0]?.name==='id'&&cols[0].pk){
 if(/INTO \w+ VALUES\(\?/i.test(q)&&a[0]==null){q=q.replace('VALUES(?','VALUES(DEFAULT');a.shift()}
 q+=' RETURNING id'
 }}
 q=q.replace(/\b(AND|WHERE|OR) 1(?=\s*(?:$|\)|AND|OR|ORDER|GROUP|LIMIT))/gi,'$1 TRUE').replace(/\?/g,()=>'$'+(++i)).replace(/CURRENT_TIMESTAMP/gi,"utc19()").replace(/\binstr\(/gi,'strpos(')
 .replace(/json_each\(o.items\)/gi,'jsonb_array_elements(o.items::jsonb)').replace("sum(j.value->>'qty')","sum((j.value->>'qty')::bigint)")
 .replace(/sum\((o\.status='[^']*')\)/gi,'sum(($1)::int)').replace('sum(EXISTS(','sum((EXISTS(').replace('v.variant)) converted','v.variant))::int) converted')
 .replace(/max\(0,/gi,'greatest(0,').replace(/c\.rowid/g,'c.at').replace(/rowid/g,q.includes('receipt17')?'created':q.includes('reviews')?'code':'at')
 .replace(/\bdate\('now','\+7 hours'\)/g,"left(datetime('now','+7 hours'),10)").replace(/\bdatetime\(/g,'dt19(')
 .replace(/\bjulianday\(/g,'jd19(').replace(/\bstrftime\('%Y-%m',updated,'\+7 hours'\)/g,"left(dt19(updated,'+7 hours'),7)")
 const r=query(q,a)
 for(const row of r.rows)for(const k in keys)if(Object.hasOwn(row,k)){row[keys[k]]=row[k];delete row[k]}
 return {...r,lastInsertRowid:r.rows[0]?.id}
 }
 return {prepare:q=>({get:(...a)=>run(q,a).rows[0],all:(...a)=>run(q,a).rows,iterate:(...a)=>run(q,a).rows,run:(...a)=>run(q,a)}),exec(q){
 if(/CREATE TABLE|^\s*(CREATE|PRAGMA)/i.test(q))return
 if(q.startsWith('VACUUM'))throw Error('Dùng pg_dump để sao lưu PostgreSQL')
 query(q.replace('BEGIN IMMEDIATE','BEGIN'))}}
}
