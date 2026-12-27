(()=>{
const call=b=>api('/api/growth18',b),h=x=>esc(x??''),money=n=>n==null?'—':vnd(Math.round(n))
const field=(k,l,v='',type='text')=>`<label>${l}<input name="${k}" type="${type}" value="${h(v)}"></label>`
const select=(k,l,opts,v)=>`<label>${l}<select name="${k}">${opts.map(([id,label])=>`<option value="${h(id)}" ${id===v?'selected':''}>${h(label)}</option>`).join('')}</select></label>`
const area=(k,l,v)=>`<label style="grid-column:1/-1">${l}<textarea rows="4" name="${k}">${h(v)}</textarea></label>`
const form=(act,body,label)=>`<form data-growth="${act}">${body}<button>${label}</button></form>`
const table=(cols,rows)=>rows.length?`<div class="scroll"><table><thead><tr>${cols.split('|').map(c=>`<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${h(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'<p>Chưa có dữ liệu.</p>'
const tick=x=>`<label><input name="active" type="checkbox" ${x?'checked':''}> Bật</label>`
window.admin18=async a=>{
 const root=document.createElement('div');root.className='suite17';a.replaceChildren(root)
 let focus='Hiệu quả',range={}
 async function render(refresh=false){
 root.setAttribute('aria-busy','true')
 root.innerHTML='<p role="status">Đang tổng hợp doanh thu và chi phí…</p>'
 let x
 try{x=await call({action:'report',...range,refresh})}catch(err){
 root.innerHTML='<p role="alert"></p><button>Thử lại</button>'
 root.querySelector('p').textContent=err.message
 root.querySelector('button').onclick=()=>render(true);return
 }finally{root.removeAttribute('aria-busy')}
 const t=x.total
 const pid=id=>select('pid','Sản phẩm',x.products.map(p=>[p.id,p.name]),id)
 const page=p=>form('page',field('slug','Đường dẫn /go/',p.slug)+pid(p.pid)+field('a','Tiêu đề A',p.a)+field('b','Tiêu đề B (tùy chọn)',p.b)+area('body','Nội dung',p.body)+field('cta','Nút mua',p.cta||'Xem sản phẩm')+tick(p.active),'Lưu trang')
 const map={}
 map['Hiệu quả']=form('range',field('from','Từ ngày',x.from,'date')+field('to','Đến ngày',x.to,'date'),'Xem báo cáo')+`<div class="stats">${[['Doanh thu sau hoàn',money(t.net)],['Chi quảng cáo',money(t.spend)],['Lãi đóng góp',money(t.profit)],['MER',t.roas??'—'],['CPA đơn hoàn thành',money(t.cpa)],['CAC ước tính',money(t.cac)]].map(([k,v])=>`<div>${k}<h3>${v}</h3></div>`).join('')}</div><p>Đơn theo ngày đặt. Lãi đóng góp trừ giá vốn, cước và quảng cáo đã nhập. Kiểm tra dữ liệu chi phí trước khi quyết định ngân sách.</p>`+table('Nguồn / Chiến dịch|Đặt|Xong|Hủy|Thu sau hoàn|Chi Ads|ROAS|CPA|CAC|Lãi',x.channels.map(r=>[r.key,r.orders,r.done,r.cancel,money(r.net),money(r.spend),r.roas??'—',money(r.cpa),money(r.cac),money(r.profit)]))+'<h3>Hành trình có đồng ý đo lường</h3>'+table('Chuỗi nguồn|Đơn|Hoàn thành|Thu sau hoàn',x.paths.map(r=>[r.key,r.orders,r.done,money(r.net)]))
 if(x.owner)map['Chi phí']=form('cost',area('lines','Mỗi dòng gồm ngày, nguồn, chiến dịch và tiền VND, cách nhau bằng dấu |',''),'Nhập / cập nhật')+'<p>Ví dụ 2026-12-26|facebook|tet|200000. Nhập lại cùng ngày, nguồn và chiến dịch sẽ thay số cũ.</p><h3>TikTok Events API</h3>'+table('Trạng thái|Sự kiện',x.tt.map(r=>[r.state,r.n]))
 map['Affiliate']=form('link',select('ref','Cộng tác viên',[['','Không gắn CTV'],...x.links.map(r=>[r.ref,r.username])])+select('source','Nguồn',['facebook','google','tiktok','zalo','youtube','affiliate'].map(k=>[k,k]))+field('campaign','Chiến dịch')+select('route','Đích',[['/','Trang chủ'],...x.pages.filter(p=>p.active).map(p=>['/go/'+p.slug,p.a]),...x.products.map(p=>['/san-pham/'+p.id,p.name])]),'Tạo liên kết')+'<output style="overflow-wrap:anywhere"></output><p>Chỉ ghi nguồn. Khoảng ngày theo mục Hiệu quả.</p>'+table('CTV hoặc mã / nguồn / chiến dịch|Đặt|Hoàn thành|Thu sau hoàn',x.aff.map(r=>[r.key,r.orders,r.done,money(r.net)]))
 map['Trang đích']= (x.owner?'<details><summary><svg class="ico251" aria-hidden="true"><use href="/icons251.svg#plus"></use></svg> Tạo trang</summary>'+page({})+'</details>':'')+x.pages.map(p=>`<details><summary>${h(p.slug)} · ${p.active?'Đang mở':'Tắt'}</summary>${p.active?`<a href="/go/${h(p.slug)}" target="_blank">Xem trang <svg class="ico251" aria-hidden="true"><use href="/icons251.svg#arrow-up-right"></use></svg></a>`:''}${x.owner?page(p):''}</details>`).join('')+'<h3>Thử nghiệm A/B · toàn bộ phiên đã đồng ý</h3>'+table('Trang|Nhánh|Phiên|Phiên có đơn|Tỷ lệ',x.visits.map(v=>[v.slug,v.variant,v.n,v.converted,(100*v.converted/v.n).toFixed(1)+'%']))+'<h3>Đơn theo khoảng ngày đã chọn</h3>'+table('Trang / nhánh|Đặt|Hoàn thành|Thu sau hoàn',x.ab.map(v=>[v.key,v.orders,v.done,money(v.net)]))
 map['Khách hàng']=`<h3>Giá trị mua trung bình tích lũy · ${money(x.ltv)}</h3><p>Toàn bộ lịch sử đơn hoàn thành, nhóm theo điện thoại.</p>`+table('Nhóm|Khách',Object.entries(x.segments))+(x.owner?table('Top 100 · SĐT|Ngày từ lần mua|Số lần|Giá trị',x.rfm.map(c=>[c.phone,c.r,c.f,money(c.m)])):'')
 if(x.owner)map['Tự động hóa']=`<p>${x.auto?'Đã cấu hình gửi qua email':'Gửi tự động đang tắt hoặc thiếu cấu hình'}. Chỉ gửi đến tài khoản đã xác minh và đăng ký nhận tin.</p>`+[['cart','Giỏ hàng bỏ quên',2],['after','Sau mua',48],['winback','Mời mua lại',720]].map(([k,l,v])=>{const f=x.flows.find(z=>z.kind===k)||{};return '<h3>'+l+' · '+(x.sent.find(s=>s.kind===k)?.n||0)+' đã xếp hàng</h3>'+form('flow',`<input type="hidden" name="kind" value="${k}">`+field('hours','Sau số giờ',f.hours||v,'number')+field('title','Tiêu đề email',f.title)+area('body','Nội dung',f.body)+tick(f.active),'Lưu quy tắc')}).join('')
 map['SEO & AI']=form('draft',pid(),'Soạn nháp')+'<output style="white-space:pre-line"></output>'+table('Sản phẩm|SEO cần kiểm tra',x.products.map(p=>[p.name,[!p.image?'Thiếu ảnh':'',!p.description?'Thiếu mô tả':p.description.length>160?'Mô tả dài':''].filter(Boolean).join(', ')||'Đã có ảnh và mô tả']))
 root.innerHTML=`<div class="bar"><small>${x.cached?'Bản lưu tối đa 60 giây':'Báo cáo'} · ${new Date(x.asOf).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})} (VN)</small><button data-live23>Lấy số mới</button></div><div class="bar">${Object.keys(map).map(k=>`<button data-key18="${k}">${k}</button>`).join('')}</div><div class="s17body"></div>`
 const open=k=>{focus=k;root.querySelector('.s17body').innerHTML=map[k];root.querySelectorAll('[data-key18]').forEach(b=>b.setAttribute('aria-pressed',String(k===b.dataset.key18)))}
 root.querySelectorAll('[data-key18]').forEach(b=>b.onclick=()=>open(b.dataset.key18))
 root.querySelector('[data-live23]').onclick=()=>render(true)
 open(focus)
 root.onsubmit=async e=>{
 e.preventDefault();const f=e.target,btn=f.querySelector('button'),v={...Object.fromEntries(new FormData(f)),action:f.dataset.growth}
 btn.disabled=true
 try{
 if(v.action==='link'){const q=new URLSearchParams({utm_source:v.source,utm_campaign:v.campaign,utm_medium:v.ref?'affiliate':'cpc'});if(v.ref)q.set('ref',v.ref);root.querySelector('output').textContent=x.base+v.route+'?'+q;return}
 if(v.action==='range')range={from:v.from,to:v.to}
 else if(v.action==='draft'){const r=await call(v);root.querySelector('output').textContent=(r.ai?'Nháp AI, cần duyệt':'Dữ liệu danh mục · AI chưa khả dụng')+'\n'+r.text;return}
 else{
 if(v.action==='cost')v.rows=v.lines.trim().split(/\r?\n/).map(line=>{const [day,source,campaign,n,...extra]=line.split('|').map(x=>x.trim());if(extra.length||!/^\d+$/.test(n))throw Error('Sai định dạng chi phí');return {day,source,campaign,amount:Number(n)}})
 await call(v)}
 await render(true);$('#msg').textContent='Đã cập nhật.'
 }catch(error){$('#msg').textContent=error.message}finally{btn.disabled=false}
 }
 }
 await render()
}
})()
