const fs=require('node:fs'),crypto=require('node:crypto'),{DatabaseSync}=require('node:sqlite')
process.chdir(__dirname)
if(!fs.existsSync('data/shop.db'))throw Error('Khởi động cửa hàng một lần trước khi cấp tài khoản.')
const db=new DatabaseSync('data/shop.db')
const file='data/accounts-'+Date.now()+'.csv'
const rows=['username,password,role']
db.exec('BEGIN IMMEDIATE')
try{
for(const [role,prefix,count] of [['owner','admin',3],['staff','nv',10],['partner','ctv',50]]){
 let remaining=count-db.prepare('SELECT count(*) n FROM users WHERE role=? AND active=1').get(role).n
 for(let i=1;remaining>0;i++){
 const username=prefix+String(i).padStart(2,'0')
 if(db.prepare('SELECT 1 FROM users WHERE username=?').get(username))continue
 const salt=crypto.randomBytes(16).toString('hex'),password='Ha'+crypto.randomBytes(15).toString('base64url')
 db.prepare('INSERT INTO users(username,name,salt,hash,role,active) VALUES(?,?,?,?,?,1)').run(username,username,salt,crypto.scryptSync(password,salt,32).toString('hex'),role)
 rows.push([username,password,role].join(','));remaining--
 }
}
if(rows.length>1)fs.writeFileSync(file,rows.join('\r\n'),{mode:0o600,flag:'wx'})
db.exec('COMMIT')
console.log(rows.length===1?'Đã đủ tài khoản.':file)
} catch(e){db.exec('ROLLBACK');throw e}
