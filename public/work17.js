(()=>{
 const names={task:'Công việc',lead:'Khách tiềm năng',ticket:'Yêu cầu hỗ trợ'}
 const option=(v,l,current)=>`<option value="${esc(v)}" ${v===current?'selected':''}>${esc(l)}</option>`
 const call=b=>api('/api/work17',b)
 window.work17=async a=>{
 const root=document.createElement('div');root.className='desk17';a.replaceChildren(root)
 let filters={page:0,filter:window.customer17?'':'open',q:window.customer17||''},data,seq=0
 const phone=window.customer17||'';delete window.customer17
 const options=(items,v)=>items.map(x=>option(x,x,v)).join('')
 const team=v=>data.people.map(x=>option(x.username,(x.name||x.username)+' · '+x.username,v)).join('')
 const count=k=>data.stats.reduce((n,x)=>n+x[k],0)
 async function list(){
 const turn=++seq
 root.textContent='Đang tải…'
 data=await call(filters)
 if(turn!==seq||!root.isConnected)return
 root.innerHTML=`<div class="bar">${data.kinds.map(k=>`<button data-new="${k}"><svg class="ico251" aria-hidden="true"><use href="/icons251.svg#plus"></use></svg> ${names[k]}</button>`).join('')}</div>
 <form class="filters17"><input name="q" aria-label="Tìm hồ sơ" placeholder="Tên, số điện thoại…" value="${esc(filters.q||'')}"><select name="kind" aria-label="Loại"><option value="">Mọi loại</option>${data.kinds.map(k=>option(k,names[k],filters.kind)).join('')}</select>
 <select name="worker" aria-label="Người phụ trách"><option value="">Người phụ trách</option>${team(filters.worker)}</select>
 <select name="filter" aria-label="Tiến độ">${option('open','Đang mở',filters.filter)+option('late','Quá hạn',filters.filter)+option('done','Đã kết thúc',filters.filter)+option('','Tất cả',filters.filter)}</select><button>Lọc</button></form>
 <p><b>${count('n')} kết quả</b> · ${count('late')} quá hạn · ${count('finished')} đã kết thúc</p>
 <div class="jobs17">${data.rows.map(r=>`<button data-edit="${r.id}"><small>${names[r.kind]} · #${r.id} · ${esc(r.worker)}</small><strong>${esc(r.title)}</strong>${esc(r.phone)}<span>${esc(r.stage)} · Ưu tiên ${esc(r.priority.toLowerCase())}</span><time class="${r.due&&r.due<data.now&&!data.closed.includes(r.stage)?'late17':''}">${r.due?esc(r.due.replace('T',' ')):'Chưa có hạn'}</time></button>`).join('')||'<p>Không có hồ sơ phù hợp.</p>'}</div>
 <div class="bar">${filters.page?'<button data-page17="-1">Trước</button>':''}${count('n')>(filters.page+1)*40?'<button data-page17="1">Sau</button>':''}</div>
 <details><summary>Tiến độ theo người phụ trách</summary>${data.stats.map(x=>`<p>${esc(x.worker)} · ${x.n} hồ sơ · ${x.finished} kết thúc · ${x.late} quá hạn</p>`).join('')}</details>
 ${data.summary.length?`<details><summary>Doanh thu theo nguồn · 30 ngày</summary>${data.summary.map(x=>`<p>${esc(x.channel)} · ${x.n} đơn · Hoàn thành sau hoàn tiền ${vnd(x.net)} · COD chưa đối soát ${vnd(x.cod)}</p>`).join('')}</details>`:''}`
 if(filters.kind&&data.rows.length){
 const board=root.querySelector('.jobs17'),cards=Array.from(board.children)
 board.classList.add('board17')
 for(const stage of data.stages[filters.kind]){
 const col=document.createElement('section'),head=document.createElement('h3')
 head.textContent=stage;col.append(head)
 data.rows.forEach((r,i)=>{if(r.stage===stage)col.append(cards[i])})
 board.append(col)
 }
 }
 root.querySelector('form').onsubmit=e=>{e.preventDefault();filters={...Object.fromEntries(new FormData(e.target)),page:0};list()}
 }
 async function edit(kind,id){
 const detail=id?await call({action:'detail',id}):{},r=detail.job||{kind,phone}
 if(!root.isConnected)return
 root.innerHTML=`<button data-back="1"><svg class="ico251" aria-hidden="true"><use href="/icons251.svg#arrow-left"></use></svg> Danh sách</button><h2>${names[r.kind]} ${id?'#'+r.id:''}</h2>
 <form class="edit17"><label>Tiêu đề / tên khách<input name="title" required maxlength="140" value="${esc(r.title||'')}"></label>
 ${r.kind==='task'?'':`<label>Điện thoại<input name="phone" type="tel" pattern="0[0-9]{9}" required value="${esc(r.phone||'')}" ${id&&D.me.role!=='owner'?'readonly':''}></label>`}
 <label>Người phụ trách<select name="worker" required><option value="">Chọn nhân viên</option>${team(r.worker||(data.people.length===1?data.people[0].username:''))}</select></label>
 <label>Tiến độ<select name="stage">${options(data.stages[r.kind],r.stage)}</select></label><label>Ưu tiên<select name="priority">${options(['Thường','Cao'],r.priority)}</select></label>
 <label>Hạn / gọi lại (giờ Việt Nam)<input type="datetime-local" name="due" value="${esc(r.due||'')}"></label>
 <label>Ghi thêm vào lịch sử<textarea maxlength="1500" name="note"></textarea></label><button>Lưu hồ sơ</button></form>
 ${detail.profile?`<h3>Lịch sử mua theo số điện thoại</h3><p>${detail.profile.n} đơn · Hoàn thành sau hoàn tiền ${vnd(detail.profile.net)}</p>${detail.orders.map(o=>`<p>${esc(o.code)} · ${esc(o.status)} · ${vnd(o.total)} · ${esc(o.source||'')}</p>`).join('')}`:''}
 ${id?'<h3>Nhật ký xử lý</h3>'+detail.history.map(h=>`<article><small>${esc(h.at)} UTC · ${esc(h.actor)} <svg class="ico251" aria-hidden="true"><use href="/icons251.svg#arrow-right"></use></svg> ${esc(h.worker)}</small><p>${esc(h.stage)} · ${esc(h.note)}</p></article>`).join(''):''}`
 root.querySelector('form').onsubmit=async e=>{
 e.preventDefault();const f=e.target,btn=f.querySelector('button');btn.disabled=true
 try{const x=await call({...Object.fromEntries(new FormData(f)),action:'save',kind:r.kind,id:r.id,version:r.version});await edit(null,x.id)}finally{btn.disabled=false}
 }
 }
 root.onclick=e=>{const btn=e.target.closest('button');if(!btn)return;const d=btn.dataset
 if(d.new||d.edit)edit(d.new,d.edit)
 if(d.back||d.page17){filters.page+=Number(d.page17||0);list()}}
 await list()
 }
})()
