const crypto=require('node:crypto')
function decode(s){let out=[],bits=0,v=0;for(const c of s.toUpperCase().replace(/\s|=/g,'')){const i='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c);if(i<0)throw Error('TOTP secret sai định dạng');v=v*32+i;bits+=5;if(bits>=8){bits-=8;out.push(v>>bits);v&=(1<<bits)-1}}return Buffer.from(out)}
function totp(secret,counter){const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(counter));const h=crypto.createHmac('sha1',decode(secret)).update(b).digest(),i=h[h.length-1]&15;return String((h.readUInt32BE(i)&0x7fffffff)%1000000).padStart(6,'0')}
module.exports=({db,tx})=>{
 const configured=JSON.parse(process.env.ADMIN_TOTP_JSON||'{}')
 if(!configured||Array.isArray(configured)||typeof configured!=='object')throw Error('ADMIN_TOTP_JSON cần object')
 for(const [k,v] of Object.entries(configured))if(!/^[a-z0-9._-]{3,30}$/.test(k)||typeof v!=='string'||decode(v).length<20)throw Error('TOTP cần khóa riêng tối thiểu 20 byte cho mỗi admin')
 db.exec('CREATE TABLE IF NOT EXISTS totp16(username TEXT PRIMARY KEY,counter INTEGER NOT NULL)')
 const tries=new Map()
 return {
  check(user,code){
   if(user.role!=='owner'&&user.role!=='staff')return true
   const secret=Object.hasOwn(configured,user.username)?configured[user.username]:null
   if(!secret)return (user.role==='owner'?process.env.REQUIRE_ADMIN_TOTP:process.env.REQUIRE_STAFF_TOTP)!=='yes'
   if(!/^\d{6}$/.test(String(code||'')))return false
   const step=Math.floor(Date.now()/30000)
   for(let n=step-1;n<=step+1;n++)if(totp(secret,n)===String(code)){
    return tx(()=>{const last=db.prepare('SELECT counter FROM totp16 WHERE username=?').get(user.username)
      if(last&&last.counter>=n)return false
      db.prepare('INSERT INTO totp16 VALUES(?,?) ON CONFLICT(username) DO UPDATE SET counter=excluded.counter').run(user.username,n)
      return true})
   }
   return false
  },
  limiter(req,u){
   if(!['/api/receipt21','/api/growth18','/api/login','/api/orders','/api/quote','/api/m/register','/api/m/login','/api/v7/chat','/api/v15/mail/reset'].includes(u))return true
   const now=Date.now(),ip=req.clientIP||req.socket.remoteAddress,key=ip+'|'+u
   if(tries.size>20000)for(const [k,v] of tries)if(v.until<now)tries.delete(k)
   if(tries.size>25000&&!tries.has(key))return false
   let v=tries.get(key)
   if(!v||v.until<now){v={n:0,until:now+60000};tries.set(key,v)}
   const limit=u==='/api/login'?120:u==='/api/orders'?1000:u==='/api/quote'?1800:180
   return ++v.n<=limit
  }
 }
}
module.exports.totp=totp
