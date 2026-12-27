(()=>{
const menu=document.querySelector('#shopmenu'),nav=document.querySelector('#shopnav')
if(menu&&nav){menu.onclick=()=>{const v=nav.classList.toggle('open16');menu.setAttribute('aria-expanded',String(v))};nav.addEventListener('click',e=>{if(e.target.closest('a')){nav.classList.remove('open16');menu.setAttribute('aria-expanded','false')}})}
document.addEventListener('keydown',e=>{if(e.key==='Escape'){nav?.classList.remove('open16');menu?.setAttribute('aria-expanded','false')}})
})()
