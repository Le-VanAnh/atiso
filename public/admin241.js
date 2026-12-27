;(()=>{
 const key='ha.office241'
 const session=window.session241={
  forget(){try{sessionStorage.removeItem(key)}catch{}},
  save(token){try{sessionStorage.setItem(key,token)}catch{}}
 }
 async function restore(){
  try{T=sessionStorage.getItem(key)||''}catch{return}
  if(!T)return
  $('#login').hidden=true
  try{
   const data=await api('/api/admin',F)
   tab=data.me.role==='owner'?'chart':'work17'
   D=data;S=await api('/api/settings')
   $('#panel').hidden=false;show()
  }catch(err){
   session.forget();T='';$('#panel').hidden=true;$('#login').hidden=false
   $('#msg').textContent=err.message
  }
 }
 restore()
 document.addEventListener('change',e=>{
  if(e.target.id==='voucherFilter')for(const f of document.querySelectorAll('form.v')){
   f.hidden=!!(f.dataset.state&&e.target.value&&f.dataset.state!==e.target.value)
  }
 })
 document.addEventListener('submit',e=>{
  const f=e.target,k=f.matches('form.v')?'voucher':f.dataset.op
  if(!['lot','offer','page','voucher','lotOut'].includes(k))return
  f.querySelectorAll('.error241').forEach(x=>x.remove())
  for(const x of f.elements)x.removeAttribute('aria-invalid')
  const values=Object.fromEntries(new FormData(f))
  const val=name=>String(values[name]||'').trim()
  let first
  function error(name,text){
   const field=f.elements.namedItem(name)
   if(!field)return
   first??=field
   const msg=document.createElement('small')
   msg.className='error241';msg.setAttribute('role','alert');msg.style.cssText='display:block;color:#765064;font-weight:600'
   msg.textContent=text;field.after(msg);field.setAttribute('aria-invalid','true')
  }
  function number(name,min,max,label){
   const raw=val(name),n=Number(raw.replaceAll('.',''))
   if(!/^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(raw)||!Number.isSafeInteger(n)||n<min||n>max)error(name,label)
  }
  if(k==='voucher'){
   if(!/^[A-Z0-9]{3,20}$/i.test(val('code')))error('code','Dùng 3–20 chữ A–Z hoặc chữ số.')
   const percent=values.type==='percent'
   number('value',1,percent?100:Infinity,percent?'Mức giảm từ 1 đến 100%.':'Nhập ít nhất 1 ₫.')
   if(val('min'))number('min',0,Infinity,'Nhập số tiền không âm.')
   number('qty',0,Infinity,'Nhập số lượt còn lại từ 0 trở lên.')
  }
  if(k==='lot'||k==='lotOut'){
   number('qty',1,1e12,'Nhập số lượng nguyên từ 1 trở lên.')
   if(k==='lotOut'&&!val('reason'))error('reason','Nhập lý do xuất lô.')
   if(k==='lot'){
    const today=new Date(Date.now()+25200000).toISOString().slice(0,10)
    if(!val('label'))error('label','Nhập mã lô.')
    if(!val('made')||val('made')>today)error('made','Chọn ngày sản xuất không sau hôm nay.')
    if(!val('expiry')||val('expiry')<today)error('expiry','Chọn hạn dùng từ hôm nay trở đi.')
   }
  }
  if(k==='page'){
   if(!/^[a-z0-9-]{2,60}$/.test(val('slug')))error('slug','Dùng 2–60 chữ thường, số hoặc dấu gạch ngang.')
   if(!val('title'))error('title','Nhập tiêu đề trang.')
  }
  if(k==='offer'){
   if(!val('voucher'))error('voucher','Nhập mã giảm giá đã tạo.')
   if(val('start')&&val('stop')&&val('stop')<val('start'))error('stop','Ngày kết thúc phải từ ngày bắt đầu trở đi.')
  }
  if(first){
   e.preventDefault();e.stopImmediatePropagation()
   $('#msg').textContent='';first.focus()
  }
 },true)
})()
