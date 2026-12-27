const crypto=require('node:crypto')
module.exports=({get,run,tx,bad})=>{
 const e=process.env,enabled=!!(e.TWILIO_SID&&e.TWILIO_TOKEN&&e.TWILIO_VERIFY_SID)
 const required=e.NODE_ENV==='production'||e.VERIFY_CTV24==='yes'
 const key=m=>'phone24:'+crypto.createHash('sha256').update(m.id+'|'+m.phone).digest('hex')
 const verified=m=>!!get("SELECT uid FROM tokens15 WHERE digest=? AND uid=? AND kind='phone24' AND until>CURRENT_TIMESTAMP",key(m),m.id)
 const rates=new Map()
 async function verify(m,b){
  if(!m.verified)bad('Xác minh email trước khi yêu cầu SMS.')
  if(!enabled)bad('Chưa cấu hình xác minh SMS.')
  if(!/^0[35789]\d{8}$/.test(m.phone))bad('Hãy cập nhật số di động.')
  const checking=b.code!==undefined
  if(checking&&!/^\d{4,10}$/.test(b.code))bad('Mã OTP không hợp lệ.')
  const op=checking?'VerificationCheck':'Verifications',now=Date.now(),keys=[op+'-'+m.id,op+'-'+m.phone]
  for(const [k,v] of rates)if(v<=now)rates.delete(k)
  if(keys.some(k=>rates.has(k)))bad('Vui lòng đợi trước khi thử lại.')
  for(const k of keys)rates.set(k,now+(checking?2000:60000))
  const To='+84'+m.phone.slice(1)
  let result
  try{
   const res=await fetch('https://verify.twilio.com/v2/Services/'+encodeURIComponent(e.TWILIO_VERIFY_SID)+'/'+op,{
    method:'POST',headers:{authorization:'Basic '+Buffer.from(e.TWILIO_SID+':'+e.TWILIO_TOKEN).toString('base64')},
    body:new URLSearchParams(checking?{To,Code:String(b.code)}:{To,Channel:'sms'}),signal:AbortSignal.timeout(8000)})
   if(res.ok)result=await res.json()
  }catch{}
  if(!checking){if(result?.status!=='pending')bad('Không gửi được SMS. Thử lại sau.');return}
  if(result?.status!=='approved'||result.to!==To)bad('Mã chưa được xác nhận hoặc đã hết hạn.')
  tx(()=>{
   if(!get('SELECT id FROM members WHERE id=? AND active=1 AND phone=?',m.id,m.phone))bad('Thông tin đã thay đổi.')
   run("DELETE FROM tokens15 WHERE uid=? AND kind='phone24'",m.id)
   run("INSERT INTO tokens15 VALUES(?,?,?,?)",key(m),m.id,'phone24','9999-12-31 00:00:00')
  })
 }
 return {verify,info:m=>({phoneVerified:verified(m),smsEnabled:enabled,emailEnabled:!!(e.RESEND_KEY&&e.MAIL_FROM),verificationRequired:required}),
 check(m){if(required&&(!m.verified||!verified(m)))bad('Cần xác minh email và số điện thoại trước khi đăng ký hoặc duyệt CTV.')}}
}
