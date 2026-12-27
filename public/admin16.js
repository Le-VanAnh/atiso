(()=>{
const menu=$('#officeMenu'),side=document.querySelector('.sidenav16')
const hide=()=>{side.classList.remove('open16');menu.setAttribute('aria-expanded','false')}
menu.onclick=()=>menu.setAttribute('aria-expanded',String(side.classList.toggle('open16')))
window.office16=()=>{
 $('#officeTitle').textContent=Array.from(side.querySelectorAll('[data-tab]')).find(x=>x.dataset.tab===tab)?.textContent.trim().replace(/^\S+\s*/,'')||'Quản trị'
 // use button plain text node rather than strip words
 const target=side.querySelector('[data-tab="'+tab+'"]')
 if(target)$('#officeTitle').textContent=target.lastChild.textContent.trim()
 $('#officeUser').textContent=D.me.name||'Hoàng An'
 $('#officeDay').textContent=new Date().toLocaleDateString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})
 hide()
}
document.addEventListener('click',e=>{
 const status=e.target.closest('[data-status16]');if(!status)return
 F.st=F.st===status.dataset.status16?'':status.dataset.status16;F.page=0;load().catch(err=>$('#msg').textContent=err.message)
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()})
})()
