(()=>{
 const params=new URLSearchParams(location.search),now=Date.now()
 let a={}
 try{
 const prev=JSON.parse(localStorage.haSource||'{}')
 if(prev.until>now)a=prev
 const hit=params.has('gclid')||params.has('gbraid')||params.has('wbraid')
 const source=params.get('utm_source')||(params.has('ttclid')?'tiktok':'')||(hit?'google':params.has('fbclid')?'facebook':'')
 if(source||params.has('ref')||params.has('utm_campaign')||params.has('utm_medium')){
 a={source,medium:params.get('utm_medium')||(hit?'cpc':''),campaign:params.get('utm_campaign'),content:params.get('utm_content'),term:params.get('utm_term'),ref:params.get('ref'),until:now+30*86400000}
 delete localStorage.haClicks
 if(localStorage.haTracking==='yes')localStorage.haClicks=JSON.stringify({until:a.until,...Object.fromEntries(['gclid','gbraid','wbraid','fbclid','ttclid'].map(k=>[k,params.get(k)]))})
 localStorage.haSource=JSON.stringify(a)
 }
 }catch{}
 window.attribution=a
 try{
 if(localStorage.haTracking==='yes'){
 const click=JSON.parse(localStorage.haClicks||'{}')
 if(click.until>now)window.clickIds=click
 }else {delete localStorage.haClicks;delete localStorage.path18;delete sessionStorage.slug18;delete sessionStorage.haVisit}
 }catch{}
 if(sessionStorage.member){
 window.memberHeaders={'X-Member':sessionStorage.member}
 fetch('/api/m/me',{method:'POST',headers:window.memberHeaders,body:'{}'}).then(async r=>{
 if(!r.ok){delete sessionStorage.member;window.memberHeaders={};return}
 const m=await r.json(),form=document.querySelector('#f')
 for(const key of ['name','phone','address'])if(!form.elements[key].value)form.elements[key].value=m[key]||''
 }).catch(()=>{})
 }
 const script=src=>{const el=document.createElement('script');el.async=true;el.src=src;document.head.append(el)}
 async function setup(){
 const d=await (await fetch('/api/m/tracking',{method:'POST',body:'{}'})).json()
 const gtm=/^GTM-[A-Z0-9]+$/.test(d.gtm||'');const ga=/^G-[A-Z0-9]+$/.test(d.ga),ads=/^AW-\d+$/.test(d.ads)&&/^[\w-]+$/.test(d.label),meta=/^\d{5,25}$/.test(d.pixel)
 const tt=/^[a-zA-Z0-9_-]{5,60}$/.test(d.tt||'')
 const c=document.querySelector('#consent')
 const allowed=localStorage.haTracking
 if(allowed!=='yes'){
 if(!allowed)c.className='ask'
 c.innerHTML='Cho phép đo lường quảng cáo bằng Google, Meta, TikTok và theo dõi hành trình mua? <button>Đồng ý</button> <button>Từ chối</button>'
 c.querySelectorAll('button').forEach((t,i)=>t.onclick=()=>{localStorage.haTracking=i?'no':'yes';if(i){c.className='';c.innerHTML='<button>Thay đổi lựa chọn quảng cáo</button>';c.firstChild.onclick=()=>{delete localStorage.haTracking;location.reload()}}else location.reload()})
 return
 }
 c.innerHTML='<button>Tắt đo lường quảng cáo</button>'
 c.firstChild.onclick=()=>{localStorage.haTracking='no';location.reload()}
 try{
 if(!sessionStorage.haVisit)sessionStorage.haVisit=crypto.randomUUID()
 fetch('/api/v15/visit',{method:'POST',body:JSON.stringify({...a,session:sessionStorage.haVisit})}).catch(()=>{})
 }catch{}
 try{
 const path=JSON.parse(localStorage.path18||'[]').filter(x=>x.until>Date.now())
 if(a.source||a.ref){
 const t={source:a.source||'affiliate',campaign:a.campaign,medium:a.medium,until:a.until}
 if(JSON.stringify(path.at(-1))!==JSON.stringify(t))path.push(t)
 }
 localStorage.path18=JSON.stringify(path.slice(-10))
 const slug=params.get('ha18')
 if(slug)sessionStorage.slug18=slug
 window.measure18=()=>localStorage.haTracking==='yes'?{measure18:true,sid18:sessionStorage.haVisit,slug18:sessionStorage.slug18,path18:path,ttclid:window.clickIds?.ttclid}:{}
 }catch{}
 if(tt){
 const q=window.ttq=window.ttq||[];window.TiktokAnalyticsObject='ttq'
 q._i=q._i||{};q._i[d.tt]=[];q._i[d.tt]._u='https://analytics.tiktok.com/i18n/pixel/events.js';q._t={[d.tt]:Date.now()};q._o={[d.tt]:{}}
 q.track=(...args)=>q.push(['track',...args]);q.push(['page'])
 script('https://analytics.tiktok.com/i18n/pixel/events.js?sdkid='+d.tt+'&lib=ttq')
 }
 window.dataLayer=window.dataLayer||[]
 if(gtm){window.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});script('https://www.googletagmanager.com/gtm.js?id='+d.gtm)}
 window.ads16=()=>{if(localStorage.haTracking!=='yes')return {};const get=k=>(document.cookie||'').split('; ').find(v=>v.startsWith(k+'='))?.split('=')[1]||'';return {adsConsent:meta,fbp:get('_fbp'),fbc:get('_fbc')}}
 function g(){window.dataLayer.push(arguments)}
 if(ga||ads){script('https://www.googletagmanager.com/gtag/js?id='+(ga?d.ga:d.ads));g('js',new Date());if(ga)g('config',d.ga);if(ads)g('config',d.ads)}
 if(meta){
 const fb=window.fbq=function(){fb.callMethod?fb.callMethod.apply(fb,arguments):fb.queue.push(arguments)}
 fb.queue=[];fb.loaded=true;fb.version='2.0';window._fbq=fb
 script('https://connect.facebook.net/en_US/fbevents.js');fb('init',d.pixel);fb('track','PageView')
 }
 const emit=(name,event,items=[],data={})=>{
 if(tt)window.ttq.track(event,{contents:items.map(i=>({content_id:i.item_id,quantity:i.quantity,price:i.price})),currency:'VND',value:data.value},data.transaction_id?{event_id:data.transaction_id}:{})
 if(gtm)window.dataLayer.push({event:'ha_'+name,ecommerce:{currency:'VND',items,...data}});if(ga)g('event',name,{send_to:d.ga,currency:'VND',items,...data})
 if(meta)window.fbq('track',event,{content_ids:items.map(i=>i.item_id),content_type:'product',currency:'VND',...data},data.transaction_id?{eventID:data.transaction_id}:{})
 }
 const cart=()=>lines().map(i=>({item_id:String(i.id),quantity:i.qty,price:P.find(p=>p.id==i.id)?.price}))
 const view=()=>{const id=location.pathname.match(/^\/san-pham\/(\d+)/)?.[1];if(id&&!location.hash)emit('view_item','ViewContent',[{item_id:id}])}
 view()
 document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const id=t.dataset.add||t.dataset.buy;if(id&&C[id])emit('add_to_cart','AddToCart',[{item_id:id,quantity:1}])})
 document.querySelector('#q').addEventListener('change',e=>{if(e.target.value.trim())emit('search','Search',[],{search_term:e.target.value.trim().slice(0,60)})})
 document.querySelector('#f').addEventListener('focusin',()=>emit('begin_checkout','InitiateCheckout',cart()),{once:true})
 window.purchase=o=>{
 if(sessionStorage['order-'+o.code])return
 sessionStorage['order-'+o.code]='1'
 const data={transaction_id:o.code,value:o.total,currency:'VND'}
 emit('purchase','Purchase',cart(),data)
 if(ads)g('event','conversion',{...data,send_to:d.ads+'/'+d.label})
 }
 }
 setup().catch(()=>{})
})()
