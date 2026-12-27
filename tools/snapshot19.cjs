const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite'),{execFileSync}=require('node:child_process')
const sha=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')
async function snapshot(dir){
 if(fs.existsSync(dir))throw Error('Dùng thư mục mới')
 if(!process.env.DATABASE_URL)execFileSync(process.execPath,[__dirname+'/backup.cjs',dir],{stdio:'inherit'})
 else{
 fs.mkdirSync(dir,{mode:0o700,recursive:true})
 const pg=require('pg');pg.types.setTypeParser(20,s=>{if(!Number.isSafeInteger(+s))throw Error('Integer range');return +s})
 const c=new pg.Client({connectionString:process.env.DATABASE_URL}),db=new DatabaseSync(dir+'/shop.db')
 await c.connect()
 try{
 await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY')
 const ddl=(await c.query('SELECT def FROM ddl19')).rows[0].def
 db.exec('BEGIN')
 for(const d of ddl)if(d.type==='table')db.exec(d.sql)
 const counts={}
 for(const {name,meta} of (await c.query('SELECT * FROM schema19')).rows){
 const insert=db.prepare('INSERT INTO '+name+' VALUES('+meta.map(()=>'?')+')')
 await c.query('DECLARE stream19 CURSOR FOR SELECT * FROM '+name)
 counts[name]=0
 while(true){
 const r=await c.query({text:'FETCH 250 FROM stream19',rowMode:'array'})
 for(const row of r.rows){insert.run(...row);counts[name]++}
 if(r.rows.length<250)break
 }
 await c.query('CLOSE stream19')
 }
 for(const d of ddl)if(d.type!=='table')db.exec(d.sql)
 db.exec('COMMIT');await c.query('COMMIT')
 if(db.prepare('pragma integrity_check').get().integrity_check!=='ok')throw Error('Snapshot integrity')
 if(fs.existsSync('data/up'))fs.cpSync('data/up',dir+'/up',{recursive:true})
 const files=fs.readdirSync(dir,{recursive:true}).filter(x=>fs.statSync(dir+'/'+x).isFile())
 fs.writeFileSync(dir+'/manifest.json',JSON.stringify({created:new Date(),counts,sha256:Object.fromEntries(files.map(x=>[x,sha(dir+'/'+x)]))}))
 }finally{db.close();await c.end()}
 }
 if(process.env.S3_BUCKET){
 const {S3Client,PutObjectCommand}=require('@aws-sdk/client-s3')
 const client=new S3Client({region:process.env.AWS_REGION||'us-east-1',endpoint:process.env.S3_ENDPOINT||undefined,forcePathStyle:!!process.env.S3_ENDPOINT})
 const files=Object.keys(JSON.parse(fs.readFileSync(dir+'/manifest.json')).sha256)
 for(const f of [...files,'manifest.json'])await client.send(new PutObjectCommand({Bucket:process.env.S3_BUCKET,Key:'backups/'+path.basename(dir)+'/'+f,Body:fs.createReadStream(dir+'/'+f),ContentLength:fs.statSync(dir+'/'+f).size}))
 }
 console.log('Snapshot verified',dir)
}
function restore(src,dest){
 if(!dest||fs.existsSync(dest))throw Error('Thư mục đích phải mới')
 const m=JSON.parse(fs.readFileSync(src+'/manifest.json'))
 if(!m.sha256['shop.db'])throw Error('Missing DB')
 for(const [f,d] of Object.entries(m.sha256)){
 if(!/^(shop\.db|up[\\/][\w.-]+)$/.test(f)||fs.lstatSync(src+'/'+f).isSymbolicLink()||sha(src+'/'+f)!==d)throw Error('Integrity '+f)
 }
 const db=new DatabaseSync(src+'/shop.db',{readOnly:true})
 if(db.prepare('pragma integrity_check').get().integrity_check!=='ok')throw Error('Invalid DB')
 db.close()
 fs.mkdirSync(dest+'/up',{recursive:true,mode:0o700})
 for(const f of Object.keys(m.sha256))fs.copyFileSync(src+'/'+f,dest+'/'+f.replaceAll('\\','/'),fs.constants.COPYFILE_EXCL)
 console.log('Restore verified')
}
if(require.main===module){
 const [cmd,a,b]=process.argv.slice(2)
 if(cmd==='restore')restore(a,b)
 else if(cmd==='save')snapshot(a).catch(e=>{console.error(e.message);process.exitCode=1})
 else throw Error('save NEW_DIR | restore ARCHIVE NEW_DIR')
}
module.exports={snapshot,restore}
