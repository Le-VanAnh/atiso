;(()=>{
 document.addEventListener('error',e=>{
  const img=e.target
  if(img.matches?.('#list img,.cartrow16 img,#detail img,article img')&&img.getAttribute('src')!=='/empty24.svg'){
   img.src='/empty24.svg';img.alt='Chưa có ảnh sản phẩm'
  }
 },true)
 const phone=document.querySelector('#lookup [name=phone]')
 phone.addEventListener('invalid',()=>{if(phone.validity.patternMismatch)phone.setCustomValidity('Nhập 10 chữ số bắt đầu bằng 03, 05, 07, 08 hoặc 09.')})
 phone.addEventListener('input',()=>phone.setCustomValidity(''))
 const help=document.getElementById('help'),place=document.getElementById('place')
 const update=()=>{
  const r=place.getBoundingClientRect()
  help.style.visibility=innerWidth<=760&&r.bottom>innerHeight-160&&r.top<innerHeight?'hidden':''
 }
 window.addEventListener('resize',update)
 document.addEventListener('scroll',update,{passive:true})
 new ResizeObserver(update).observe(document.body)
 update()
})()
