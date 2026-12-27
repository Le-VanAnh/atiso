let pool
async function read(db,fn){
 if(!process.env.DATABASE_URL)return fn((q,...args)=>db.prepare(q).all(...args))
 if(!pool){
 const pg=require('pg')
 const types=new pg.TypeOverrides()
 for(const id of [20,1700])types.setTypeParser(id,Number)
 pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:3,types,connectionTimeoutMillis:8000,statement_timeout:60000,idleTimeoutMillis:30000,options:undefined})
 pool.on('error',()=>console.error('PostgreSQL report connection lost'))
 }
 const client=await pool.connect()
 try{
 await client.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY")
 await client.query("SET LOCAL TIME ZONE 'UTC'")
 const result=await fn(async(q,...args)=>{
 let n=0
 const sql=q.replace(/\?/g,()=>'$'+(++n)).replaceAll("date('now','+7 hours')","left(dt19('now','+7 hours'),10)").replaceAll('datetime(','dt19(').replaceAll('instr(','strpos(').replaceAll('julianday(','jd19(')
 return (await client.query(sql,args)).rows
 })
 await client.query('COMMIT')
 return result
 }catch(e){await client.query('ROLLBACK').catch(()=>{});throw e}
 finally{client.release()}
}
module.exports=read
