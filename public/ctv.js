(async()=>{
 const $=s=>document.querySelector(s),f=$('#create'),fields=f.elements,t=sessionStorage.partner
 function leave(){sessionStorage.removeItem('partner');sessionStorage.removeItem('member');location.replace('/admin')}
 if(!t)return leave()
 const send=async(u,b)=>{
 const r=await fetch(u,{method:'POST',headers:{authorization:t},body:JSON.stringify(b)})
 if([401,403].includes(r.status))return leave()
 const d=await r.json();if(!r.ok)throw Error(d.error);return d
 }
 $('#exit').onclick=async()=>{try{if(sessionStorage.member)await fetch('/api/m/logout',{method:'POST',headers:{'X-Member':sessionStorage.member},body:'{}'});else await send('/api/logout',{})}finally{leave()}}
 const [p,dv,cf]=await Promise.all(['/api/products','/dvhc.json','/api/settings'].map(u=>fetch(u).then(r=>r.json())))
 $("#password").onsubmit=async e=>{e.preventDefault();try{await send("/api/admin/password",Object.fromEntries(new FormData(e.target)));e.target.reset();alert("Đã đổi mật khẩu")}catch(err){alert(err.message)}}
 if(sessionStorage.member){document.querySelector('#password').closest('details').hidden=true;document.querySelector('header nav').insertAdjacentHTML('afterbegin','<a href="/tai-khoan">Tài khoản</a>')}
 await documentsView($('#docs'),t,false)
 for(const item of p){
 const label=document.createElement('label'),input=document.createElement('input')
 label.textContent=item.name+' · '+item.price.toLocaleString('vi-VN')+' ₫ '+(!item.price||!item.stock?'(chưa bán)':'')
 Object.assign(input,{type:'number',min:0,max:item.stock,value:0,disabled:!item.stock||!item.price})
 input.dataset.product=item.id;input.defaultValue=0;label.append(input);$('#lines').append(label)
 }
 for(const name in dv)fields.province.add(new Option(name,name))
 fields.province.onchange=()=>{fields.ward.length=1;for(const w of dv[fields.province.value]||[])fields.ward.add(new Option(w,w))}
 const cart=()=>Array.from(f.querySelectorAll('[data-product]')).filter(x=>+x.value>0).map(x=>({id:+x.dataset.product,qty:+x.value}))
 let seq=0,total=null,last='',key='',busy=false
 const btn=$('#submit')
 async function quote(){
 const n=++seq
 btn.disabled=true;total=null;$('#sum').textContent=''
 const items=cart();if(!items.length)return
 try{
 const d=await send('/api/quote',{items,voucher:fields.voucher.value})
 if(n!==seq)return
 $('#sum').textContent=d.note||'Giao hàng '+d.ship.toLocaleString('vi-VN')+' ₫ · Giảm '+d.discount.toLocaleString('vi-VN')+' ₫ · Tổng '+d.total.toLocaleString('vi-VN')+' ₫'
 if(!d.note){total=d.total;btn.disabled=busy}
 }catch(e){if(n===seq)$('#sum').textContent=e.message}
 }
 f.oninput=e=>{if(e.target.dataset.product||e.target.name==='voucher')quote()}
 f.onsubmit=async e=>{
 e.preventDefault();if(total===null||busy)return
 const b={...Object.fromEntries(new FormData(f)),items:cart(),expectedTotal:total}
 const fingerprint=JSON.stringify(b)
 if(last!==fingerprint){key=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');last=fingerprint}
 busy=true;btn.disabled=true;f.inert=true
 try{
 const d=await send('/api/partner/order',{...b,requestId:key})
 $('#receipt').textContent='Đã tạo đơn '+d.code+' · '+d.total.toLocaleString('vi-VN')+' ₫'+(b.payment==='bank'?' · '+[cf.bank,cf.account,cf.holder].filter(Boolean).join(' ')+' · Nội dung '+d.code:'')
 last='';f.reset();fields.ward.length=1
 }catch(e){$('#receipt').textContent=e.message}
 finally{busy=false;f.inert=false;quote()}
 }
})().catch(e=>document.querySelector('#receipt').textContent=e.message)
