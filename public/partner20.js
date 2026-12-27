window.history20=async send=>{
 const root=document.querySelector('#history20')
 if(!root)return
 const el=(tag,s)=>{const node=document.createElement(tag);node.textContent=s;return node}
 const load=async page=>{
 try{
 const r=await send('/api/partner/history',{page})
 if(!r)return
 root.replaceChildren(el('h2','Đơn của tôi'),el('p','Chỉ ghi nhận nguồn đơn và chiến dịch. Chưa tính hoặc chi trả hoa hồng. Nếu chính sách thay đổi, Hoàng An sẽ công bố điều kiện và ngày hiệu lực trước khi áp dụng.'))
 const label=el('label','Kênh giới thiệu'),channel=el('select',''),link=el('input',''),copy=el('button','Sao chép liên kết')
 link.readOnly=true;link.setAttribute('aria-label','Liên kết giới thiệu')
 for(const [k,name] of Object.entries({affiliate:'Liên kết chung',facebook:'Facebook',google:'Google',tiktok:'TikTok',zalo:'Zalo',youtube:'YouTube'}))channel.add(new Option(name,k))
 channel.onchange=()=>{link.value=location.origin+'/?'+new URLSearchParams({ref:r.ref,utm_source:channel.value,utm_medium:'affiliate'});copy.textContent='Sao chép liên kết'}
 channel.onchange();label.append(channel)
 copy.onclick=async()=>{link.select();try{await navigator.clipboard.writeText(link.value);copy.textContent='Đã sao chép'}catch{copy.textContent='Hãy sao chép phần đã chọn'}}
 const refresh=el('button','Làm mới');refresh.onclick=()=>load(0)
 root.append(label,link,copy,refresh)
 if(!r.orders.length)root.append(el('p','Chưa có đơn được ghi nhận.'))
 for(const x of r.orders){
 const item=el('article','')
 item.append(el('strong',x.key+' · '+x.status),el('span',x.channel+' · '+new Date(x.created.replace(' ','T')+'Z').toLocaleDateString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})),el('b',x.amount.toLocaleString('vi-VN')+' ₫'))
 root.append(item)
 }
 const nav=el('div','')
 for(const [text,to] of [['Trang trước',page-1],['Trang sau',page+1]]){
 if(to<0||to>page&&!r.more)continue
 const btn=el('button',text);btn.onclick=()=>load(to);nav.append(btn)
 }
 root.append(nav)
 }catch(e){root.textContent=e.message}
 }
 await load(0)
}
