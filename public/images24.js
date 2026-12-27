;(()=>{
 const fallback='/empty24.svg'
 document.addEventListener('error',e=>{
  const t=e.target
  if(t.matches?.('.productadmin img')&&t.getAttribute('src')!==fallback)t.src=fallback
 },true)
 function preview(field){
  if(!field)return
  const img=new Image(110,110),box=document.createElement('div'),label=document.createElement('small')
  box.className='preview24';box.setAttribute('role','status');img.style.objectFit='contain';img.alt='Xem trước'
  img.referrerPolicy='no-referrer';box.append(img,label)
  field.form.querySelector('.preview24')?.remove();field.parentNode.after(box)
  const src=field.value.trim()
  if(!src||! /^(https:\/\/|\/(img|up)\/)/i.test(src)){
   label.textContent=src?'Đường dẫn không hợp lệ':'Chưa chọn ảnh chính';img.src=fallback;return
  }
  label.textContent='Đang kiểm tra…'
  img.onload=()=>{label.textContent='Ảnh chính · '+img.naturalWidth+' × '+img.naturalHeight}
  img.onerror=()=>{img.onload=img.onerror=null;img.src=fallback;label.textContent='Không tải được ảnh. Kiểm tra đường dẫn trước khi lưu.'}
  img.src=src
 }
 document.addEventListener('toggle',e=>{if(e.target.open)preview(e.target.querySelector('form.p [name=image]'))},true)
 document.addEventListener('input',e=>{if(e.target.matches('form.p [name=image]'))preview(e.target)})
})()
