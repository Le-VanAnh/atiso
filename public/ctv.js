(async()=>{
 const $=s=>document.querySelector(s),f=$('#create'),fields=f.elements,t=sessionStorage.partner
 function leave(){sessionStorage.removeItem('partner');sessionStorage.removeItem('member');location.replace('/admin')}
 if(!t)return leave()
 const send=async(u,b)=>{
 const r=await fetch(u,{method:'POST',headers:{authorization:t},body:JSON.stringify(b)})
 if([401,403].includes(r.status))return leave()
 const d=await r.json();if(!r.ok){if(r.status===400&&u==='/api/partner/order')window.retry21?.clear();throw Error(d.error)};return d
 }
 $('#exit').onclick=async()=>{try{if(sessionStorage.member)await fetch('/api/m/logout',{method:'POST',headers:{'X-Member':sessionStorage.member},body:'{}'});else await send('/api/logout',{})}finally{leave()}}
 const [p,dv,cf]=await Promise.all(['/api/products','/dvhc.json','/api/settings'].map(u=>fetch(u).then(r=>r.json())))
 $("#password").onsubmit=async e=>{e.preventDefault();try{await send("/api/admin/password",Object.fromEntries(new FormData(e.target)));e.target.reset();alert("Đã đổi mật khẩu")}catch(err){alert(err.message)}}
 if(sessionStorage.member){document.querySelector('#password').closest('details').hidden=true;document.querySelector('header nav').insertAdjacentHTML('afterbegin','<a href="/tai-khoan">Tài khoản</a>')}
 window.history20?.(send)
 await documentsView($('#docs'),t,false)
 const kit=document.createElement("section");kit.className="ctvcard";kit.innerHTML='<div></div><h2>Tư liệu bán hàng</h2><p>Chỉ dùng ảnh đúng quy cách. Tư vấn theo nhãn sản phẩm, không cam kết điều trị hay gắn sao OCOP. Hệ thống ghi nguồn đơn, chưa tính hoa hồng.</p><details><summary>Ảnh sản phẩm và logo</summary><div class="photo25"></div></details>';$("#docs").prepend(kit);photos25(kit.querySelector(".photo25"),p);await library25(kit.firstChild,t,false)
 function render(selected=[]){
 $('#lines').replaceChildren()
 for(const item of p){
 const label=document.createElement('div'),input=document.createElement('input');label.className='ctvproduct'
 const img=document.createElement('img');img.onerror=()=>{img.onerror=null;img.src='/empty24.svg'};img.src=item.image||'/empty24.svg';img.alt=''
 const desc=document.createElement('div'),name=document.createElement('strong'),price=document.createElement('small')
 name.textContent=item.name;price.textContent=item.price.toLocaleString('vi-VN')+' ₫ · '+(!item.price||!item.stock?'Chưa bán':item.spec||item.sku)
 desc.append(name,price);label.append(img,desc);label.dataset.search=[item.name,item.sku,item.spec].join(' ').toLowerCase()
 Object.assign(input,{type:'number',min:0,max:item.stock,value:0,disabled:!item.stock||!item.price})
 input.dataset.product=item.id;input.defaultValue=0;input.value=input.disabled?0:Math.min(item.stock,selected.find(x=>x.id===item.id)?.qty||0);input.setAttribute('aria-label','Số lượng '+item.name)
 const group=document.createElement('div');group.className='qty16'
 for(const delta of [-1,1]){const b=document.createElement('button');b.type='button';b.innerHTML=delta<0?'<svg class="ico251" aria-hidden="true"><use href="/icons251.svg#minus"></use></svg>':'<svg class="ico251" aria-hidden="true"><use href="/icons251.svg#plus"></use></svg>';b.disabled=input.disabled;b.setAttribute('aria-label',(delta<0?'Giảm ':'Tăng ')+item.name);b.onclick=()=>{input.value=Math.min(item.stock,Math.max(0,Number(input.value||0)+delta));input.dispatchEvent(new Event('input',{bubbles:true}))};if(delta===1)group.append(input);group.append(b)}
 label.append(group);$('#lines').append(label)
 }
 }
 render()
 $('#ctvSearch').oninput=e=>{for(const row of $('#lines').children)row.hidden=!row.dataset.search.includes(e.target.value.trim().toLowerCase())}
 for(const name in dv)fields.province.add(new Option(name,name))
 fields.province.onchange=()=>{fields.ward.length=1;for(const w of dv[fields.province.value]||[])fields.ward.add(new Option(w,w))}
 const cart=()=>Array.from(f.querySelectorAll('[data-product]')).filter(x=>+x.value>0).map(x=>({id:+x.dataset.product,qty:+x.value}))
 let seq=0,total=null,last='',key='',busy=false
 const btn=$('#submit')
 async function quote(){
 const n=++seq
 btn.disabled=true;total=null;$('#sum').textContent=''
 const items=cart();if(!items.length){$('#sum').textContent='Chưa chọn sản phẩm.';return}
 try{
 const d=await send('/api/quote',{items,voucher:fields.voucher.value})
 if(n!==seq)return
 $('#sum').textContent=d.note||'Giao hàng '+d.ship.toLocaleString('vi-VN')+' ₫ · Giảm '+d.discount.toLocaleString('vi-VN')+' ₫ · Tổng '+d.total.toLocaleString('vi-VN')+' ₫'
 if(!d.note){total=d.total;btn.disabled=busy}
 }catch(e){if(n===seq)$('#sum').textContent=e.message}
 }
 const update=next=>{const keep=cart();p.splice(0,p.length,...next);render(keep);$('#ctvSearch').dispatchEvent(new Event('input'));quote()}
 window.live24.watch(f,()=>p,cart,()=>busy,update)
 f.oninput=e=>{if(e.target.dataset.product||e.target.name==='voucher')quote()}
 f.onsubmit=async e=>{
 e.preventDefault();if(total===null||busy)return
 const b={...Object.fromEntries(new FormData(f)),items:cart(),expectedTotal:total}
 const fingerprint=JSON.stringify(b)
 if(last!==fingerprint){key=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');last=fingerprint}
 busy=true;btn.disabled=true;f.inert=true
 try{
 const accepted=await window.live24.review(b,p,{authorization:t})
 if(!accepted){if(accepted===false)update(await fetch('/api/products').then(r=>r.json()));return}
 if(window.retry21)key=await window.retry21.start(b,key)
 const d=await send('/api/partner/order',{...b,requestId:key})
 $('#receipt').textContent='Đã tạo đơn '+d.code+' · '+d.total.toLocaleString('vi-VN')+' ₫'+(b.payment==='bank'?' · '+[cf.bank,cf.account,cf.holder].filter(Boolean).join(' ')+' · Nội dung '+d.code:'')
 window.live24.clear();window.retry21?.clear();window.history20?.(send);last='';f.reset();fields.ward.length=1
 }catch(e){window.retry21?.show();$('#receipt').textContent=e.message}
 finally{busy=false;f.inert=false;quote()}
 }
})().catch(e=>document.querySelector('#receipt').textContent=e.message)
