const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto')
const originals=[
 ['5','Điều kiện ATTP · CBR16/2024/NNPTNT-LĐ','2027-02-28'],
 ['4','GS1 · tiền tố 8938556480','2027-04-04'],
 ['disclosure','Tự công bố cao hũ · 01/HADL/2024'],
 ['standard','Tiêu chuẩn nhà sản xuất · 01:2024/HADL'],
 ['sample','TSL · mẫu cao 10/03/2024 · trang kết quả'],
 ['facility','Thuyết minh cơ sở và sơ đồ · nội bộ'],
 ['registration','Đăng ký doanh nghiệp · dữ liệu cá nhân'],
 ['water','Hồ sơ mẫu nước'],
 ['decision','Quyết định · bản quét'],
 ['brand','Bộ nhận diện · PDF gốc']
]
const today=()=>new Date(Date.now()+25200000).toISOString().slice(0,10)
function days(date){return date?Math.round((Date.parse(date)-Date.parse(today()))/86400000):null}
const init=(db,tx)=>{
 db.prepare('CREATE TABLE IF NOT EXISTS brand25(k TEXT PRIMARY KEY,v TEXT NOT NULL)').run()
 if(!db.prepare("SELECT 1 FROM brand25 WHERE k='vault'").get())tx(()=>{
 for(const [key,title,expiry=''] of originals){
 if(fs.existsSync(path.join(__dirname,'private25',key+'.pdf')))db.prepare('INSERT OR IGNORE INTO brand25(k,v)VALUES(?,?)').run('doc:'+key,JSON.stringify({key,title,expiry,group:key,version:1,scope:'owner',locked:!['4','5'].includes(key)}))
 }
 db.prepare("INSERT OR IGNORE INTO brand25 VALUES('vault','1')").run()
 })
}
function vault(db,tx,log){
 init(db,tx)
 const read=()=>db.prepare("SELECT v FROM brand25 WHERE k LIKE 'doc:%'").all().map(x=>JSON.parse(x.v))
 const save=x=>db.prepare('INSERT OR REPLACE INTO brand25(k,v)VALUES(?,?)').run('doc:'+x.key,JSON.stringify(x))
 return async(req,res,u,me,send)=>{
 if(!me||!['owner','staff','partner'].includes(me.role))return send(403,{error:'Cần đăng nhập'})
 const owner=me.role==='owner',allowed=d=>owner||(!d.locked&&d.scope===me.role&&days(d.expiry)>=0)
 const url=new URL(req.url,'http://local'),param=k=>(url.searchParams.get(k)||'').trim()
 const list=read(),d=list.find(x=>x.key===param('key'))
 if(req.method==='GET'){
 if(!param('key'))return send(200,list.filter(allowed).map(x=>({...x,days:days(x.expiry)})))
 if(!d||!allowed(d))return send(403,{error:'Tài liệu chưa phát hành hoặc đã hết hạn'})
 const data=d.file?db.prepare('SELECT content FROM documents WHERE id=? AND active=0').get(d.file)?.content:originals.some(x=>x[0]===d.key)&&fs.readFileSync(path.join(__dirname,'private25',d.key+'.pdf'))
 if(!data)return send(404,{error:'Thiếu tệp'})
 log(me,'Tải PDF '+d.title+' v'+d.version)
 res.writeHead(200,{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="HA-'+d.key+'.pdf"'});return res.end(data)
 }
 if(!owner||req.method!=='POST')return send(403,{error:'Chỉ quản trị viên'})
 const expiry=param('expiry')
 if(expiry&&(!/^\d{4}-\d\d-\d\d$/.test(expiry)||!Number.isFinite(Date.parse(expiry))||new Date(expiry).toISOString().slice(0,10)!==expiry))throw Error('Ngày hết hạn không hợp lệ')
 if(param('action')==='release'){
 const scope=param('scope')
 if(!d||d.locked||!['staff','owner','partner'].includes(scope)||scope!=='owner'&&days(d.expiry)<0)throw Error('Không thể phát hành')
 tx(()=>{
 if(scope!=='owner')for(const x of list)if(x.group===d.group&&x.key!==d.key&&x.scope===scope)save({...x,scope:'owner'})
 save({...d,scope});log(me,'Quyền PDF '+d.title+' v'+d.version+' → '+scope)
 })
 }else if(param('action')==='upload'){
 const title=param('title').slice(0,120),chunks=[];let size=0
 for await(const c of req){if((size+=c.length)>10485760)return send(413,{error:'Tối đa 10 MB'});chunks.push(c)}
 const buf=Buffer.concat(chunks)
 if(!title||buf.subarray(0,5).toString()!=='%PDF-'||!buf.includes('%%EOF')||param('key')&&!d)throw Error('Cần tiêu đề và PDF hợp lệ')
 if(!db.prepare("SELECT id FROM users WHERE id=? AND active=1 AND role='owner'").get(me.id))return send(403,{error:'Mất quyền'})
 tx(()=>{
 const key=randomUUID(),group=d?.group||key,version=1+Math.max(0,...read().filter(x=>x.group===group).map(x=>x.version))
 const file=db.prepare('INSERT INTO documents(title,content,active) VALUES(?,?,0)').run(title,buf).lastInsertRowid
 save({title,key,group,version,expiry,file,scope:'owner',locked:!!d?.locked});log(me,'Nhập PDF riêng '+title+' v'+version)
 })
 }else throw Error('Sai thao tác')
 send(200,{ok:1})
 }
}
module.exports=vault
