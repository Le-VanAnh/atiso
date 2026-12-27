async function documentsView(box,token,owner){
 const call=async(s='',options={})=>{
 const r=await fetch('/api/docs'+s,{...options,headers:{authorization:token}})
 if(!r.ok)throw Error((await r.json()).error)
 return r
 }
 async function display(){
 const list=await (await call()).json()
 box.innerHTML=list.length?'<h3>Hồ sơ CTV đã phát hành trước V25</h3>':''
 for(const doc of list){
 const line=document.createElement('p')
 line.textContent=doc.title+' · '+doc.created.slice(0,10)+' '
 const act=(label,fn)=>{const t=document.createElement('button');t.textContent=label;t.onclick=async()=>{try{await fn()}catch(e){alert(e.message)}};line.append(t)}
 act('Tải PDF',async()=>{const a=document.createElement('a');a.href=URL.createObjectURL(await (await call('/'+doc.id)).blob());a.download=doc.title+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)})
 if(owner)act('Thu hồi',async()=>{if(confirm('Ngừng cho tải tài liệu này?')){await call('/'+doc.id,{method:'DELETE'});await display()}})
 box.append(line)
 }

 }
 try{await display()}catch(err){box.textContent=err.message}
}

async function library25(box,token,owner){
 const api=async(params={},body)=>{
 const r=await fetch('/api/vault25?'+new URLSearchParams(params),{method:body?'POST':'GET',body,headers:{authorization:token}})
 if(!r.ok)throw Error((await r.json()).error)
 return r
 }
 const txt=x=>String(x).replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';')
 async function refresh(){
 const rows=await(await api()).json()
 rows.sort((a,b)=>(a.days??Infinity)-(b.days??Infinity)||b.version-a.version)
 box.innerHTML='<h2>Thư viện hồ sơ</h2>'+(owner?'<p>Kiểm tra thông tin và che dữ liệu cá nhân trước khi cấp quyền. Bản mới chỉ Admin xem được cho đến khi phát hành. Hết hạn sẽ tự khóa tải ngoài Admin.</p>':'')+
 (owner?'<details><summary>Thêm tài liệu hoặc bản gia hạn</summary><form><label>Hồ sơ<select name="key"><option value="">Tạo hồ sơ mới</option>'+rows.filter((r,i)=>i===rows.findIndex(y=>y.group===r.group)).map(x=>'<option value="'+x.key+'">'+txt(x.title)+'</option>').join('')+'</select></label><label>Tiêu đề<input name="title" maxlength="120" required></label><label>Hạn cuối (nếu có)<input type="date" name="expiry"></label><label>PDF tối đa 10 MB<input type="file" name="pdf" required accept=".pdf"></label><button>Lưu bản riêng</button></form></details>':'')+
 '<div class="files25">'+(rows.map((d,i)=>'<div class="file25"><small>PHIÊN BẢN '+d.version+' · '+({owner:'Nội bộ Admin',partner:'CTV',staff:'Nhân viên'})[d.scope]+'</small><h3>'+txt(d.title)+'</h3><p class="'+(d.days!==null&&d.days<=90?'soon25':'')+'">'+(d.expiry?d.expiry.split('-').reverse().join('/')+' · '+(d.days<0?'Đã hết hạn':'Còn '+d.days+' ngày'):'Chưa ghi hạn')+'</p><button data-file="'+i+'">Tải PDF</button> '+(owner&&!d.locked?'<select aria-label="Phạm vi '+txt(d.title)+'" data-scope="'+i+'">'+['owner','staff','partner'].map((v,j)=>'<option value="'+v+'" '+(d.scope===v?'selected':'')+'>'+['Chỉ Admin','Nhân viên','CTV'][j]+'</option>').join('')+'</select> <button data-publish="'+i+'">Lưu quyền</button>':'')+'</div>').join('')||'Chưa phát hành tài liệu cho vai trò này.')+'</div>'
 box.onclick=async e=>{
 const {file,publish}=e.target.dataset,d=rows[file??publish];if(!d)return
 try{
 if(file!==undefined){
 const a=document.createElement('a');a.download=d.title+'.pdf';a.href=URL.createObjectURL(await(await api({key:d.key})).blob());a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }else{
 const s=box.querySelector('[data-scope="'+publish+'"]')
 if(confirm('Đổi quyền “'+d.title+'” thành '+s.selectedOptions[0].text+'?')){await api({action:'release',key:d.key,scope:s.value},'{}');await refresh()}
 }
 }catch(err){alert(err.message)}
 }
 if(owner)box.querySelector('form').onsubmit=async e=>{
 e.preventDefault();const f=new FormData(e.target),file=f.get('pdf');f.delete('pdf')
 const b=e.target.querySelector('button');b.disabled=true
 try{await api({action:'upload',...Object.fromEntries(f)},file);await refresh()}catch(err){alert(err.message)}finally{b.disabled=false}
 }
 }
 try{await refresh()}catch(e){box.textContent=e.message}
}
