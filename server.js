const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const {DatabaseSync}=require('node:sqlite');
fs.mkdirSync('data',{recursive:true});
const prod=process.env.NODE_ENV==='production'
if(prod&&(!/^https:\/\//.test(process.env.SITE_URL||'')||process.env.PAY_MODE==='sandbox'))throw Error('Cần SITE_URL HTTPS và tắt thanh toán thử')
const db=new DatabaseSync('data/shop.db');
db.exec(`CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,name TEXT,spec TEXT,description TEXT,image TEXT,price INTEGER DEFAULT 0,stock INTEGER DEFAULT 0,visible INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY,code TEXT UNIQUE,name TEXT,phone TEXT,address TEXT,payment TEXT,items TEXT,total INTEGER,status TEXT DEFAULT 'Mới',created TEXT DEFAULT CURRENT_TIMESTAMP)`);
if(!db.prepare('SELECT 1 FROM products').get()){const a=db.prepare('INSERT INTO products(name,spec,description,image)VALUES(?,?,?,?)');
a.run('Cao Atiso','Hũ 150 g','Cao atiso đóng hũ thủy tinh. Cách dùng và thành phần xem trên nhãn.','/img/hu.png');
a.run('Cao ống Atiso không đường','Hộp 100 ml (10 ống x 10 ml)','Cao atiso chia sẵn từng ống, tiện mang theo.','/img/ong.webp')}
for(const c of ['gallery','info'])if(!db.prepare('PRAGMA table_info(products)').all().some(x=>x.name===c))db.exec(`ALTER TABLE products ADD ${c} TEXT DEFAULT ''`);
db.exec('CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY,v TEXT)');fs.mkdirSync('data/up',{recursive:true});
const addCol=(t,c,d)=>{if(!db.prepare(`PRAGMA table_info(${t})`).all().some(x=>x.name===c))db.exec(`ALTER TABLE ${t} ADD ${c} ${d}`)};
addCol('products','category',"TEXT DEFAULT ''");addCol('orders','discount','INTEGER DEFAULT 0');addCol('orders','ship','INTEGER DEFAULT 0');addCol('orders','voucher',"TEXT DEFAULT ''");
db.exec('CREATE TABLE IF NOT EXISTS vouchers(code TEXT PRIMARY KEY,type TEXT,value INTEGER,min INTEGER,qty INTEGER,active INTEGER)');
addCol('products','deleted','INTEGER DEFAULT 0');
addCol('products','featured','INTEGER DEFAULT 0');
db.exec('CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,username TEXT UNIQUE,name TEXT,salt TEXT,hash TEXT,role TEXT,active INTEGER);CREATE TABLE IF NOT EXISTS logs(id INTEGER PRIMARY KEY,at TEXT DEFAULT CURRENT_TIMESTAMP,who TEXT,action TEXT)');
const hash=(p,s)=>crypto.scryptSync(String(p),s,32).toString('hex'),SES=new Map();
const setPass=(id,p)=>{if(String(p||'').length<8)throw Error('Mật khẩu cần ít nhất 8 ký tự');const s=crypto.randomBytes(16).toString('hex');db.prepare('UPDATE users SET salt=?,hash=? WHERE id=?').run(s,hash(p,s),id)};
const log=(m,a)=>db.prepare('INSERT INTO logs(who,action)VALUES(?,?)').run(m.username,a);
const auth=req=>{const s=SES.get(req.headers.authorization);return s&&s.exp>Date.now()?db.prepare('SELECT * FROM users WHERE id=? AND active=1').get(s.id):null};
const DV=JSON.parse(fs.readFileSync('public/dvhc.json'));
const KEYS=['notice','story','phone','email','address','facebook','shipping','returns','privacy','heroTitle','heroText','heroButton','heroImage','bank','account','holder','atisoStory','values','region','regionImage','faq','about','terms','payment'];
const attempts=new Map();const num=v=>(()=>{
 const t=String(v??'').trim()||'0';
 if(!/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(t))throw Error('Nhập số nguyên không âm, ví dụ 150000 hoặc 150.000');
 const n=Number(t.replaceAll('.',''));
 if(!Number.isSafeInteger(n))throw Error('Số quá lớn');
 return n
})();
const settings=()=>Object.fromEntries(db.prepare('SELECT k,v FROM settings').all().map(r=>[r.k,r.v]));
const MIME={'.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp4':'video/mp4','.webm':'video/webm'};
if(prod){
 const pwd=process.env.ADMIN_PASSWORD||''
 const weak=['hoangan-local','hay-doi-mat-khau']
 if(!db.prepare('SELECT 1 FROM users').get()&&(pwd.length<14||weak.includes(pwd)))throw Error('Đặt ADMIN_PASSWORD riêng từ 14 ký tự')
 for(const user of db.prepare("SELECT * FROM users WHERE active=1 AND role='owner'").all())if(weak.some(p=>hash(p,user.salt)===user.hash))throw Error('Đổi mật khẩu mặc định qua Admin trước')
}
if(!db.prepare('SELECT 1 FROM users').get()){const s=crypto.randomBytes(16).toString('hex');db.prepare('INSERT INTO users(username,name,salt,hash,role,active)VALUES(?,?,?,?,?,1)').run('admin','Chủ cửa hàng',s,hash(process.env.ADMIN_PASSWORD||'hoangan-local',s),'owner')}
addCol('orders','requestId','TEXT');
addCol('orders','requestBody','TEXT');
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS order_request ON orders(requestId)');
const STATUS=['Mới','Đã xác nhận','Đang đóng gói','Chờ lấy hàng','Đang giao','Giao thất bại','Đang hoàn','Hoàn thành','Đã hủy'];
function tx(f){db.exec('BEGIN IMMEDIATE');try{const r=f();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}
function order(b,dry,agent='',buyer=null){const s=k=>String(b[k]||'').trim().slice(0,300);
 if(!dry&&(!s('name')||!s('address')||!/^0\d{9}$/.test(s('phone'))||!Object.hasOwn(DV,s('province'))||!DV[s('province')].includes(s('ward'))))throw Error('Vui lòng nhập đủ họ tên, số điện thoại 10 số, tỉnh thành, phường xã và địa chỉ chi tiết.');
 if(!Array.isArray(b.items)||!b.items.length||b.items.length>20)throw Error('Giỏ hàng trống.');
 return tx(()=>{
 const requestId=s('requestId'),signature=JSON.stringify([buyer,agent,s('name'),s('phone'),s('address'),s('province'),s('ward'),s('payment'),s('voucher'),b.items,b.expectedTotal]);
 if(!dry){
  if(!/^[a-zA-Z0-9-]{16,64}$/.test(requestId)||!['cod','bank',...ops.gateway.enabled()].includes(b.payment))throw Error('Vui lòng tải lại trang và kiểm tra phương thức thanh toán.');
  const prev=db.prepare('SELECT code,total,requestBody FROM orders WHERE requestId=?').get(requestId);
  if(prev){
   if(prev.requestBody!==signature)throw Error('Yêu cầu đã được xử lý. Vui lòng kiểm tra đơn cũ.');
   return {code:prev.code,total:prev.total}
  }
 }
 if(new Set(b.items.map(i=>Number(i.id))).size!==b.items.length)throw Error('Sản phẩm trùng trong giỏ hàng.');
 let code;do{code='HA'+crypto.randomBytes(4).toString('hex').toUpperCase()}while(db.prepare('SELECT 1 FROM orders WHERE code=?').get(code));if(!dry)db.prepare('UPDATE context SET reason=?').run('Đặt hàng '+code);let total=0,cost=0;const items=b.items.map(i=>{const p=db.prepare('SELECT * FROM products WHERE id=? AND visible=1 AND deleted=0').get(Number(i.id)),q=Number(i.qty);
  if(!p||!p.price||!Number.isInteger(q)||q<1)throw Error('Sản phẩm chưa thể đặt mua.');
  if(p.stock<q)throw Error(p.name+' không đủ hàng.');cost+=ops.pick(p,q,code,dry);p.price=ops.sale(p);const u=dry?{changes:1}:db.prepare('UPDATE products SET stock=stock-? WHERE id=? AND stock>=?').run(q,p.id,q);
  if(!u.changes)throw Error(p.name+' không đủ hàng.');total+=p.price*q;return{id:p.id,sku:p.sku,name:p.name+(p.variant?" · "+p.variant:""),qty:q,price:p.price}});
 const code0=s('voucher').toUpperCase();let discount=0,note='';
 if(code0){const v=db.prepare('SELECT * FROM vouchers WHERE code=? AND active=1 AND qty>0').get(code0);
  if(!v||total<v.min)note=v?'Đơn chưa đạt mức tối thiểu của mã.':'Mã giảm giá không dùng được.';else discount=Math.min(total,v.type==='percent'?Math.floor(total*v.value/100):v.value)}
 const rule=ops.conditions(code0,items,buyer);if(rule.invalid)note="Mã không áp dụng cho đơn này",discount=0;const ship=(!note&&rule.free)||total>1000000?0:35000,sub=total;total=sub-discount+ship;
 if(!Number.isSafeInteger(total)||!Number.isSafeInteger(sub))throw Error("Giá trị đơn quá lớn");if(dry)return{sub,discount,ship,total,note};if(note)throw Error(note);
 if(total!==b.expectedTotal)throw Error('Giá đã thay đổi. Vui lòng kiểm tra tổng mới trước khi đặt lại.');
 if(code0)db.prepare('UPDATE vouchers SET qty=qty-1 WHERE code=?').run(code0);
 db.exec("UPDATE context SET reason='Sửa sản phẩm'");
 db.prepare('INSERT INTO orders(code,name,phone,address,payment,items,total,discount,ship,voucher,requestId,requestBody)VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').run(code,s('name'),s('phone'),[s('address'),s('ward'),s('province')].join(', '),b.payment!=='cod'?'Chuyển khoản':'COD',JSON.stringify(items),total,discount,ship,code0,requestId,signature);
 ops.created(code,buyer,cost,b.payment,agent?null:b.clickIds);members.attribute(code,b,buyer,agent);if(agent)db.prepare('UPDATE orders SET agent=? WHERE code=?').run(agent,code);return{code,total}})}
function status(id,st,actor='Hệ thống'){if(!STATUS.includes(st))throw Error('Trạng thái sai');return tx(()=>{const o=db.prepare('SELECT * FROM orders WHERE id=?').get(id);
 if(!o||['Hoàn thành','Đã hủy'].includes(o.status)||(STATUS.indexOf(st)<=STATUS.indexOf(o.status)&&!(o.status==='Giao thất bại'&&st==='Đang giao')))throw Error('Không thể đổi đơn này');
 if(st!=='Đã hủy'&&o.payment!=='COD'&&!o.paid)throw Error('Hãy xác nhận đã thu tiền trước')
 if(o.status==='Đang hoàn'&&st!=='Đã hủy')throw Error('Chỉ hủy khi hàng đã về kho')
 if(st==='Đã hủy'&&o.tracking&&o.status!=='Đang hoàn')throw Error('Chuyển sang Đang hoàn và kiểm tra hàng trước khi hủy')
 if(extra.busy.has(id)||o.booking)throw Error('Cần kiểm tra vận đơn GHN trước');
 if(st==='Đã hủy')db.prepare('UPDATE context SET reason=?').run('Hủy đơn '+o.code);
 if(st==='Đã hủy')ops.restore(o);
 db.exec("UPDATE context SET reason='Sửa sản phẩm'");
 if(st==='Đã hủy'&&o.voucher)db.prepare('UPDATE vouchers SET qty=qty+1 WHERE code=?').run(o.voucher);
 db.prepare('UPDATE orders SET status=? WHERE id=?').run(st,id);ops.event(o.code,actor,st);ops.mail.notify(o.code,st);return{ok:1}})}
const team=require('./team')(db,addCol,log);
const members=require('./members')({db,addCol,tx,log,SES,auth});
const extra=require('./features')({db,tx,addCol,log,settings,catalog:()=>ops.catalog()});
const ops=require('./operations')({db,addCol,tx,auth,log,member:members.member,status,settings,SES,revoke:members.invalidate});
ops.expire()
http.createServer(async(req,res)=>{res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');res.setHeader('X-Frame-Options','SAMEORIGIN');const u=req.url.split('?')[0],send=(c,d)=>{res.writeHead(c,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(d))};
try{
 if(u.startsWith('/api/docs'))return await team.docs(req,res,u,auth(req),send)
 if(u.startsWith('/api/')&&auth(req)?.role==='partner'&&!['/api/logout','/api/partner/order','/api/quote','/api/admin/password'].includes(u))return send(403,{error:'Tài khoản chỉ dành cho đặt hàng và hồ sơ'})
 if(u==='/api/upload'&&req.method==='POST'){const who=auth(req);if(!who)return send(401,{error:'Cần đăng nhập'});
 const ext=path.extname(new URL(req.url,'http://x').searchParams.get('name')||'').toLowerCase().replace('.jpeg','.jpg');
 if(!['.png','.jpg','.webp','.mp4','.webm'].includes(ext))return send(400,{error:'Chỉ nhận png, jpg, webp, mp4, webm'});
 const parts=[];let n=0;for await(const c of req){n+=c.length;if(n>5e7)return send(413,{error:'Tệp quá 50 MB'});parts.push(c)}
 const name=crypto.randomBytes(8).toString('hex')+ext;fs.writeFileSync('data/up/'+name,Buffer.concat(parts));log(who,'Tải tệp '+name);return send(201,{url:'/up/'+name})}
 if(u.startsWith('/api/')){req.setEncoding('utf8');let raw='';for await(const c of req){raw+=c;if(raw.length>100000)return send(413,{error:'Quá lớn'})}const b=raw?JSON.parse(raw):{};
 if(u.startsWith('/api/v15/'))return await ops.handle(req,res,u,b,send)
 if(u.startsWith('/api/m/'))return await members.handle(req,u,b,send)
 if(u==='/api/partner/order'&&req.method==='POST'){
 const a=auth(req);if(a?.role!=='partner')return send(403,{error:'Đăng nhập lại bằng tài khoản cộng tác viên'})
 return send(201,order(b,false,a.username))
 }
 if(u.startsWith('/api/v7/'))return await extra.handle({req,u,b,raw,me:auth(req),send});
 if(u==='/api/products')return send(200,ops.catalog());
 if(u==='/api/settings')return send(200,settings());
 if(u==='/api/quote'&&req.method==='POST')return send(200,order(b,true,'',members.member(req)?.id));
 if(u==='/api/orders'&&req.method==='POST'){const m=members.member(req);if(req.headers['x-member']&&!m)return send(401,{error:'Phiên đã hết hạn. Vui lòng đăng nhập lại.'});return send(201,order(b,false,'',m?.id))}
 if(u==='/api/login'&&req.method==='POST'){const key=String(b.username||'').slice(0,32),policy=attempts.get(key)||{fails:0,until:0};if(Date.now()<policy.until)return send(429,{error:'Sai quá nhiều lần, thử lại sau 1 phút'});const x=db.prepare('SELECT * FROM users WHERE username=? AND active=1').get(String(b.username||''));if(x&&!x.member&&hash(b.password,x.salt)===x.hash){attempts.delete(key);for(const [k,v] of SES)if(v.exp<=Date.now())SES.delete(k);const t=crypto.randomBytes(24).toString('hex');SES.set(t,{id:x.id,exp:Date.now()+288e5});log(x,'Đăng nhập');return send(200,{token:t,role:x.role})}if(attempts.size>5000)attempts.delete(attempts.keys().next().value);if(++policy.fails>=5){policy.fails=0;policy.until=Date.now()+6e4}attempts.set(key,policy);return send(401,{error:'Sai tên đăng nhập hoặc mật khẩu'})}
 const me=auth(req);if(!me)return send(401,{error:'Cần đăng nhập'});const boss=me.role==='owner',post=req.method==='POST';
 if(u==='/api/logout'&&post){SES.delete(req.headers.authorization);return send(200,{ok:true})}
 if(!boss&&(u==='/api/admin/settings'||u==='/api/admin/user'))return send(403,{error:'Chỉ chủ cửa hàng được làm việc này'});
 if(u==='/api/admin/password'&&post){if(me.member)return send(403,{error:'Dùng tài khoản khách để đăng nhập'});if(hash(b.old,me.salt)!==me.hash)throw Error('Mật khẩu cũ không đúng');setPass(me.id,b.password);for(const [k,v] of SES)if(v.id===me.id&&k!==req.headers.authorization)SES.delete(k);log(me,'Đổi mật khẩu của mình');return send(200,{ok:1})}
 if(u==='/api/admin/user'&&post){const name=String(b.name||'').trim(),role=['owner','partner'].includes(b.role)?b.role:'staff';let id=Number(b.id);
  if(id&&db.prepare('SELECT member FROM users WHERE id=?').get(id)?.member&&(role!=='partner'||b.password))throw Error('CTV từ hồ sơ khách chỉ được khóa hoặc mở quyền');if(id===me.id)throw Error('Không tự sửa quyền của chính mình');
  tx(()=>{if(!id){const n=String(b.username||'').trim();if(!/^[a-z0-9._-]{3,30}$/.test(n))throw Error('Tên đăng nhập: 3 đến 30 chữ thường hoặc số');if(db.prepare('SELECT 1 FROM users WHERE username=?').get(n))throw Error('Tên đăng nhập đã tồn tại');id=db.prepare('INSERT INTO users(username)VALUES(?)').run(n).lastInsertRowid;setPass(id,b.password)}else if(b.password)setPass(id,b.password);
  db.prepare('UPDATE users SET name=?,role=?,active=? WHERE id=?').run(name,role,b.active?1:0,id);for(const [k,v] of SES)if(v.id===id)SES.delete(k);log(me,`Lưu tài khoản #${id} (${name}), quyền ${role}, ${b.active?'đang mở':'đã khóa'}${b.password?', đặt mật khẩu':''}`)});return send(200,{ok:1})}
 if(u==='/api/admin/restore'&&post){db.prepare('UPDATE products SET deleted=0 WHERE id=?').run(Number(b.id));log(me,'Khôi phục sản phẩm #'+Number(b.id));return send(200,{ok:1})}
 if(u==='/api/admin/orders')return send(200,team.page(b))
 if(u==='/api/admin/report')return send(200,db.prepare("SELECT created,status,total,items,address FROM orders WHERE created>=datetime('now','-181 days')").all())
 if(u==='/api/admin'){const slice=team.page(b);return send(200,{slice:{...slice,rows:undefined},products:db.prepare('SELECT * FROM products WHERE deleted=0').all(),orders:slice.rows,statuses:STATUS,vouchers:db.prepare('SELECT * FROM vouchers').all(),deleted:db.prepare('SELECT * FROM products WHERE deleted=1').all(),me:{id:me.id,name:me.name,role:me.role},users:boss?db.prepare('SELECT id,username,name,role,active,member FROM users').all():[],logs:boss?db.prepare('SELECT * FROM logs ORDER BY id DESC LIMIT 300').all():[]})};
 if(u==='/api/admin/settings'&&req.method==='POST'){for(const k of KEYS)db.prepare('INSERT OR REPLACE INTO settings VALUES(?,?)').run(k,String(b[k]||'').slice(0,5000));log(me,'Sửa nội dung và liên hệ');return send(200,{ok:1})}
 if(u==='/api/admin/product'&&req.method==='POST'){const v=[String(b.name||'').trim(),String(b.spec||''),String(b.description||''),String(b.image||''),num(b.price),num(b.stock),b.visible?1:0,String(b.gallery||''),String(b.info||''),String(b.category||'').trim()];
  if(!v[0])throw Error('Thiếu tên');
  const old=b.id&&db.prepare('SELECT price,stock FROM products WHERE id=? AND deleted=0').get(Number(b.id));let pid=Number(b.id);
  if(b.id&&(!old||Number(b.originalStock)!==old.stock||Number(b.originalPrice)!==old.price))throw Error('Giá hoặc tồn kho đã thay đổi. Tải lại dữ liệu trước khi sửa.');
  if(b.id)db.prepare('UPDATE products SET name=?,spec=?,description=?,image=?,price=?,stock=?,visible=?,gallery=?,info=?,category=? WHERE id=?').run(...v,Number(b.id));
  else pid=db.prepare('INSERT INTO products(name,spec,description,image,price,stock,visible,gallery,info,category)VALUES(?,?,?,?,?,?,?,?,?,?)').run(...v).lastInsertRowid;
  db.prepare('UPDATE products SET sale=CASE WHEN sale>=price THEN 0 ELSE sale END,featured=? WHERE id=?').run(b.featured?1:0,pid);log(me,old?`Sửa sản phẩm ${v[0]}: giá ${old.price} → ${v[4]}, tồn ${old.stock} → ${v[5]}`:'Thêm sản phẩm '+v[0]);return send(200,{ok:1})}
 if(u==='/api/admin/voucher'&&req.method==='POST'){const code=String(b.code||'').trim().toUpperCase(),n=k=>num(b[k]);
  if(!/^[A-Z0-9]{3,20}$/.test(code)||!n('value')||(b.type==='percent'&&n('value')>100))throw Error('Mã gồm 3 đến 20 chữ hoặc số; mức giảm phải hợp lệ.');
  const saved=db.prepare('SELECT qty FROM vouchers WHERE code=?').get(code);if((saved?.qty??-1)!==Number(b.originalQty??-1))throw Error('Mã đã tồn tại hoặc số lượt đã thay đổi. Tải lại và sửa mã hiện có.');
  db.prepare('INSERT OR REPLACE INTO vouchers VALUES(?,?,?,?,?,?)').run(code,b.type==='percent'?'percent':'fixed',n('value'),n('min'),n('qty'),b.active?1:0);log(me,'Lưu mã giảm giá '+code);return send(200,{ok:1})}
 if(u==='/api/admin/delete'&&req.method==='POST'){db.prepare('UPDATE products SET deleted=1,visible=0 WHERE id=?').run(Number(b.id));log(me,'Xóa sản phẩm #'+Number(b.id));return send(200,{ok:1})}
 if(u==='/api/admin/status'&&req.method==='POST'){if(b.before&&db.prepare('SELECT status FROM orders WHERE id=?').get(Number(b.id))?.status!==b.before)return send(409,{error:'Đơn đã thay đổi. Làm mới rồi thử lại.'});const o=db.prepare('SELECT code,status,worker FROM orders WHERE id=?').get(Number(b.id));if(!boss&&o?.worker&&o.worker!==me.username)throw Error('Đã có người nhận');const r=status(Number(b.id),b.status,me.username);log(me,`Đơn ${o.code}: ${o.status} → ${b.status}`);return send(200,r)}
 return send(404,{error:'Không có'})}
 if(u==='/healthz')return send(200,{version:15,ok:!!db.prepare('SELECT 1').get()})
 if(u==='/products.xml')return require('./feed')(res,ops.catalog())
 if(require('./seo')(db,u,res,ops.catalog))return;
 const up=u.startsWith('/up/'),root=path.resolve(up?'data/up':'public'),p=path.resolve(root,up?u.slice(4):u==='/tai-khoan'?'account.html':u==='/ctv'?'ctv.html':u==='/'?'index.html':['/admin','/admin/'].includes(u)?'admin.html':u.slice(1));
 if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile())return send(404,{error:'Không tìm thấy'});
 const size=fs.statSync(p).size,h={'Content-Type':MIME[path.extname(p)]||'application/octet-stream','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff'},m=/bytes=(\d+)-(\d*)/.exec(req.headers.range||'');
 if(m&&(+m[1]>=size||(m[2]&&+m[2]<+m[1]))){res.writeHead(416,{'Content-Range':'bytes */'+size});return res.end()}
 let o={};if(m&&+m[1]<size){o={start:+m[1],end:m[2]?Math.min(+m[2],size-1):size-1};h['Content-Range']=`bytes ${o.start}-${o.end}/${size}`;h['Content-Length']=o.end-o.start+1}
 res.writeHead(o.end!==undefined?206:200,h);fs.createReadStream(p,o).pipe(res)
}catch(e){send(400,{error:e.message})}}).listen(Number(process.env.PORT||3000),process.env.HOST||"127.0.0.1",()=>console.log('http://localhost:'+(process.env.PORT||3000)));
