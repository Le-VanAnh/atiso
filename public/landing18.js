;(async()=>{
 const slug=location.pathname.split('/').pop(),link=document.querySelector('#offer18'),q=new URLSearchParams(location.search)
 q.set('ha18',slug);link.href+='?'+q.toString()
 const c=document.querySelector('#choice18')
 if(!localStorage.haTracking){
 c.innerHTML='Cho phép đo lường quảng cáo và thử nghiệm nội dung? <button>Đồng ý</button> <button>Từ chối</button>'
 c.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{localStorage.haTracking=i?'no':'yes';location.reload()})
 }
 if(localStorage.haTracking!=='yes')return
 sessionStorage.haVisit||=crypto.randomUUID()
 const r=await fetch('/api/growth18',{method:'POST',body:JSON.stringify({action:'visit',slug,session:sessionStorage.haVisit})})
 if(r.ok)document.querySelector('h1').textContent=(await r.json()).title
})().catch(()=>{})
