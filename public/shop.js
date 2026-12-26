(()=>{
 const call=async(path,data={})=>{
 const r=await fetch('/api/v7/'+path,{method:'POST',body:JSON.stringify(data)})
 const d=await r.json();if(!r.ok)throw Error(d.error);return d
 }
 const form=(id,fn)=>$(id).onsubmit=async e=>{
 e.preventDefault();const button=e.submitter||e.target.querySelector('button')
 if(button.disabled)return
 button.disabled=true
 try{await fn(Object.fromEntries(new FormData(e.target)),button)}catch(err){toast(err.message)}finally{button.disabled=false}
 }
 const note=o=>o.paid?'Đã thanh toán':o.payment==='COD'?'Thu khi giao hàng':'Chờ đối soát'
 form('#lookup',async b=>{
 const box=$('#result');box.textContent='Đang tra cứu…'
 try{
 const o=await call('lookup',b)
 box.innerHTML=`<h3>${esc(o.code)} · ${esc(o.status)}</h3>${o.items.map(i=>esc(i.name)+' × '+i.qty).join('<br>')}<p>${vnd(o.total)} · ${o.status==='Đã hủy'?'Đã hủy':note(o)}</p>${o.tracking?esc([o.carrier,o.tracking,o.delivery].filter(Boolean).join(' · ')):''}`
 if(o.status==='Hoàn thành'){
 box.insertAdjacentHTML('beforeend',`<form id="review"><h3>Đánh giá sản phẩm</h3><select name="product">${o.items.map(i=>`<option value="${i.id}">${esc(i.name)}</option>`).join('')}</select><select name="stars">${[5,4,3,2,1].map(n=>`<option value="${n}">${n} sao</option>`).join('')}</select><textarea name="body" required maxlength="300" placeholder="Chia sẻ trải nghiệm"></textarea><button>Gửi đánh giá</button></form>`)
 form('#review',async x=>{await call('review',{...b,...x});$('#review').textContent='Cảm ơn bạn. Đánh giá đang chờ duyệt.'})
 }
 }catch(err){box.textContent=err.message}
 })
 form('#news',async(b,t)=>{await call('news',{...b,consent:true,unsubscribe:t.value==='off'});toast(t.value==='off'?'Đã hủy nhận tin':'Đã đăng ký nhận tin')})
 let room=Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')
 try{room=localStorage.room||room;localStorage.room=room}catch{}
 let current='',pending=0
 async function chat(body='',ai=false){
 const n=++pending,list=await call('chat',{room,body,ai})
 if(n!==pending)return
 const m=$('#messages'),html=list.map(x=>`<p><b>${esc(x.sender)}</b><br>${esc(x.body)}</p>`).join('')||'<p>Bạn muốn tìm hiểu sản phẩm nào?</p>'
 if(current!==html){current=html;m.innerHTML=html;m.scrollTop=m.scrollHeight}
 }
 const refresh=()=>{if(!$('#chat').hidden&&!document.hidden)chat().catch(()=>{})}
 $('#help').onclick=()=>{$('#chat').hidden=!$('#chat').hidden;$('#help').setAttribute('aria-expanded',String(!$('#chat').hidden));refresh()}
 $('#closeChat').onclick=$('#help').onclick
 setInterval(refresh,4000)
 form('#talk',async b=>{await chat(b.body,b.mode==='ai');$('#talk input').value=''})
 call('public').then(d=>{
 if(d.posts.length){$('#blog').hidden=false;$('#blog').innerHTML='<h2>Chuyện nhà Hoàng An</h2>'+d.posts.map(p=>`<details><summary>${esc(p.title)}</summary><p class="pre">${esc(p.body)}</p></details>`).join('')}
 window.showReviews=id=>{
 const reviews=d.reviews.filter(r=>r.product===id)
 if(reviews.length)$('#detail').insertAdjacentHTML('beforeend','<h3>Đánh giá từ khách đã mua</h3>'+reviews.map(r=>`<p>${'★'.repeat(r.stars)} · ${esc(r.body)}</p>`).join(''))
 }
 if(!$('#detail').hidden)route()
 }).catch(()=>toast('Không tải được bài viết và đánh giá'))
})()
