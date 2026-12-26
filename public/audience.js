function audience(t,box){
 const host=document.createElement('div');box.append(host)
 const at=k=>host.querySelector(k),send=(p,b={})=>api('/api/m/admin/'+p,b)
 if(t==='members'){
 host.innerHTML='<h2>Khách hàng & hồ sơ CTV</h2><p id="pending"></p><form id="filter" class="line"><input placeholder="Tên, email, số điện thoại" name="q"><select name="state"><option value="">Tất cả tài khoản</option><option value="pending">Chờ duyệt</option><option value="approved">Đã duyệt</option><option value="rejected">Từ chối</option></select><button>Tìm</button></form><div id="people"></div>'
 let page=0
 async function draw(){
 const d=await send('list',{page,...Object.fromEntries(new FormData(at('#filter')))})
 at('#pending').textContent=d.pending+' hồ sơ đang chờ duyệt'
 at('#people').innerHTML=d.rows.slice(0,30).map(m=>`<details><summary>${esc(m.name)} · ${esc(m.email)} · ${!m.active?'Đã khóa':({pending:'Chờ duyệt',approved:m.partnerActive?'CTV':'CTV tạm khóa',rejected:'Từ chối'})[m.state]||'Khách'}</summary><p>${esc(m.phone)} · ${esc(m.username||'')}</p><p class="pre">${[m.channel,m.profile,m.message,m.note,m.reviewer].filter(Boolean).map(esc).join('<br>')}</p>${m.active&&m.state==='pending'?`<textarea maxlength="400" placeholder="Ghi chú xét duyệt"></textarea><button data-id="${m.id}" data-state="approved">Duyệt CTV</button> <button data-id="${m.id}" data-state="rejected">Từ chối</button> `:''}<button data-id="${m.id}" data-lock="${m.active}">${m.active?'Khóa tài khoản':'Mở tài khoản'}</button></details>`).join('')||'Chưa có dữ liệu.'
 at('#people').insertAdjacentHTML('beforeend',`${page?'<button data-move="-1">Trước</button>':''}${d.rows.length>30?'<button data-move="1">Sau</button>':''}`)
 }
 at('#filter').onsubmit=e=>{e.preventDefault();page=0;draw()}
 at('#people').onclick=async e=>{
 const {move,id,state,lock}=e.target.dataset
 if(move){page+=Number(move);return draw()}
 if(!id||!confirm(e.target.textContent+'?'))return
 if(state)await send('review',{id,state,note:e.target.closest('details').querySelector('textarea').value})
 else await send('lock',{id,active:lock==='0'})
 await load()
 }
 draw()
 }else{
 host.innerHTML='<h2>Nguồn đơn hàng</h2><form class="line" id="period"><label>Từ ngày<input name="from" type="date"></label><label>Đến ngày<input name="to" type="date"></label><button>Xem báo cáo</button></form><div id="metrics"></div><h3>Tạo link chiến dịch</h3><form id="builder"><label>CTV<select id="links" name="ref"></select></label><label> Nguồn<input name="utm_source" placeholder="facebook, google, tiktok"></label><label>Kênh<input name="utm_medium" placeholder="cpc, affiliate"></label><label>Chiến dịch<input name="utm_campaign"></label><label>Nội dung<input name="utm_content"></label><button>Tạo link</button><textarea id="url" readonly></textarea></form>'
 async function report(){
 const d=await send('sources',Object.fromEntries(new FormData(at('#period'))))
 at('#metrics').innerHTML='<p>Doanh thu tính theo đơn hoàn thành, gồm phí giao. Dữ liệu theo ngày đặt.</p><div class="scroll"><table><tr>'+['Nguồn','Kênh','Chiến dịch','Nội dung','Loại','CTV','Đơn','Xong','Hủy','Doanh thu'].map(x=>'<th>'+x+'</th>').join('')+'</tr>'+d.rows.map(r=>'<tr>'+[r.source||'Chưa ghi',r.medium,r.campaign,r.creative,r.entry,r.partner,r.n,r.done,r.cancelled,vnd(r.revenue)].map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</table></div>'
 at('#links').innerHTML='<option value="">Không gắn CTV</option>'+d.links.map(p=>`<option value="${p.ref}">${esc(p.username)} · ${esc(p.name)}</option>`).join('')
 }
 at('#period').onsubmit=e=>{e.preventDefault();report()}
 at('#builder').onsubmit=e=>{e.preventDefault();const u=new URL('/',location.origin);for(const [k,v] of new FormData(e.target))if(v.trim())u.searchParams.set(k,v.trim());at('#url').value=u.href;at('#url').select()}
 report()
 }
}
document.addEventListener('input',e=>{
 if(!['teamFilter','teamSearch'].includes(e.target.id))return
 const q=document.querySelector('#teamSearch').value.toLowerCase().trim(),role=document.querySelector('#teamFilter').value
 document.querySelectorAll('.teamRow').forEach(el=>{el.hidden=!!el.dataset.role&&(!el.dataset.key.toLowerCase().includes(q)||!!role&&role!==el.dataset.role)})
})
