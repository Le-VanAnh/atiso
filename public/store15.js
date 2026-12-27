(()=>{
 const send=async(path,b={})=>{
 const r=await fetch('/api/v15/'+path,{method:'POST',headers:window.memberHeaders||{},body:JSON.stringify(b)})
 const x=await r.json();if(!r.ok)throw Error(x.error);return x
 }
 let filter='',max=12
 $('#list').insertAdjacentHTML('beforebegin','<div class="range15"><label>Khoảng giá <select id="price15"><option value="">Tất cả</option><option value="1">Dưới 100.000 ₫</option><option value="2">100.000 – 300.000 ₫</option><option value="3">Trên 300.000 ₫</option></select></label><button id="popular15">Bán chạy</button></div>')
 $('#list').insertAdjacentHTML('afterend','<button id="more15" hidden>Xem thêm</button>')
 let popular=false
 $('#price15').onchange=e=>{filter=e.target.value;max=12;draw()}
 $('#popular15').onclick=e=>{popular=!popular;e.target.textContent=popular?'Bỏ sắp xếp bán chạy':'Bán chạy';draw()}
 $('#sort').addEventListener('change',()=>{popular=false;$('#popular15').textContent='Bán chạy';draw()})
 $('#more15').onclick=()=>{max+=12;draw()}
 window.items15=list=>{
 const a=list.filter(p=>!filter||p.price&&(filter==='1'?p.price<100000:filter==='2'?p.price>=100000&&p.price<=300000:p.price>300000))
 if(popular)a.sort((a,b)=>b.sold-a.sold)
 $('#more15').hidden=a.length<=max
 return a.slice(0,max)
 }
 window.detail15=p=>{
 const variants=P.filter(x=>x.family&&x.family===p.family)
 const group=variants.length>1?variants.map(x=>`<a class="choice15" href="/san-pham/${x.id}" aria-current="${x.id===p.id}">${esc(x.variant||x.spec||x.sku)}</a>`).join(''):''
 $('#detail h2').insertAdjacentHTML('afterend',`<small>${esc(p.sku)} · ${esc(p.variant||p.category||'Hoàng An')}</small><div>${group}</div>`)
 $('#detail .price').insertAdjacentHTML('afterend','<p>Phí giao hàng 35.000 ₫ · Miễn phí cho đơn trên 1.000.000 ₫ trước giảm giá.</p>')
 const related=P.filter(x=>x.id!==p.id&&!variants.includes(x)).sort((a,b)=>Number(b.category===p.category)-Number(a.category===p.category)).slice(0,3)
 if(related.length)$('#detail').insertAdjacentHTML('beforeend','<h3>Khám phá thêm</h3>'+related.map(x=>`<a class="choice15" href="/san-pham/${x.id}">${esc(x.name)}</a>`).join(''))
 }
 let timer
 window.cart15=()=>{if(sessionStorage.member){clearTimeout(timer);timer=setTimeout(()=>send('cart',{items:lines()}).catch(()=>{}),500)}}
 window.start15=async(code,requestId)=>{
 const btn=document.createElement('button')
 btn.textContent='Mở cổng thanh toán'
 $('#msg').append(btn)
 btn.onclick=async()=>{btn.disabled=true;try{const d=await send('pay/start',{code,requestId});location.assign(d.url)}catch(err){toast(err.message);btn.disabled=false}}
 await btn.onclick()
 }
 const params=new URLSearchParams(location.search)
 if(params.get('payment')){
 $('#lookup input[name=code]').value=params.get('payment')
 $('#lookup').insertAdjacentHTML('beforebegin','<p>Nhập số điện thoại để kiểm tra kết quả thanh toán.</p>')
 }
 send('public').then(async x=>{
 for(const key of x.payments)$('#f select[name=payment]').add(new Option(({vnpay:'VNPAY',momo:'MoMo',zalopay:'ZaloPay'})[key]+(x.sandbox?' · Thử nghiệm':''),key))
 await window.settings15?.catch(()=>{})
 const p=x.pages.find(x=>x.slug===params.get('landing'))
 if(p){
 $('#heroTitle').textContent=p.title;$('#heroText').textContent=p.body
 if(p.image)$('#heroImage').src=p.image
 if(p.pid)$('#heroButton').href='/san-pham/'+p.pid
 }
 if(x.reviews.length)$('#faq').insertAdjacentHTML('beforebegin','<section><h2>Khách hàng chia sẻ</h2>'+x.reviews.slice(0,3).map(r=>`<blockquote><a href="/san-pham/${r.product}"><span class="stars251" aria-label="${r.stars} sao">${'<svg class="ico251" aria-hidden="true"><use href="/icons251.svg#star"></use></svg>'.repeat(r.stars)}</span></a><p>${esc(r.body)}</p>${window.review251?.(r)||''}</blockquote>`).join('')+'</section>')
 }).catch(()=>{})
})()
