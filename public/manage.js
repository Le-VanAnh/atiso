(()=>{
 const manage=b=>api('/api/v7/manage',b),data=()=>api('/api/v7/data',{tab})
 const owner=()=>D.me.role==='owner'
 const input=(k,label,value='',type='text')=>`<label>${label}<input required name="${k}" type="${type}" value="${esc(value)}"></label>`
 const form=(action,id,content,label='Lưu')=>`<form class="extra" data-action="${action}" data-key="${id}">${content}<button>${label}</button></form>`
 const table=(heads,rows)=>`<div class="scroll"><table><thead><tr>${heads.split('|').map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(c=>'<td>'+esc(c)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
 window.orderTools=o=>`<div class="tools"><p>${o.paid?'Đã thanh toán · '+esc(o.paid):'Chưa đối soát'} · ${esc(o.carrier)} ${esc(o.tracking)} ${esc(o.delivery)} ${esc(o.booking)}</p>${o.status==='Đã hủy'?'':[
 owner()&&!o.paid&&o.payment!=='COD'?form('paid',o.id,'','Xác nhận đã thu tiền'):'',
 form('track',o.id,input('carrier','Đơn vị giao hàng',o.carrier||'GHN')+input('tracking','Mã vận đơn',o.tracking),'Lưu vận đơn'),
 owner()&&o.booking?form('unlock',o.id,'','Đã kiểm tra GHN, không có vận đơn'):'',
 o.tracking&&o.carrier==='GHN'?form('sync',o.id,'','Đồng bộ GHN'):'',
 owner()&&!o.tracking&&['Đã xác nhận','Đang đóng gói','Chờ lấy hàng'].includes(o.status)&&!o.booking?`<details><summary>Tạo vận đơn GHN</summary>${form('book',o.id,input('weight','Khối lượng (g)','','number')+input('length','Dài (cm)','','number')+input('width','Rộng (cm)','','number')+input('height','Cao (cm)','','number'),'Gửi sang GHN')}</details>`:''
 ].join('')}</div>`
 const render=(t,a,x)=>{
 if(t==='stock')a.innerHTML='<h2>Nhập xuất kho</h2>'+form('stock','',`<select name="id">${D.products.map(p=>`<option value="${p.id}">${esc(p.name)} · tồn ${p.stock}</option>`).join('')}</select>`+input('delta','Thay đổi (+ nhập, − xuất)','','number')+input('reason','Lý do'),'Ghi nhận')+'<h3>1.000 biến động gần nhất</h3>'+table('Thời gian (UTC)|Sản phẩm|Thay đổi|Còn lại|Nội dung',x.moves.map(m=>[m.at,m.name,m.delta,m.balance,m.reason]))
 if(t==='crm'){
 a.innerHTML='<h2>Khách hàng</h2><input id="find" placeholder="Tên hoặc số điện thoại"><div id="clients"></div>'
 let page=0,request=0,timer
 const body=$('#clients')
 async function clients(rows){
 const n=++request
 rows=rows||await api('/api/v7/clients',{q:$('#find').value,page})
 if(n!==request||!body.isConnected)return
 body.innerHTML=rows.slice(0,50).map(c=>`<details data-phone="${esc(c.phone)}"><summary>${esc(c.name)} · ${esc(c.phone)} · ${c.count} đơn · ${vnd(c.spent)}</summary><div></div>${form('note',esc(c.phone),`<textarea placeholder="Ghi chú nội bộ" name="note">${esc(c.note)}</textarea>`)}</details>`).join('')||'Chưa có khách phù hợp.'
 const more=(txt,num)=>{const btn=document.createElement('button');btn.textContent=txt;btn.onclick=()=>{page+=num;clients()};body.append(btn)}
 if(page)more('Trước',-1)
 if(rows.length>50)more('Sau',1)
 body.querySelectorAll('details').forEach(el=>el.ontoggle=async()=>{
 if(!el.open)return
 const dest=el.querySelector('div');dest.textContent=''
 const link=document.createElement('button');link.textContent='Việc & chăm sóc';link.onclick=()=>{window.customer17=el.dataset.phone;tab='work17';show()};dest.append(link)
 async function read(page){
 const list=await api('/api/v7/history',{phone:el.dataset.phone,page})
 dest.insertAdjacentHTML('beforeend',list.slice(0,50).map(o=>day(o)+' · '+esc(o.code)+' · '+esc(o.status)+' · '+vnd(o.total)+'<br>').join(''))
 if(list.length>50){const btn=document.createElement('button');btn.textContent='Thêm đơn cũ';btn.onclick=()=>{btn.remove();read(page+1)};dest.append(btn)}
 }
 await read(0)
 })
 }
 $('#find').oninput=()=>{clearTimeout(timer);page=0;timer=setTimeout(()=>clients(),250)};clients(x.crm)
 }
 if(t==='inbox'){
 a.innerHTML='<h2>Hộp thư</h2><p>500 tin gần nhất · tự cập nhật</p><div id="threads"></div>'
 const display=chats=>{
 const node=$('#threads')
 if(!node)return
 for(const room of new Set(chats.map(c=>c.room))){
 let card=document.getElementById('t'+room)
 if(!card){node.insertAdjacentHTML('afterbegin',`<details id="t${room}"><summary></summary><div class="pre"></div>${form('reply',room,input('body','Phản hồi'),'Gửi')}</details>`);card=document.getElementById('t'+room)}
 const group=chats.filter(c=>c.room===room),last=group.at(-1)
 card.querySelector('summary').textContent=room.slice(-6)+' · '+last.sender+' · '+last.body.slice(0,60)
 card.querySelector('div').textContent=group.map(c=>c.sender+' · '+c.body).join('\n')
 }}
 display(x.chats)
 const node=$('#threads'),timer=setInterval(async()=>{if(!node.isConnected)return clearInterval(timer);if(!document.hidden)try{display(await api('/api/v7/messages',{}))}catch{clearInterval(timer)}},5000)
 }
 if(t==='editor')a.innerHTML=!owner()?'Chỉ chủ cửa hàng được duyệt.':'<h2>Bài viết</h2>'+[{},...x.posts].map(p=>`<details><summary>${esc(p.title||'Viết bài mới')}</summary>${form('post',p.id||'',input('title','Tiêu đề',p.title)+`${blocks251(p)}<label><input type="checkbox" name="visible" ${p.visible?'checked':''}> Công khai</label>`)}</details>`).join('')+'<h2>Đánh giá</h2>'+x.reviews.map(r=>form('moderate',r.product,`<input type="hidden" name="code" value="${r.code}"><p>${r.code} · ${r.stars} sao · ${esc(r.body)}</p><h3>Phản hồi của cửa hàng</h3>${blocks251(r,true)}<label><input type="checkbox" name="visible" ${r.visible?'checked':''}> Hiển thị</label>`)).join('')
 if(t==='services')a.innerHTML=`<h2>Kết nối</h2><p>GHN · ${x.ghn} / SePay · ${x.sepay?'Có khóa':'Chưa cấu hình'} / AI · ${x.ai?'Có khóa':'Trả lời theo danh mục'}</p>`+(owner()?'<h3>Đối soát SePay</h3>'+table('Giao dịch|Mã đơn|Số tiền|Kết quả',x.transfers.map(r=>[r.ref,r.code,vnd(r.amount),r.result]))+'<h3>Sao lưu cơ sở dữ liệu</h3>'+form('backup','','','Sao lưu ngay')+'<p>data/backups · giữ 14 bản</p>'+x.backups.map(esc).join('<br>')+'<h3>Đăng ký nhận tin</h3>'+table('Email|Ngày (UTC)',x.emails.map(e=>[e.email,e.at])):'')
 }
 let seq=0
 window.v7tab=(t,a)=>{
 const n=++seq
 document.querySelectorAll('[data-tab="brand25"],[data-tab="content"],[data-tab="logs"],[data-tab="editor"],[data-tab="documents"],[data-tab="members"],[data-tab="sources"]').forEach(b=>b.hidden=!owner())
 document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===t))
 document.querySelectorAll('[data-tab="finance"],[data-tab="sku"],[data-tab="stats15"],[data-tab="campaigns"]').forEach(b=>b.hidden=!owner())
 if(D.tabs)document.querySelectorAll('[data-tab]').forEach(b=>b.hidden=!D.tabs.includes(b.dataset.tab))
 if(D.me.role==="staff")document.querySelector("[data-tab=documents]").hidden=false
 if(t==='ops19'){window.admin19(a);return true}
 if(t==='growth18'){window.admin18(a);return true}
 if(t==='suite17'){window.suite17(a);return true}
 if(t==='work17'){window.work17(a);return true}
 if(['lots','cases','finance','sku','stats15','campaigns'].includes(t)){window.opsView(t,a);return true}
 if(['members','sources'].includes(t)){a.replaceChildren();if(owner())audience(t,a);return true}
 if(t==="brand25"){if(owner())office25(a).catch(e=>a.textContent=e.message);return true}
 if(t==="documents"){a.innerHTML="<div id=vault25></div><div id=old25></div>";library25(a.firstChild,T,owner());if(owner())documentsView(a.lastChild,T,true);return true}
 if(!['stock','crm','editor','services','inbox'].includes(t))return false
 a.textContent='Đang tải…';data().then(x=>{if(seq===n)render(t,a,x);if(t==='editor'&&window.saved251){$('#msg').textContent='Đã lưu.';window.saved251=false}}).catch(e=>a.textContent=e.message);return true
 }
 document.addEventListener('submit',async e=>{
 const f=e.target;if(!f.matches('.extra'))return;e.preventDefault()
 const {action,key}=f.dataset,btn=f.querySelector('button:not([type=button])')
 if(btn.disabled)return
 if(['book','paid','track','unlock'].includes(action)&&!confirm(action==='book'?'Gửi địa chỉ và tạo vận đơn GHN? Chế độ thật có thể phát sinh phí.':'Đã kiểm tra thông tin đơn hàng?'))return
 btn.disabled=true
 try{await manage({action,id:key,phone:key,room:key,...serialize251(f)})
 if(action==='moderate'||action==='post')window.saved251=true
 if(action==='reply')f.reset();else await load()
 $('#msg').textContent='Đã lưu.'
 }catch(err){$('#msg').textContent=err.message}finally{btn.disabled=false}
 })
})()
