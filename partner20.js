const crypto=require('node:crypto')
module.exports=(db,user,b)=>{
 const {id,username}=user
 const page=Math.max(0,Math.min(100000,Math.floor(+b.page||0)))
 const existing=db.prepare('SELECT ref FROM referrals WHERE uid=?').get(id)
 const ref=existing?.ref||crypto.randomBytes(12).toString('hex')
 if(!existing)db.prepare('INSERT INTO referrals(uid,ref) VALUES(?,?)').run(id,ref)
 const rows=db.prepare(`SELECT id,code,created,status,agent,total,refunded FROM orders
 WHERE agent=? OR (referral=? AND coalesce(agent,'')='') ORDER BY id DESC LIMIT 21 OFFSET ?`).all(username,ref,page*20)
 return {ref,page,more:rows.length>20,commission:null,orders:rows.slice(0,20).map(x=>({
  key:x.agent===username?x.code:'••••'+x.code.slice(-4),created:x.created,status:x.status,
  channel:x.agent===username?'Đặt trực tiếp':'Qua liên kết',amount:x.total-x.refunded
 }))}
}
