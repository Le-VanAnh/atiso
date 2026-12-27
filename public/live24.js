window.live24=(()=>{
 const money=x=>x.toLocaleString('vi-VN')+' ₫'
 let dirty=false,polling=false,revision=0
 const warn=e=>{if(dirty){e.preventDefault();e.returnValue=true}}
 function clear(){dirty=false;revision++;document.getElementById('changes24')?.remove()}
 function note(text){
  let n=document.getElementById('changes24')
  if(!n){
   n=document.createElement('p');n.id='changes24';n.setAttribute('role','status')
   n.style.cssText='padding:12px 16px;background:#344638;color:#E9E0CB;border-left:4px solid #B69A60;white-space:pre-line'
   document.querySelector('#sum').before(n)
  }
  n.textContent=text
 }
 function watch(form,catalog,lines,locked,update){
  form.addEventListener('input',e=>{if(e.target.name)dirty=true})
  window.addEventListener('beforeunload',warn)
  async function refresh(){
   if(polling||document.hidden||locked()||!lines().length)return
   const tick=revision
   polling=true
   try{
    const r=await fetch('/api/products',{cache:'no-store'})
    if(!r.ok)return
    const next=await r.json()
    if(locked()||tick!==revision)return
    const changes=[]
    for(const {id,qty} of lines()){
     const old=catalog().find(x=>x.id==id),now=next.find(x=>x.id==id)
     if(!old)continue
     if(!now?.price||!now.stock)changes.push(old.name+' đã ngừng bán hoặc hết hàng. Đã bỏ khỏi giỏ.')
     else{
      if(now.price!==old.price)changes.push(old.name+' · '+money(old.price)+' → '+money(now.price))
      if(now.stock!==old.stock)changes.push(old.name+' · Còn '+now.stock+(now.stock<qty?' · Đã giảm số lượng xuống '+now.stock:''))
     }
    }
    if(changes.length){await update(next);note(changes.join('\n')+'\nVui lòng kiểm tra lại giỏ hàng.')}
   }catch{ /* The final quote still blocks checkout when offline. */ }
   finally{polling=false}
  }
  window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh)
  setInterval(refresh,8000)
 }
 async function review(b,products,headers){
  revision++
  let d,r
  try{
   r=await fetch('/api/quote',{method:'POST',headers,body:JSON.stringify({items:b.items,voucher:b.voucher})})
   d=await r.json()
  }catch{return note('Chưa kiểm tra được giá và tồn. Đơn chưa gửi, vui lòng thử lại.')}
  if(!r.ok||d.note||d.total!==b.expectedTotal||!d.items?.length||d.items.some(i=>products.find(p=>p.id===i.id)?.price!==i.price)){
   note((d.error||d.note||'Giá hoặc ưu đãi đã thay đổi.')+' Chưa gửi đơn. Kiểm tra lại giỏ hàng.')
   return false
  }
  b.confirmedLines=d.items.map(({id,qty,price})=>({id,qty,price}))
  b.confirmedFees={ship:d.ship,discount:d.discount}
  return confirm(['Xác nhận đặt hàng',...d.items.map(i=>i.name+' × '+i.qty+' · '+money(i.qty*i.price)),'Tiền hàng '+money(d.sub),'Giảm '+money(d.discount),'Giao hàng '+money(d.ship),'Tổng thanh toán '+money(d.total),b.payment==='cod'?'Thanh toán khi nhận hàng':'Thanh toán trực tuyến / chuyển khoản'].join('\n'))
 }
 return {watch,review,clear}
})()
