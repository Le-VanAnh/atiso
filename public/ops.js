(()=>{
 const post=(name,b={})=>api('/api/v15/'+name,b)
 const h=x=>esc(x??''),money=x=>vnd(Number(x||0)),boss=()=>D.me.role==='owner'
 const field=(key,name,val='',type='text')=>`<label>${name}<input name="${key}" value="${h(val)}" type="${type}" ${type==='number'?'min="0"':''}></label>`
 const num=(k,l,v)=>field(k,l,v,'number'),date=(k,l,v)=>field(k,l,v,'date')
 const tick=(k,l,v)=>`<label><input type="checkbox" name="${k}" ${v?'checked':''}> ${l}</label>`
 const area=(k,l,v)=>`<label>${l}<textarea name="${k}" rows="4">${h(v)}</textarea></label>`
 const select=(k,l,a)=>`<label>${l}<select name="${k}">${a.map(x=>`<option value="${h(x[0])}">${h(x[1])}</option>`).join('')}</select></label>`
 const form=(k,s,l='Lưu')=>`<form class="op" data-op="${k}">${s}<button>${l}</button></form>`
 const pick=(k='id')=>select(k,'Mặt hàng',D.products.map(p=>[p.id,p.sku+' · '+p.name]))
 const code=field('code','Mã đơn'),ref=field('reference','Mã đối soát'),amount=num('amount','Số tiền ₫')
 const row=(title,content)=>`<details><summary>${h(title)}</summary>${content}</details>`
 const table=(names,rows)=>rows.length?`<div class="scroll15"><table><thead><tr>${names.split('|').map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(x=>'<td>'+h(x)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`:'<p>Chưa có dữ liệu.</p>'
 const now=()=>new Date(Date.now()+25200000).toISOString().slice(0,10)
 let range={}
 const promo=p=>date('start','Từ ngày',p.dealFrom)+date('stop','Đến hết ngày',p.dealTo)
 async function view(t){
 if(t==='lots'){
 const lots=await post('lots')
 return '<h2>Kho theo lô</h2><p>Nhập lô sẽ cộng tồn. Khi bán, ưu tiên lô gần hết hạn. Hàng quá hạn tự ngừng bán.</p>'+form('lot',pick()+field('label','Mã lô')+date('made','Sản xuất')+date('expiry','Hạn dùng')+num('qty','Số lượng')+num('cost','Giá vốn / đơn vị'),'Nhập lô')+
 table('Lô|SKU|Ngày sản xuất|Hạn dùng|Còn|Giá vốn|Cảnh báo',lots.map(x=>[x.label,x.sku,x.made,x.expiry,x.remaining,money(x.cost),!x.remaining?'Đã hết':x.expiry<now()?'Quá hạn':Date.parse(x.expiry)-Date.parse(now())<=30*864e5?'≤ 30 ngày':'']))+
 (lots.length?form('lotOut',select('id','Lô',lots.filter(x=>x.remaining).map(x=>[x.id,x.sku+' / '+x.label]))+num('qty','Xuất')+field('reason','Lý do'),'Xuất khỏi kho'):'')
 }
 if(t==='sku')return '<h2>Biến thể & giá bán</h2><p>Mỗi sản phẩm có kho riêng. Điền cùng tên nhóm để khách chọn quy cách trên một trang. Để giá ưu đãi bằng 0 để tắt.</p>'+D.products.map(p=>row(p.sku+' · '+p.name+' · '+money(p.price),form('edit',field('id','',p.id,'hidden')+field('sku','SKU',p.sku)+field('family','Nhóm',p.family)+field('variant','Tên biến thể',p.variant)+num('cost','Giá vốn ngoài lô',p.cost)+num('sale','Giá ưu đãi',p.sale)+promo(p)))).join('')+row('Sửa nhiều dòng từ Excel','<p>Dán dữ liệu phân cách bằng tab, giữ đúng thứ tự cột. Tối đa 300 dòng.</p>'+form('import',area('tsv','ID · SKU · Nhóm · Biến thể · Vốn · Ưu đãi · Từ · Đến',D.products.map(p=>[p.id,p.sku,p.family,p.variant,p.cost,p.sale,p.dealFrom,p.dealTo].join('\t')).join('\n')),'Cập nhật đồng loạt'))
 if(t==='cases'){
 const cases=await post('cases')
 return '<h2>Đổi trả nguyên đơn</h2>'+form('case',code+select('kind','Nhu cầu',[['Đổi','Đổi'],['Trả','Trả']])+field('reason','Lý do'),'Tiếp nhận')+cases.map(c=>{
 const actions={'Chờ duyệt':['Đồng ý','Từ chối'],'Đồng ý':['Đã nhận hàng'],'Đã nhận hàng':['Đã xử lý']}[c.state]
 return row(c.code+' · '+c.kind+' · '+c.state,`<p>${h(c.reason)} · ${h(c.note)} · Đã hoàn ${money(c.refunded)} / ${money(c.total)} · ${c.restock?'Đã nhập lại':'Chưa nhập lại'}</p>`+(actions&&boss()?form('decision',field('code','',c.code,'hidden')+select('state','Chuyển bước',actions.map(x=>[x,x]))+field('note','Ghi chú cho khách')+(c.state==='Đồng ý'?tick('restock','Đã kiểm tra, nhập lại toàn bộ kho'):'') ):''))
 }).join('')
 }
 if(t==='stats15'){
 const x=await post('metrics',range),net=x.gross-x.refunds
 return '<h2>Kết quả kinh doanh</h2>'+form('range',date('from','Từ ngày',x.from)+date('to','Đến ngày',x.to),'Xem báo cáo')+'<div class="stats">'+Object.entries({'Phiên đồng ý đo':x.visits,'Khách theo SĐT':x.buyers,'Đơn':x.orders,'Hoàn thành':x.done,'Đã hủy':x.cancelled,'Đổi trả':x.returns,'Chờ COD':x.cod,'Thu sau hoàn':money(net),'Vốn đã nhập':money(x.costs),'Phí thực tế':money(x.fees),'Chi quảng cáo':money(x.spend),'Còn lại tạm tính':money(net-x.costs-x.fees-x.spend)}).map(([k,v])=>`<div>${k}<h3>${v}</h3></div>`).join('')+'</div><p>Theo ngày đặt. Thu gồm phí ship khách trả cho đơn hoàn thành. Chưa tính thuế, lương, chi phí thiếu dữ liệu hay điều chỉnh vốn hàng trả.</p><h3>Hiệu quả chiến dịch</h3>'+table('Nguồn|Chiến dịch|Đơn|Xong|Thu sau hoàn|Chi|ROAS',x.channels.map(c=>[c.source,c.campaign,c.n||0,c.done||0,money(c.net),money(c.cost),c.cost?(c.net/c.cost).toFixed(2):'—']))+form('spend',date('day','Ngày',now())+field('source','utm_source')+field('campaign','utm_campaign')+amount,'Lưu tổng chi ngày')+'<button id="export15">Xuất mã nhấp của đơn hoàn thành</button><h3>Phân công</h3>'+table('Nhân sự|Đơn|Xong',x.staff.map(s=>[s.worker||'Chưa giao',s.n,s.done]))
 }
 const x=await post('manage')
 if(t==='finance')return '<h2>Đối soát thu hộ</h2>'+table('Mã|Tổng thu|Hãng|Vận đơn',x.cod.map(c=>[c.code,money(c.total),c.carrier,c.tracking]))+form('reconcile',code+amount+ref+num('freight','Phí thực tế'),'Xác nhận COD')+form('fee',code+num('freight','Phí hãng vận chuyển'),'Sửa phí')+'<h3>Hoàn tiền</h3><p>Chỉ ghi sổ sau khi đã hoàn tiền ngoài hệ thống.</p>'+form('refund',code+amount+ref,'Ghi nhận hoàn')+table('Đơn|Số tiền|Giao dịch|Người ghi',x.refunds.map(r=>[r.code,money(r.amount),r.reference,r.actor]))+'<h3>Giao dịch cổng thanh toán</h3>'+table('Cổng|Mã|Đơn|Tiền|Kết quả',x.receipts.map(r=>[r.provider,r.reference,r.code,money(r.amount),r.state]))
 const q=await post('mail/queue')
 return '<h2>Chiến dịch & ưu đãi</h2><h3>Trang đích</h3>'+[{},...x.pages].map(p=>row(p.title||'Thêm trang', (p.slug?`<a href="/?landing=${p.slug}" target="_blank">/?landing=${p.slug}</a>`:'')+form('page',field('slug','Đường dẫn ngắn',p.slug)+field('title','Tiêu đề',p.title)+area('body','Thông điệp',p.body)+field('image','URL ảnh',p.image)+num('pid','ID sản phẩm',p.pid)+tick('active','Xuất bản',p.active)))).join('')+'<h3>Điều kiện mã đã tạo</h3>'+form('offer',field('voucher','Mã giảm giá')+promo({})+field('sku','Giỏ có SKU')+field('email','Tài khoản email')+tick('free','Miễn phí giao hàng'))+table('Mã|Từ|Đến|SKU|Email|Free ship',x.offers.map(o=>[o.code,o.start,o.stop,o.sku,o.email,o.free?'Có':'']))+'<h3>Giỏ chờ trên 1 giờ</h3>'+table('Khách|ID và số lượng|Cập nhật UTC',x.abandoned.map(a=>[a.email,a.cart,a.updated]))+'<h3>Thư & SMS</h3><p>Email '+(q.ready?'đã cấu hình':'chưa bật')+' · SMS '+(q.sms?'đã cấu hình':'chưa bật')+'</p>'+(q.ready?form('mail/send',field('title','Chủ đề')+area('body','Nội dung')+tick('confirm','Gửi thật đến toàn bộ người đăng ký nhận tin'),'Xếp lịch gửi ngay'):'')+table('Loại|Chủ đề|Trạng thái|Số lần',q.rows.map(r=>[r.kind,r.title,r.state,r.tries]))
 }
 window.opsView=async(t,a)=>{a.textContent='Đang tải…';try{const html=await view(t);if(tab===t)a.innerHTML=html}catch(e){if(tab===t)a.textContent=e.message}}

 window.bulk15=()=>`<div class="bar"><label><input type="checkbox" id="all15"> Cả trang</label><input data-f="worker" value="${h(F.worker)}" placeholder="Lọc theo tài khoản xử lý"><span id="work15"></span></div>`+
 form('batch',select('action','Thao tác',['assign','Đã xác nhận','Đang đóng gói','Chờ lấy hàng','Đang giao','Hoàn thành','print'].map(k=>[k,k==='assign'?(boss()?'Phân công':'Nhận đơn'):k==='print'?'In phiếu':k]))+(boss()?'<label>Giao cho<select name="worker" id="people15"></select></label>':''),'Áp dụng')
 window.work15=()=>post('work').then(d=>{if($('#work15'))$('#work15').textContent=d.overdue+' đơn mới hoặc đã xác nhận quá 24 giờ';if($('#people15'))$('#people15').innerHTML=d.people.map(x=>`<option>${h(x.username)}</option>`).join('')}).catch(()=>{})
 document.addEventListener('change',e=>{if(e.target.id==='all15')document.querySelectorAll('[data-row15]').forEach(x=>x.checked=e.target.checked)})
 document.addEventListener('click',async e=>{
 if(e.target.id==='export15'){
 const rows=await post('conversions',range)
 if(!rows.length)return alert('Chưa có đơn hoàn thành kèm mã nhấp trong khoảng này.')
 const quote=x=>'"'+String(x).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"'
 const csv=[Object.keys(rows[0]),...rows.map(r=>Object.values(r))].map(r=>r.map(quote).join(',')).join('\r\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}))
 a.download='clicks.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);return
 }
 const x=e.target.dataset.history15
 if(!x)return
 const d=await post('history',{code:x})
 e.target.nextElementSibling.innerHTML=table('Giờ UTC|Người xử lý|Sự kiện',d.events.map(r=>[r.at,r.actor,r.event]))+table('Lô|Hạn|Đã lấy',d.lots.map(r=>[r.label,r.expiry,r.qty]))+form('memo',field('code','',x,'hidden')+field('note','Ghi chú nội bộ'),'Ghi chú')
 })
 document.addEventListener('submit',async e=>{
 const f=e.target,k=f.dataset.op
 if(!k)return
 e.preventDefault()
 const btn=f.querySelector('button'),b=Object.fromEntries(new FormData(f))
 if(k==='case'){
  f.querySelectorAll('.err24').forEach(x=>x.remove())
  let first
  for(const [name,label] of [['code','Nhập mã đơn hàng.'],['reason','Nhập lý do đổi trả.']]){
   const field=f.elements[name]
   field.removeAttribute('aria-invalid')
   if(!b[name].trim()){
    const msg=document.createElement('small');msg.className='err24';msg.setAttribute('role','alert');msg.style.color='#765064';msg.textContent=label
    field.after(msg);field.setAttribute('aria-invalid','true');first??=field
   }
  }
  if(first){first.focus();return}
 }
 if(btn.disabled)return
 btn.disabled=true
 try{
 if(k==='batch'){
 const rows=Array.from(document.querySelectorAll('[data-row15]:checked'),x=>D.orders.find(o=>o.id==x.dataset.row15))
 if(!rows.length)throw Error('Chọn đơn trên trang trước.')
 if(b.action==='print'){
 $('#slip').innerHTML=rows.map(o=>`<div style="break-after:page"><h2>Hoàng An · ${o.code}</h2><p>${h(o.name)} · ${h(o.phone)}<br>${h(o.address)}</p>${table('SKU|Sản phẩm|SL',JSON.parse(o.items).map(i=>[i.sku,i.name,i.qty]))}<p>Thu hộ ${money(o.payment==='COD'&&!o.paid?o.total:0)}</p></div>`).join('');print();return
 }
 if(!confirm('Áp dụng cho '+rows.length+' đơn?'))return
 b.rows=rows.map(o=>({id:o.id,before:o.status}))
 }
 if(k==='import')b.rows=b.tsv.split(/\r?\n/).filter(Boolean).map(r=>Object.fromEntries('id sku family variant cost sale start stop'.split(' ').map((key,i)=>[key,r.split('\t')[i]||''])))
 if(k==='mail/send'&&!confirm('Xác nhận gửi email thật?'))return
 if(k==='range'){range=b;show();return}
 const r=await post(k,b)
 await load()
 const bad=Array.isArray(r)?r.filter(x=>x.error):[]
 if(bad.length)alert(bad.map(x=>'#'+x.id+' '+x.error).join('\n'))
 else $('#msg').textContent='Đã lưu thay đổi.'
 }catch(err){$('#msg').textContent=err.message;$('#msg').scrollIntoView({block:'center'})}finally{btn.disabled=false}
 })
})()
