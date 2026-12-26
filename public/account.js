const $=s=>document.querySelector(s),root=$('#root'),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
let page=0
function reset(){delete sessionStorage.member;delete sessionStorage.partner;location.replace('/tai-khoan')}
async function call(path,b={}){
 const r=await fetch((path.startsWith('v15/')?'/api/':'/api/m/')+path,{method:'POST',headers:{'X-Member':sessionStorage.member||''},body:JSON.stringify(b)})
 const d=await r.json()
 if(r.status===401&&sessionStorage.member)reset()
 if(!r.ok)throw Error(d.error)
 return d
}
function error(e){$('#message').textContent=e.message}
function bind(id,fn){
 $(id).onsubmit=async e=>{e.preventDefault();const t=e.target.querySelector('button');t.disabled=true;$('#message').textContent=''
 try{await fn(Object.fromEntries(new FormData(e.target)))}catch(err){error(err)}finally{t.disabled=false}}
}
const fields=(m={})=>`<label>Họ và tên<input name="name" autocomplete="name" value="${esc(m.name)}" required></label><label>Điện thoại<input type="tel" autocomplete="tel" pattern="0[0-9]{9}" name="phone" value="${esc(m.phone)}" required></label>`
function authForm(reg=false){
 root.innerHTML=`<h2>${reg?'Tạo tài khoản':'Đăng nhập'}</h2><form id="auth">${reg?fields():''}<label>Email<input type="email" name="email" autocomplete="username" required></label><label>Mật khẩu<input type="password" autocomplete="${reg?'new':'current'}-password" name="password" minlength="8" maxlength="128" placeholder="Tối thiểu 8 ký tự" required></label><button>${reg?'Đăng ký':'Đăng nhập'}</button></form><button class="link" id="switch">${reg?'Đã có tài khoản? Đăng nhập':'Chưa có tài khoản? Đăng ký'}</button><p>Đăng nhập để xem đơn hàng và đăng ký làm cộng tác viên.</p>`
 if(!reg){
 root.insertAdjacentHTML('beforeend','<details><summary>Quên mật khẩu?</summary><form id="forgot"><input required type="email" name="email" placeholder="Email đăng ký"><button>Gửi liên kết</button></form></details>')
 bind('#forgot',async b=>{await call('v15/mail/reset',b);$('#message').textContent='Nếu có tài khoản, hãy kiểm tra hộp thư.'})
 }
 $('#switch').onclick=()=>{$('#message').textContent='';authForm(!reg)}
 bind('#auth',async b=>{sessionStorage.member=(await call(reg?'register':'login',b)).token;await display()})
}
async function display(){
 if(!sessionStorage.member)return authForm()
 const m=await call('me',{page}),a=m.application,extra=await call('v15/my')
 $('#logout').hidden=false
 root.innerHTML=`<h2>Xin chào, ${esc(m.name)}</h2><p>${esc(m.email)} · ${extra.verified?"Đã xác minh":'<button id="verify15">Xác minh email</button>'}</p>
 <details><summary>Thông tin nhận hàng</summary><form id="profile">${fields(m)}<label>Số nhà, đường, thôn, xóm<input name="address" value="${esc(m.address)}"></label><button>Lưu thông tin</button></form></details>
 <div class="invite"><h3>Cộng tác viên Hoàng An</h3>${a?.state==='pending'?'<p>Đã nhận hồ sơ · Chờ quản trị viên duyệt</p>':a?.state==='approved'?m.ref?`<p>Đã duyệt · Link giới thiệu của bạn</p><input readonly id="ref" value="${esc(location.origin)}/?ref=${m.ref}"><button id="copy">Sao chép link</button> <button id="portal">Đặt hàng & tải hồ sơ</button>`:'<p>Quyền CTV đã tạm khóa.</p>':`${a?'<p>Chưa được duyệt. '+esc(a.note)+'</p>':''}<details><summary>Đăng ký làm CTV</summary><form id="apply"><label>Kênh quảng bá<input name="channel" placeholder="Facebook, TikTok, website…" required></label><label>Đường dẫn trang hoặc tên kênh<input name="profile" required maxlength="300"></label><label>Giới thiệu<textarea name="message" maxlength="600"></textarea></label><label><input type="checkbox" name="agree" required> Tôi đồng ý gửi thông tin tài khoản và kênh để xét duyệt.</label><button>Gửi hồ sơ</button></form></details>`}</div>
 <h3>Đơn hàng của tôi</h3>${m.orders.slice(0,20).map(o=>`<details><summary>${esc(o.code)} · ${esc(o.status)} · ${o.total.toLocaleString('vi-VN')} ₫</summary>${JSON.parse(o.items).map(i=>esc(i.name)+' × '+i.qty).join('<br>')}<p>${esc(o.carrier)} ${esc(o.tracking)}</p>${extra.cases.some(c=>c.code===o.code)?extra.cases.filter(c=>c.code===o.code).map(c=>esc(c.kind+' · '+c.state+' · '+c.note)).join(''):o.status==='Mới'?`<button data-request15="${o.code}">Hủy</button>`:o.status==='Hoàn thành'?`<button data-request15="${o.code}">Đổi</button> <button data-request15="${o.code}">Trả</button>`:''}</details>`).join('')||'<p>Chưa có đơn đặt khi đăng nhập. Với đơn mua nhanh, dùng <a href="/#tra">tra cứu đơn</a>.</p>'}${page?'<button id="prev">Trước</button>':''}${m.orders.length>20?'<button id="next">Sau</button>':''}`
 if($('#prev'))$('#prev').onclick=()=>{page--;display().catch(error)}
 if($('#next'))$('#next').onclick=()=>{page++;display().catch(error)}
 if($('#verify15'))$('#verify15').onclick=()=>call('v15/mail/verify').then(()=>$('#message').textContent='Kiểm tra email để xác minh.').catch(error)
 for(const btn of root.querySelectorAll('[data-request15]'))btn.onclick=async()=>{
 const kind=btn.textContent,reason=kind==='Hủy'?confirm('Xác nhận hủy đơn?')&&'Khách hủy':prompt('Lý do '+kind.toLowerCase()+' toàn bộ đơn')
 if(reason)try{await call('v15/request',{kind,code:btn.dataset.request15,reason});await display()}catch(e){error(e);alert(e.message)}
 }
 bind('#profile',async b=>{await call('profile',b);await display();$('#message').textContent='Đã lưu thông tin.'})
 if($('#apply'))bind('#apply',async b=>{await call('apply',b);await display()})
 if($('#portal')){
 $('#portal').onclick=async()=>{try{sessionStorage.partner=(await call('portal')).token;location.assign('/ctv')}catch(e){error(e)}}
 $('#copy').onclick=async()=>{$('#ref').select();try{await navigator.clipboard.writeText($('#ref').value);$('#copy').textContent='Đã sao chép'}catch{error(Error('Hãy sao chép đoạn đã chọn.'))}}
 }
}
$('#logout').onclick=async()=>{try{await call('logout')}finally{reset()}}

const [action15,token15]=location.hash.slice(1).split('=')
if(token15&&['reset','verify'].includes(action15)){
 history.replaceState(null,'','/tai-khoan')
 root.innerHTML='<form id="token15">'+(action15==='reset'?'<label>Mật khẩu mới<input name="password" type="password" minlength="8" maxlength="128" required></label>':'')+'<button>Xác nhận</button></form>'
 bind('#token15',async b=>{await call('v15/mail/complete',{...b,token:token15});if(action15==='reset')reset();else location.reload()})
}else display().catch(error)
