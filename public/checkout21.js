;(()=>{
 const partner=location.pathname.startsWith('/ctv')
 const key='ha.pending21.'+(partner?'ctv':'shop')
 const read=()=>{try{const x=JSON.parse(sessionStorage.getItem(key));if(x&&x.until>Date.now())return x}catch{}}
 const clear=()=>{try{sessionStorage.removeItem(key)}catch{};document.querySelector('#pending21')?.remove()}
 const uid=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
 const digest=async b=>{
 if(!crypto.subtle)return ''
 const bytes=new TextEncoder().encode(JSON.stringify([b.name,b.phone,b.address,b.province,b.ward,b.payment,b.voucher,b.items,b.expectedTotal]))
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).join('-')
 }
 async function start(b,fallback){
 const prev=read(),fingerprint=await digest(b)
 if(prev){
 if(fingerprint&&prev.fingerprint===fingerprint)return prev.requestId
 throw Error('Có đơn chưa rõ kết quả. Hãy kiểm tra đơn trước khi đặt tiếp.')
 }
 const requestId=fallback||uid()
 try{sessionStorage.setItem(key,JSON.stringify({requestId,fingerprint,until:Date.now()+86400000}))}catch{}
 return requestId
 }
 function show(){
 const prev=read()
 if(!prev||document.querySelector('#pending21'))return
 const form=document.querySelector(partner?'#create':'#f')
 if(!form)return
 const panel=document.createElement('section');panel.id='pending21';panel.className='ctvcard'
 panel.innerHTML='<h3>Kiểm tra lần đặt vừa rồi</h3><p>Nhập số điện thoại đã đặt để kiểm tra trước khi gửi lại.</p><input type="tel" aria-label="Số điện thoại kiểm tra" placeholder="Số điện thoại"><button type="button">Kiểm tra đơn</button><button type="button">Bỏ nhắc</button><p role="status"></p>'
 form.before(panel)
 const [check,skip]=panel.querySelectorAll('button'),out=panel.querySelector('[role=status]')
 skip.onclick=()=>{if(confirm('Chỉ bỏ nhắc, đơn đã tạo vẫn còn. Bạn đã kiểm tra để tránh đặt trùng?'))clear()}
 check.onclick=async()=>{
 const phone=panel.querySelector('input').value.trim()
 if(!/^0\d{9}$/.test(phone)){out.textContent='Kiểm tra lại số điện thoại.';return}
 check.disabled=true
 try{
 const r=await fetch('/api/receipt21',{method:'POST',headers:partner?{authorization:sessionStorage.partner||''}:{'X-Member':sessionStorage.member||''},body:JSON.stringify({phone,requestId:prev.requestId})})
 const d=await r.json()
 if(!r.ok)throw Error(d.error||'Không thể tra cứu')
 out.textContent=d.code+' · '+d.status+' · '+d.total.toLocaleString('vi-VN')+' ₫. Đơn đã được ghi nhận, không đặt lại.'
 if(!partner){
 document.querySelector('#lookup input[name=code]').value=d.code
 document.querySelector('#lookup input[name=phone]').value=phone
 if(d.resume){const btn=document.createElement('button');btn.textContent='Tiếp tục thanh toán';btn.onclick=()=>window.start15(d.code,prev.requestId);out.append(btn)}
 }
 }catch(e){out.textContent=e.message}finally{check.disabled=false}
 }
 }
 window.retry21={start,clear,show}
 show()
})()
