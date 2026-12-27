module.exports=(db,addCol,log)=>{
 db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL')
 addCol("orders","agent","TEXT DEFAULT ''")
 db.exec(`CREATE INDEX IF NOT EXISTS byStatus ON orders(status,id DESC);
 CREATE INDEX IF NOT EXISTS byAgent ON orders(agent,id DESC);
 CREATE INDEX IF NOT EXISTS byCreated ON orders(created);
 CREATE INDEX IF NOT EXISTS byPhone16 ON orders(phone,id DESC);
 CREATE TABLE IF NOT EXISTS documents(id INTEGER PRIMARY KEY,title TEXT NOT NULL,content BLOB NOT NULL,active INTEGER DEFAULT 1,created TEXT DEFAULT CURRENT_TIMESTAMP);`)
 const all=(q,...p)=>db.prepare(q).all(...p)
 const get=(q,...p)=>db.prepare(q).get(...p)
 function page(b={}){return require('./reader22')(db,async read=>{
 const first=async(...args)=>(await read(...args))[0]
 const args=[],where=[]
 const filter=(s,x)=>{where.push(s);args.push(x)}
 if(b.st)filter('status=?',String(b.st))
 if(b.worker)filter('worker=?',String(b.worker))
 if(b.agent)filter('agent=?',String(b.agent))
 if(b.q){const q=String(b.q).trim();if(/^HA[0-9A-F]{8}$/i.test(q))filter("code=?",q.toUpperCase());else if(/^0\d{9}$/.test(q))filter("phone=?",q);else filter("instr(lower(code||' '||name||' '||phone||' '||agent),?)>0",q.toLowerCase())}
 if(b.from)filter("created>=datetime(?,'-7 hours')",b.from)
 if(b.to)filter("created<datetime(?,'+17 hours')",b.to)
 const suffix=where.length?' WHERE '+where.join(' AND '):''
 const {count,total}=await first("SELECT count(*) count,coalesce(sum(CASE WHEN status='Hoàn thành' THEN total ELSE 0 END),0) total FROM orders"+suffix,...args)
 const size=b.csv?500:20,idx=Math.max(0,Math.min(Math.ceil(count/size)-1,Math.trunc(Number(b.page))||0))
 const rows=await read('SELECT id,code,name,phone,address,payment,items,total,status,created,discount,ship,voucher,paid,tracking,carrier,delivery,booking,worker,freight,refunded,gateway,expires,agent,source,medium,campaign,creative,keyword,entry,(SELECT username FROM users JOIN referrals ON uid=users.id WHERE ref=orders.referral) affiliate FROM orders'+suffix+' ORDER BY id DESC LIMIT ? OFFSET ?',...args,size,idx*size)
 return {rows,idx,total,count,counts:Object.fromEntries((await read('SELECT status,count(*) n FROM orders GROUP BY status')).map(x=>[x.status,x.n])),today:(await first("SELECT count(*) n FROM orders WHERE created>=datetime(date('now','+7 hours'),'-7 hours')")).n}
 })}
 async function docs(req,res,u,me,send){
 if(!me||!['owner','partner'].includes(me.role))return send(403,{error:'Không có quyền'})
 const id=Number(u.split('/')[3])
 if(req.method==='GET'&&u==='/api/docs')return send(200,all('SELECT id,title,created FROM documents WHERE active=1 ORDER BY id DESC'))
 if(req.method==='GET'&&id){
 const doc=get('SELECT content FROM documents WHERE id=? AND active=1',id)
 if(!doc)return send(404,{error:'Tài liệu đã thu hồi'})
 log(me,'Tải tài liệu #'+id)
 res.writeHead(200,{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="hoangan-'+id+'.pdf"','X-Content-Type-Options':'nosniff'})
 return res.end(doc.content)
 }
 if(me.role!=='owner')return send(403,{error:'Cần quyền admin'})
 if(req.method==='DELETE'&&id){
 db.prepare('UPDATE documents SET active=0 WHERE id=?').run(id);log(me,'Thu hồi tài liệu #'+id)
 }else if(req.method==='POST'&&u==='/api/docs'){
 const title=new URL(req.url,'http://local').searchParams.get('title')?.trim().slice(0,120)
 const chunks=[];let size=0
 for await(const c of req){size+=c.length;if(size>10485760)return send(413,{error:'Tối đa 10 MB'});chunks.push(c)}
 const file=Buffer.concat(chunks)
 if(!title||file.subarray(0,5).toString()!=='%PDF-'||!file.includes('%%EOF'))return send(400,{error:'Cần tiêu đề và PDF hợp lệ'})
 const result=db.prepare('INSERT INTO documents(title,content) VALUES(?,?)').run(title,file)
 log(me,'Phát hành tài liệu #'+result.lastInsertRowid)
 }else return send(405,{error:'Sai thao tác'})
 return send(200,{ok:true})
 }
 return {page,docs}
}
