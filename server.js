const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const {DatabaseSync}=require('node:sqlite');
fs.mkdirSync('data',{recursive:true});
const db=new DatabaseSync('data/shop.db');
db.exec(`CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY,name TEXT,spec TEXT,description TEXT,image TEXT,price INTEGER DEFAULT 0,stock INTEGER DEFAULT 0,visible INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY,code TEXT UNIQUE,name TEXT,phone TEXT,address TEXT,payment TEXT,items TEXT,total INTEGER,status TEXT DEFAULT 'Mới',created TEXT DEFAULT CURRENT_TIMESTAMP)`);
if(!db.prepare('SELECT 1 FROM products').get()){const a=db.prepare('INSERT INTO products(name,spec,description,image)VALUES(?,?,?,?)');
a.run('Cao Atiso','Hũ 150 g','Cao atiso đóng hũ thủy tinh. Cách dùng và thành phần xem trên nhãn.','/img/hu.png');
a.run('Cao ống Atiso không đường','Hộp 100 ml (10 ống x 10 ml)','Cao atiso chia sẵn từng ống, tiện mang theo.','/img/ong.webp')}
for(const c of ['gallery','info'])if(!db.prepare('PRAGMA table_info(products)').all().some(x=>x.name===c))db.exec(`ALTER TABLE products ADD ${c} TEXT DEFAULT ''`);
db.exec('CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY,v TEXT)');fs.mkdirSync('data/up',{recursive:true});
const KEYS=['notice','story','phone','email','address','facebook','shipping','returns','privacy'];
const settings=()=>Object.fromEntries(db.prepare('SELECT k,v FROM settings').all().map(r=>[r.k,r.v]));
const MIME={'.html':'text/html; charset=utf-8','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp4':'video/mp4','.webm':'video/webm'};
const PASS=process.env.ADMIN_PASSWORD||'hoangan-local',TOKEN=crypto.randomBytes(24).toString('hex');
const STATUS=['Mới','Đã xác nhận','Đang giao','Hoàn thành','Đã hủy'];
function tx(f){db.exec('BEGIN IMMEDIATE');try{const r=f();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}
function order(b){const s=k=>String(b[k]||'').trim().slice(0,300);
 if(!s('name')||!s('address')||!/^0\d{9}$/.test(s('phone')))throw Error('Vui lòng nhập họ tên, địa chỉ và số điện thoại 10 số.');
 if(!Array.isArray(b.items)||!b.items.length||b.items.length>20)throw Error('Giỏ hàng trống.');
 return tx(()=>{let total=0;const items=b.items.map(i=>{const p=db.prepare('SELECT * FROM products WHERE id=? AND visible=1').get(Number(i.id)),q=Number(i.qty);
  if(!p||!p.price||!Number.isInteger(q)||q<1)throw Error('Sản phẩm chưa thể đặt mua.');
  const u=db.prepare('UPDATE products SET stock=stock-? WHERE id=? AND stock>=?').run(q,p.id,q);
  if(!u.changes)throw Error(p.name+' không đủ hàng.');total+=p.price*q;return{id:p.id,name:p.name,qty:q,price:p.price}});
 const code='HA'+crypto.randomBytes(4).toString('hex').toUpperCase();
 db.prepare('INSERT INTO orders(code,name,phone,address,payment,items,total)VALUES(?,?,?,?,?,?,?)').run(code,s('name'),s('phone'),s('address'),b.payment==='bank'?'Chuyển khoản':'COD',JSON.stringify(items),total);
 return{code,total}})}
function status(id,st){if(!STATUS.includes(st))throw Error('Trạng thái sai');return tx(()=>{const o=db.prepare('SELECT * FROM orders WHERE id=?').get(id);
 if(!o||o.status==='Đã hủy')throw Error('Không thể đổi đơn này');
 if(st==='Đã hủy')for(const i of JSON.parse(o.items))db.prepare('UPDATE products SET stock=stock+? WHERE id=?').run(i.qty,i.id);
 db.prepare('UPDATE orders SET status=? WHERE id=?').run(st,id);return{ok:1}})}
http.createServer(async(req,res)=>{const u=req.url.split('?')[0],send=(c,d)=>{res.writeHead(c,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(d))};
try{if(u==='/api/upload'&&req.method==='POST'){if(req.headers.authorization!==TOKEN)return send(401,{error:'Cần đăng nhập'});
 const ext=path.extname(new URL(req.url,'http://x').searchParams.get('name')||'').toLowerCase().replace('.jpeg','.jpg');
 if(!['.png','.jpg','.webp','.mp4','.webm'].includes(ext))return send(400,{error:'Chỉ nhận png, jpg, webp, mp4, webm'});
 const parts=[];let n=0;for await(const c of req){n+=c.length;if(n>5e7)return send(413,{error:'Tệp quá 50 MB'});parts.push(c)}
 const name=crypto.randomBytes(8).toString('hex')+ext;fs.writeFileSync('data/up/'+name,Buffer.concat(parts));return send(201,{url:'/up/'+name})}
 if(u.startsWith('/api/')){let raw='';for await(const c of req){raw+=c;if(raw.length>100000)return send(413,{error:'Quá lớn'})}const b=raw?JSON.parse(raw):{};
 if(u==='/api/products')return send(200,db.prepare('SELECT * FROM products WHERE visible=1').all());
 if(u==='/api/settings')return send(200,settings());
 if(u==='/api/orders'&&req.method==='POST')return send(201,order(b));
 if(u==='/api/login'&&req.method==='POST')return b.password===PASS?send(200,{token:TOKEN}):send(401,{error:'Sai mật khẩu'});
 if(req.headers.authorization!==TOKEN)return send(401,{error:'Cần đăng nhập'});
 if(u==='/api/admin')return send(200,{products:db.prepare('SELECT * FROM products').all(),orders:db.prepare('SELECT * FROM orders ORDER BY id DESC').all(),statuses:STATUS});
 if(u==='/api/admin/settings'&&req.method==='POST'){for(const k of KEYS)db.prepare('INSERT OR REPLACE INTO settings VALUES(?,?)').run(k,String(b[k]||'').slice(0,5000));return send(200,{ok:1})}
 if(u==='/api/admin/product'&&req.method==='POST'){const v=[String(b.name||'').trim(),String(b.spec||''),String(b.description||''),String(b.image||''),Math.max(0,parseInt(b.price)||0),Math.max(0,parseInt(b.stock)||0),b.visible?1:0,String(b.gallery||''),String(b.info||'')];
  if(!v[0])throw Error('Thiếu tên');
  if(b.id)db.prepare('UPDATE products SET name=?,spec=?,description=?,image=?,price=?,stock=?,visible=?,gallery=?,info=? WHERE id=?').run(...v,Number(b.id));
  else db.prepare('INSERT INTO products(name,spec,description,image,price,stock,visible,gallery,info)VALUES(?,?,?,?,?,?,?,?,?)').run(...v);return send(200,{ok:1})}
 if(u==='/api/admin/status'&&req.method==='POST')return send(200,status(Number(b.id),b.status));
 return send(404,{error:'Không có'})}
 const up=u.startsWith('/up/'),root=path.resolve(up?'data/up':'public'),p=path.resolve(root,up?u.slice(4):u==='/'?'index.html':u==='/admin'?'admin.html':u.slice(1));
 if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile())return send(404,{error:'Không tìm thấy'});
 const size=fs.statSync(p).size,h={'Content-Type':MIME[path.extname(p)]||'application/octet-stream','Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff'},m=/bytes=(\d+)-(\d*)/.exec(req.headers.range||'');
 let o={};if(m&&+m[1]<size){o={start:+m[1],end:m[2]?Math.min(+m[2],size-1):size-1};h['Content-Range']=`bytes ${o.start}-${o.end}/${size}`;h['Content-Length']=o.end-o.start+1}
 res.writeHead(o.end!==undefined?206:200,h);fs.createReadStream(p,o).pipe(res)
}catch(e){send(400,{error:e.message})}}).listen(process.env.PORT || 3000, '0.0.0.0', () => {
  console.log('Server running');
});
