module.exports=({db,addCol,tx,log})=>{
 addCol('users','department',"TEXT DEFAULT 'ops'")
 db.exec(`CREATE TABLE IF NOT EXISTS work17(id INTEGER PRIMARY KEY,kind TEXT,title TEXT,phone TEXT,worker TEXT,stage TEXT,due TEXT,priority TEXT,version INTEGER DEFAULT 1,updated TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE INDEX IF NOT EXISTS work17_due ON work17(worker,stage,due);
 CREATE INDEX IF NOT EXISTS work17_phone ON work17(phone);
 CREATE TABLE IF NOT EXISTS activity17(id INTEGER PRIMARY KEY,job INTEGER,actor TEXT,stage TEXT,worker TEXT,note TEXT,at TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE INDEX IF NOT EXISTS activity17_job ON activity17(job,id);`)
 const groups={ops:'Vận hành đơn',sales:'Kinh doanh',care:'Chăm sóc khách',warehouse:'Kho',marketing:'Marketing',finance:'Kế toán'}
 const stages={lead:['Mới','Đang tư vấn','Hẹn lại','Đã chốt','Không mua'],ticket:['Tiếp nhận','Đang xử lý','Chờ khách','Đã đóng'],task:['Cần làm','Đang làm','Chờ duyệt','Hoàn tất']}
 const closed=['Đã chốt','Không mua','Đã đóng','Hoàn tất']
 const permitted={ops:['orders','cases','inbox'],sales:[],care:['inbox','cases'],warehouse:['lots','stock'],marketing:[],finance:[]}
 const roles=u=>[u.department,...(u.extra17||'').split(',').filter(Boolean)]
 const allowed=(u,path,b)=>roles(u).some(department=>allowOne({...u,department},path,b))
 const allowOne=(u,path,b)=>{
 if(u.role==='owner')return true
 if(u.role!=='staff')return false
 const dep=u.department
 if(['/api/admin','/api/logout','/api/admin/password','/api/work17','/api/suite17','/api/products','/api/settings'].includes(path))return !b.csv
 if(dep==='ops'&&['/api/admin/orders','/api/admin/status'].includes(path))return !b.csv
 if(path==='/api/v7/manage')return ({ops:['reply','track','sync'],care:['reply'],warehouse:['stock']}[dep]||[]).includes(b.action)
 if(path==='/api/v7/data')return ['ops','care','warehouse'].includes(dep)
 if(path==='/api/v7/messages')return ['ops','care'].includes(dep)
 if(path.startsWith('/api/v15/'))return ({ops:['assign','history','dispatch','batch','work','case','cases','memo'],care:['assign','case','cases'],warehouse:['lot','lotOut','lots']}[dep]||[]).includes(path.slice(9))
 return false
 }
 const all=(sql,...p)=>db.prepare(sql).all(...p),get=(sql,...p)=>db.prepare(sql).get(...p)
 function work(u,b){
 const boss=u.role==='owner',dep=u.department
 const scope=boss?'1':roles(u).some(d=>['sales','care'].includes(d))?'worker=?':"worker=? AND kind='task'",args=boss?[]:[u.username]
 const kinds=boss?Object.keys(stages):['task',...(roles(u).some(d=>['sales','care'].includes(d))?['lead','ticket']:[])]
 const people=boss?all("SELECT username,name,department,role,extra17 FROM users WHERE active=1 AND role IN ('owner','staff')"):[{username:u.username,name:u.name,extra17:u.extra17,department:dep,role:u.role}]
 const now=new Date(Date.now()+7*3600000).toISOString().slice(0,16)
 const clean=(v,n=140)=>String(v??'').trim().slice(0,n)
 const check=(v,m)=>{if(!v)throw Error(m)}
 const one=id=>get('SELECT * FROM work17 WHERE id=? AND '+scope,Number(id),...args)
 if(b.action==='detail'){
 const job=one(b.id);check(job,'Không tìm thấy hồ sơ được giao')
 const orders=boss&&job.phone?all("SELECT code,status,total,refunded,created,source FROM orders WHERE phone=? ORDER BY id DESC LIMIT 30",job.phone):[]
 const profile=boss&&job.phone?get("SELECT count(*) n,coalesce(sum(CASE WHEN status='Hoàn thành' THEN total-coalesce(refunded,0) ELSE 0 END),0) net,max(created) last FROM orders WHERE phone=?",job.phone):null
 return {job,orders,profile,history:all('SELECT * FROM activity17 WHERE job=? ORDER BY id DESC',job.id)}
 }
 if(b.action==='save')return tx(()=>{
 const old=b.id?one(b.id):null
 check(!b.id||old&&old.version===Number(b.version),'Hồ sơ đã thay đổi hoặc không còn được giao. Hãy tải lại.')
 const kind=old?.kind||clean(b.kind),title=clean(b.title),phone=kind==='task'?'':clean(b.phone),worker=clean(b.worker),stage=clean(b.stage),due=clean(b.due),note=clean(b.note,1500),priority=clean(b.priority)
 if(!boss&&old&&closed.includes(old.stage))throw Error('Chỉ quản trị có thể mở lại hồ sơ đã kết thúc')
 check(kinds.includes(kind)&&stages[kind].includes(stage)&&title&&['Thường','Cao'].includes(priority),'Kiểm tra loại, tiêu đề, ưu tiên và trạng thái')
 check(kind==='task'||/^0\d{9}$/.test(phone),'Cần số điện thoại 10 chữ số')
 check(boss||(!old||phone===old.phone),'Chỉ quản trị được đổi số')
 check(!due||/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(due)&&new Date(due+'Z').toISOString().slice(0,16)===due,'Sai hạn xử lý')
 check(stage!=='Hẹn lại'||due,'Chọn thời gian gọi lại')
 const person=people.find(p=>p.username===worker)
 check(person&&(kind==='task'||person.role==='owner'||roles(person).some(d=>['sales','care'].includes(d))),'Hãy giao hồ sơ khách cho Sales, CSKH hoặc quản trị')
 if(kind==='lead')check(!get("SELECT id FROM work17 WHERE kind='lead' AND phone=? AND stage NOT IN ('Đã chốt','Không mua') AND id<>?",phone,old?.id||0)||closed.includes(stage),'Số này đã có lead đang mở')
 let id=old?.id
 if(id)db.prepare('UPDATE work17 SET title=?,phone=?,worker=?,stage=?,due=?,priority=?,version=version+1,updated=CURRENT_TIMESTAMP WHERE id=?').run(title,phone,worker,stage,due,priority,id)
 else id=db.prepare('INSERT INTO work17(kind,title,phone,worker,stage,due,priority)VALUES(?,?,?,?,?,?,?)').run(kind,title,phone,worker,stage,due,priority).lastInsertRowid
 if(boss)db.prepare('UPDATE work17 SET approved17=1 WHERE id=?').run(id)
 if(!old&&['Đã chốt','Đã đóng','Hoàn tất'].includes(stage))db.prepare("INSERT INTO done17 VALUES(?,?,?,strftime('%Y-%m','now','+7 hours'),NULL)").run(id,worker,kind)
 db.prepare('INSERT INTO activity17(job,actor,stage,worker,note) VALUES(?,?,?,?,?)').run(id,u.username,stage,worker,note)
 log(u,'#'+id+' · '+kind+' · '+stage+' → '+worker)
 return {id}
 })
 const where=[scope],values=[...args]
 if(b.kind){where.push('kind=?');values.push(clean(b.kind))}
 if(b.worker){where.push('worker=?');values.push(clean(b.worker))}
 if(b.q){where.push("instr(lower(title||' '||phone),lower(?))>0");values.push(clean(b.q))}
 const done="stage IN ('Đã chốt','Không mua','Đã đóng','Hoàn tất')"
 if(b.filter==='late'){where.push("NOT ("+done+") AND due<>'' AND due<?");values.push(now)}
 if(b.filter==='done')where.push('('+done+')')
 if(b.filter==='open')where.push('NOT ('+done+')')
 const sql=' FROM work17 WHERE '+where.join(' AND ')
 const offset=Math.max(0,Math.floor(Number(b.page)||0))*40
 const rows=all("SELECT *"+sql+" ORDER BY "+done+",priority='Cao' DESC,due='',due,id DESC LIMIT 40 OFFSET ?",...values,offset)
 const stats=all("SELECT worker,count(*) n,sum("+done+") finished,sum(NOT ("+done+") AND due<>'' AND due<?) late"+sql+" GROUP BY worker",now,...values)
 let summary=[]
 if(boss||roles(u).some(d=>['finance','marketing'].includes(d)))summary=all("SELECT coalesce(nullif(source,''),'Trực tiếp') channel,count(*) n,sum(CASE WHEN status='Hoàn thành' THEN total-coalesce(refunded,0) ELSE 0 END) net,sum(CASE WHEN status='Hoàn thành' AND payment='COD' AND coalesce(paid,'')='' THEN total ELSE 0 END) cod FROM orders WHERE created>=datetime('now','-30 days') GROUP BY 1 ORDER BY n DESC LIMIT 50")
 return {rows,people,kinds,stages,closed,now,stats,summary}
 }
 return {roles,work,allowed,groups,permitted}
}
