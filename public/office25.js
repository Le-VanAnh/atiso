async function office25(root){
 const call=async b=>api('/api/admin/brand25',b)
 const state=await call()
 if(tab!=='brand25')return
 root.innerHTML='<section class="kit25"><small>HOÀNG AN / QUẢN TRỊ</small><h2>Dữ liệu sản phẩm</h2><p>Giá web lấy từ Sản phẩm. Giá tham khảo bên dưới chỉ dùng để đối chiếu nội bộ. Không tự sửa giá đặt hàng.</p><details open><summary>Kiểm tra trước khi xuất bản</summary><p>Cao hũ • Tự công bố ghi 99,975%, thiết kế hộp ghi 99,95%. Chờ đối chiếu nhãn. Cao ống • Cần hồ sơ riêng. OCOP • Chưa có quyết định hạng sao.</p><p>Hai thiết kế hộp 450 g và 900 g trùng mã 8938556480019. Chưa gán GTIN. Kiểm tra mã trên hàng thật trước khi lưu.</p></details><div class="files25">'+D.products.map(p=>{
 const x=state[p.id]||{}
 return '<form data-product="'+p.id+'"><strong>'+esc(p.name)+'</strong><small>'+esc(p.sku)+' · Web '+vnd(p.price)+'</small><label>GTIN-13 đã xác nhận<input name="gtin" inputmode="numeric" pattern="[0-9]{13}" value="'+esc(x.gtin||'')+'"></label>'+['Shopee','TikTok','Green24H'].map(k=>'<label>'+k+' (₫)<input name="'+k+'" type="number" min="0" value="'+esc(x[k]||'')+'"></label>').join('')+'<label>Nguồn và ghi chú<input name="source" maxlength="300" value="'+esc(x.source||'')+'"></label><button>Lưu</button><output></output></form>'
 }).join('')+'</div><h2>Ảnh thương hiệu</h2><div class="photo25"></div></section>'
 photos25(root.querySelector('.photo25'),D.products)
 root.querySelectorAll('[data-product]').forEach(f=>f.onsubmit=async e=>{
 e.preventDefault();const o=f.querySelector('output')
 try{await call({id:Number(f.dataset.product),...Object.fromEntries(new FormData(f))});o.textContent='Đã lưu'}catch(e){o.textContent=e.message}
 })
}
function photos25(root,products){
 const links=[...new Set(['/ha/25.webp','/ha/24.webp',...products.flatMap(x=>[x.image,...(x.gallery||'').split('\n')])])].filter(s=>/^\/ha\/\d+\.webp$/.test(s))
 root.innerHTML=links.map(x=>'<a href="'+x+'" download><img loading="lazy" alt="Ảnh Hoàng An" src="'+x+'"><svg class="ico251" aria-hidden="true"><use href="/icons251.svg#arrow-down"></use></svg> Tải ảnh</a>').join('')
}
async function expiry25(){
 if(D.me.role!=='owner'||tab!=='chart')return
 const dest=document.querySelector('#app')
 try{
 const r=await fetch('/api/vault25',{headers:{authorization:T}})
 if(!r.ok)return
 const list=(await r.json()).filter(d=>d.days!==null&&d.days<=90)
 if(!list.length||tab!=='chart'||!T||dest.querySelector('.alert25'))return
 const link=document.createElement('button')
 link.className='alert25'
 link.textContent='Hồ sơ cần xem · '+list.map(d=>d.title+' — '+(d.days<0?'đã hết hạn':'còn '+d.days+' ngày')).join(' • ')
 link.onclick=()=>document.querySelector('[data-tab=documents]').click()
 dest.prepend(link)
 }catch{}
}
