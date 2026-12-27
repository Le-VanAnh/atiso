(()=>{
const call=b=>api('/api/suite17',b),h=v=>esc(v??''),money=v=>vnd(Number(v||0))
let timer,session
window.watch17=()=>{
 if(session===T)return
 clearInterval(timer);session=T
 const btn=document.querySelector('#bell17')||document.createElement('button')
 btn.id='bell17';btn.textContent='Nhắc việc';btn.onclick=()=>{tab='suite17';show()}
 document.querySelector('.office-actions').prepend(btn)
 const ping=async()=>{if(!T||document.hidden)return
 const token=T
 try{const d=await call({alerts:true});if(token===T)btn.textContent='Nhắc việc · '+(d.notes.filter(n=>!n.seen).length+d.late.length)}catch{}}
 ping();timer=setInterval(ping,45000)
}
const field=(k,l,t='text',v='')=>`<label>${l}<input required name="${k}" type="${t}" value="${h(v)}" ${t==='number'?'min="0" step="1"':''}></label>`
const select=(k,l,rows,v)=>`<label>${l}<select name="${k}">${rows.map(([x,y])=>`<option value="${h(x)}" ${x===v?'selected':''}>${h(y)}</option>`).join('')}</select></label>`
const form=(a,body,label='Lưu')=>`<form data-act="${a}">${body}<button>${label}</button></form>`
const hidden=(k,v)=>`<input type="hidden" name="${k}" value="${h(v)}">`
const table=(heads,rows)=>rows.length?`<div class="scroll"><table><thead><tr>${heads.split('|').map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${h(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'<p>Chưa có dữ liệu.</p>'
window.suite17=async a=>{
 const root=document.createElement('div');root.className='suite17';a.replaceChildren(root)
 let month,focus='',d
 const metrics={lead:'Lead đã chốt',ticket:'Ticket đã đóng',task:'Việc hoàn tất'}
 const display=async()=>{
 root.textContent='Đang cập nhật…';d=await call({month});if(!root.isConnected)return
 month=d.month
 const worker=select('worker','Nhân viên',d.people.map(x=>[x.username,x.username]))
 const parts={}
 parts['Thông báo']=`<h3>Đến hạn xử lý</h3>${d.late.map(x=>`<p>#${x.id} · ${h(x.due.replace('T',' '))}</p>`).join('')||'Không có việc đến hạn.'}<h3>Hộp thư nội bộ</h3>${d.notes.map(x=>`<p>${x.seen?'':'● '}${h(x.body)} <small>· ${h(x.actor)} · ${x.created} UTC</small></p>`).join('')||'Chưa có tin.'}${d.notes.some(x=>!x.seen)?form('read',hidden('id',Math.max(...d.notes.map(x=>x.id))),'Đánh dấu đã đọc'):''}${d.boss?form('broadcast',worker+field('body','Thông báo'),'Gửi cho nhân viên'):''}`
 parts['KPI']=form('month',field('month','Tháng báo cáo','month',month),'Xem')+table('Nhân viên|Chỉ số|Thực hiện|Mục tiêu|Tỷ lệ|Đúng hạn / Có hạn',d.kpis.map(x=>[x.worker,metrics[x.metric],x.actual,x.goal||'—',x.goal?Math.round(x.actual*100/x.goal)+'%':'—',(x.timely||0)+' / '+x.timed]))+(d.boss?form('target',worker+select('metric','Chỉ số',Object.entries(metrics))+field('goal','Chỉ tiêu','number')+hidden('month',month),'Đặt chỉ tiêu'):'')
 if(d.crm)parts['CRM 360°']=form('profile',field('phone','Số điện thoại','tel'),'Mở hồ sơ')+'<div id="profile17"></div>'
 if(d.boss){
 const dealer=x=>form('dealer',field('name','Tên đại lý','text',x.name)+field('phone','Điện thoại','tel',x.phone)+field('level','Hạng','text',x.level)+field('contact','Đầu mối','text',x.contact)+select('uid','Liên kết CTV',[['','Chưa liên kết'],...d.partners.map(p=>[p.id,p.username])],x.uid)+`<label><input type="checkbox" name="active" ${x.active!==0?'checked':''}> Đang hợp tác</label>`+hidden('version',x.version||0))
 parts['Đại lý']=dealer({})+d.dealers.map(x=>`<details><summary>${h(x.name)} · ${h(x.level)} · ${x.orders} đơn · ${x.active?'Đang hợp tác':'Tạm ngưng'}</summary>${dealer(x)}</details>`).join('')
 }
 if(d.bills){
 const due=d.bills.filter(x=>x.balance>0)
 parts['Công nợ']=['Thu','Trả'].map(k=>`<h3>Phải ${k.toLowerCase()} · ${money(due.filter(x=>x.kind===k).reduce((s,x)=>s+x.balance,0))}</h3>`).join('')+form('bill',field('ref','Mã công nợ')+select('kind','Loại',[['Thu','Phải thu'],['Trả','Phải trả']])+field('party','Đối tác')+field('amount','Số tiền (đ)','number')+field('due','Đến hạn','date'),'Tạo khoản')+table('Mã|Loại|Đối tác|Hạn|Ban đầu|Còn lại|Trạng thái',d.bills.map(x=>[x.ref,x.kind,x.party,x.due,money(x.amount),money(x.balance),!x.balance?'Đã tất toán':x.due<d.day?'Quá hạn':'Đang mở']))+(due.length?form('collect',select('bill','Khoản cần ghi nhận',due.map(x=>[x.ref,x.kind+' · '+x.ref+' · '+x.party]))+field('ref','Mã chứng từ')+field('amount','Số tiền (đ)','number'),'Ghi nhận thu / chi'):'')+table('Chứng từ|Khoản|Số tiền|Người ghi|UTC',d.receipts.map(x=>[x.ref,x.bill,money(x.amount),x.actor,x.created]))
 }
 if(d.stock){
 const units=d.stock.flatMap(p=>[[p.id+'/0/'+p.stock,p.name+' · Tổng '+p.stock],...d.lots.filter(l=>l.pid===p.id).map(l=>[p.id+'/'+l.id+'/'+l.remaining,p.name+' · Lô '+l.label+' · '+l.remaining])])
 parts['Kiểm kê']=form('count',select('unit','Sản phẩm / lô',units)+field('actual','Đếm thực tế','number')+field('reason','Lý do'),'Lập phiếu')+d.counts.map(x=>`<article><b>#${x.id} · ${h(x.name)} · ${x.lot?'Lô #'+x.lot:'Tổng kho'}</b><p>${x.base} → ${x.actual} (chênh ${x.actual-x.base}) · ${h(x.reason)} · ${h(x.actor)} · ${x.state}</p>${d.boss&&x.state==='Chờ duyệt'?form('review',hidden('id',x.id)+select('approve','Xử lý',[['','Chọn thao tác'],['yes','Duyệt điều chỉnh'],['no','Từ chối']]),'Xác nhận'):''}</article>`).join('')
 }
 if(d.pack)parts['Đóng gói']=d.pack.map(x=>`<details><summary>${h(x.code)} · ${h(x.status)} ${h(x.actor)}</summary>${x.status==='Chờ lấy hàng'?'Chờ bàn giao':form('pack',hidden('code',x.code)+JSON.parse(x.items).map(i=>field('qty'+i.id,h(i.name)+' × '+i.qty,'number')).join(''),'Xác nhận đủ hàng')}</details>`).join('')||'Không có đơn cần đóng gói.'
 root.innerHTML=`<div class="bar">${Object.keys(parts).map(k=>`<button data-section="${k}">${k}</button>`).join('')}</div><div class="s17body"></div>`
 const switchTo=k=>{focus=k;root.querySelector('.s17body').innerHTML=parts[k];root.querySelectorAll('[data-section]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.section===k)))}
 root.querySelectorAll('[data-section]').forEach(el=>el.onclick=()=>switchTo(el.dataset.section))
 switchTo(focus||'Thông báo')
 }
 async function profile(phone){
 const x=await call({action:'profile',phone}),p=x.profile
 root.querySelector('#profile17').innerHTML=`<h3>${h(p.name||x.member?.name||phone)} · ${x.group}</h3><p>${x.n} đơn hoàn thành · ${money(x.net)} sau hoàn tiền · ${x.days==null?'Chưa mua':x.days+' ngày từ lần mua gần nhất'}</p><p>${h(p.tag)} · ${h(p.channel)} · ${h(x.note)}</p>`+(d.boss?form('saveProfile',hidden('phone',phone)+hidden('version',p.version)+field('name','Khách hàng','text',p.name||x.member?.name)+field('tag','Nhãn','text',p.tag)+field('channel','Kênh liên hệ','text',p.channel)):'')+table('Đơn|Trạng thái|Sản phẩm|Nguồn|Chiến dịch|CTV|Giá trị',x.orders.map(o=>[o.code,o.status,JSON.parse(o.items).map(i=>i.name+' × '+i.qty).join(', '),o.source,o.campaign,o.agent,money(o.total)]))+table('Đổi trả|Loại|Trạng thái',x.cases.map(c=>[c.code,c.kind,c.state]))+table('UTC|Hồ sơ|Người xử lý|Trạng thái|Ghi chú',x.history.map(r=>[r.at,r.title,r.actor,r.stage,r.note]))
 }
 root.onsubmit=async e=>{
 e.preventDefault();const f=e.target,v={...Object.fromEntries(new FormData(f)),action:f.dataset.act},btn=f.querySelector('button')
 if(btn.disabled)return
 btn.disabled=true
 try{
 if(v.action==='month')month=v.month
 else if(v.action==='profile')return await profile(v.phone)
 else{
 if(v.action==='count')[v.pid,v.lot,v.base]=v.unit.split('/')
 if(v.action==='review'){if(!v.approve)return;v.approve=v.approve==='yes'}
 if(v.action==='pack')v.qty=Object.fromEntries(Object.entries(v).filter(([k])=>k.startsWith('qty')).map(([k,n])=>[k.slice(3),n]))
 await call(v)
 if(v.action==='saveProfile')return await profile(v.phone)
 }
 await display()
 }finally{btn.disabled=false}
 }
 await display()
}
})()
