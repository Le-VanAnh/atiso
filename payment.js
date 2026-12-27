const crypto=require('node:crypto')
const mac=(key,str,alg='sha256')=>crypto.createHmac(alg,key).update(str).digest('hex')
const equal=(a,b)=>typeof b==='string'&&/^[a-f0-9]+$/i.test(b)&&a.length===b.length&&crypto.timingSafeEqual(Buffer.from(a),Buffer.from(b.toLowerCase()))
const sort=x=>Object.keys(x).sort().map(k=>k+'='+encodeURIComponent(x[k]).replace(/%20/g,'+')).join('&')
const fields=(x,keys)=>keys.split(' ').map(k=>k+'='+x[k]).join('&')
module.exports=({db,run,get,check,tx})=>{
 const e=process.env,root=(e.SITE_URL||'').replace(/\/$/,'')
 const live=e.PAY_MODE==='live'
 const enabled=()=>!['sandbox','live'].includes(e.PAY_MODE)||!/^https:\/\//.test(root)||(!live&&e.NODE_ENV==='production')?[]:
 Object.entries({vnpay:e.VNP_TMN&&e.VNP_SECRET,momo:e.MOMO_PARTNER&&e.MOMO_ACCESS&&e.MOMO_SECRET,zalopay:e.ZALO_APP&&e.ZALO_KEY1&&e.ZALO_KEY2}).filter(([,v])=>v).map(([k])=>k)
 db.exec('CREATE TABLE IF NOT EXISTS receipts15(provider TEXT,reference TEXT,code TEXT,amount INTEGER,state TEXT,at TEXT DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(provider,reference))')
 function receive(p,id,code,amount){
 check(id&&code&&Number.isSafeInteger(amount))
 return tx(()=>{
 const o=get('SELECT * FROM orders WHERE code=?',code)
 if(!o||o.gateway!==p)return '01'
 if(o.total!==amount)return '04'
 if(get('SELECT 1 FROM receipts15 WHERE provider=? AND reference=?',p,String(id)))return '02'
 const valid=!o.paid&&o.status!=='Đã hủy'
 run('INSERT INTO receipts15(provider,reference,code,amount,state) VALUES(?,?,?,?,?)',p,String(id),code,amount,valid?'Khớp':'Kiểm tra thu trùng hoặc đơn hủy')
 if(valid)run('UPDATE orders SET paid=? WHERE code=?',p+' '+id,code)
 run('INSERT INTO timeline(code,actor,event) VALUES(?,?,?)',code,p,(valid?'Đã thu ':'Cần kiểm tra ')+id)
 return '00'
 })
 }
 async function handle(req,res,u,b,send){
 const p=u.split('/').pop(),start=p==='start'
 const o=start&&get("SELECT * FROM orders WHERE code=? AND requestId=? AND status='Mới' AND paid='' AND expires>CURRENT_TIMESTAMP",String(b.code),String(b.requestId))
 const g=start?o?.gateway:p
 check(enabled().includes(g),'Chưa bật cổng hoặc đơn không còn chờ thanh toán')
 if(!start){
 if(g==='vnpay'){
 const q=Object.fromEntries(new URL(req.url,'http://local').searchParams),sig=q.vnp_SecureHash
 delete q.vnp_SecureHash;delete q.vnp_SecureHashType
 const valid=q.vnp_TmnCode===e.VNP_TMN&&equal(mac(e.VNP_SECRET,sort(q),'sha512'),sig)
 const result=!valid?'97':q.vnp_ResponseCode==='00'&&q.vnp_TransactionStatus==='00'?receive(g,q.vnp_TransactionNo,q.vnp_TxnRef,+q.vnp_Amount/100):'00'
 return send(200,{RspCode:result,Message:result==='00'?'OK':'Check transaction'})
 }
 if(g==='momo'){
 const str=fields({...b,accessKey:e.MOMO_ACCESS},'accessKey amount extraData message orderId orderInfo orderType partnerCode payType requestId responseTime resultCode transId')
 check(b.partnerCode===e.MOMO_PARTNER&&equal(mac(e.MOMO_SECRET,str),b.signature))
 if(+b.resultCode===0)check(['00','02'].includes(receive(g,b.transId,b.orderId,+b.amount)))
 res.writeHead(204);return res.end()
 }
 check(equal(mac(e.ZALO_KEY2,b.data),b.mac))
 const d=JSON.parse(b.data)
 check(String(d.app_id)===e.ZALO_APP)
 const ok=['00','02'].includes(receive(g,d.zp_trans_id,d.app_trans_id.slice(7),+d.amount))
 return send(200,{return_code:ok?1:-1,return_message:ok?'success':'invalid'})
 }
 check(req.method==='POST'&&o.total>0)
 const code=o.code,amount=o.total,redirectUrl=root+'/?payment='+code+'#tra',ipnUrl=root+'/api/v15/pay/'+g
 const date=new Date(Date.now()+25200000).toISOString().replace(/\D/g,'').slice(0,14)
 let url,body,headers={}
 if(g==='vnpay'){
 const data=sort({vnp_Version:'2.1.0',vnp_Command:'pay',vnp_TmnCode:e.VNP_TMN,vnp_Amount:amount*100,vnp_CurrCode:'VND',vnp_TxnRef:code,vnp_OrderInfo:'Thanh toan '+code,vnp_OrderType:'other',vnp_Locale:'vn',vnp_ReturnUrl:redirectUrl,vnp_IpAddr:(req.clientIP||req.socket.remoteAddress).replace('::ffff:',''),vnp_CreateDate:date})
 return send(200,{url:(live?'https://pay.vnpay.vn':'https://sandbox.vnpayment.vn')+'/paymentv2/vpcpay.html?'+data+'&vnp_SecureHash='+mac(e.VNP_SECRET,data,'sha512')})
 }
 if(g==='momo'){
 const obj={partnerCode:e.MOMO_PARTNER,requestId:code,amount,orderId:code,orderInfo:'Thanh toan '+code,redirectUrl,ipnUrl,requestType:'captureWallet',extraData:'',lang:'vi'}
 obj.signature=mac(e.MOMO_SECRET,fields({...obj,accessKey:e.MOMO_ACCESS},'accessKey amount extraData ipnUrl orderId orderInfo partnerCode redirectUrl requestId requestType'))
 url='https://'+(live?'payment':'test-payment')+'.momo.vn/v2/gateway/api/create'
 body=JSON.stringify(obj);headers['Content-Type']='application/json'
 }else{
 const z={app_id:e.ZALO_APP,app_trans_id:date.slice(2,8)+'_'+code,app_user:code,amount,app_time:Date.now(),embed_data:JSON.stringify({redirecturl:redirectUrl}),item:'[]',description:'Thanh toan '+code,callback_url:ipnUrl}
 z.mac=mac(e.ZALO_KEY1,[z.app_id,z.app_trans_id,z.app_user,amount,z.app_time,z.embed_data,z.item].join('|'))
 url='https://'+(live?'openapi':'sb-openapi')+'.zalopay.vn/v2/create'
 body=new URLSearchParams(z)
 }
 const r=await fetch(url,{method:'POST',body,headers,signal:AbortSignal.timeout(9000)})
 const d=await r.json(),link=d.payUrl||d.order_url
 check(r.ok&&/^https:\/\//.test(link),'Chưa tạo được liên kết thanh toán')
 return send(200,{url:link})
 }
 return {enabled,handle}
}
