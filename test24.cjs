global.fetch=async(url,options)=>{
 if(url.includes('resend.com'))return Response.json({id:'test'})
 if(url.startsWith('https://verify.twilio.com/')&&options.body.get('To')==='+84900000000'){
  if(url.endsWith('/Verifications'))return Response.json({status:'pending'})
  if(url.endsWith('/VerificationCheck')&&options.body.get('Code')==='582604')return Response.json({status:'approved',to:'+84900000000'})
 }
 return Response.json({}, {status:400})
}
