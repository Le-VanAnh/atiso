async function documentsView(box,token,owner){
 const call=async(s='',options={})=>{
 const r=await fetch('/api/docs'+s,{...options,headers:{authorization:token}})
 if(!r.ok)throw Error((await r.json()).error)
 return r
 }
 async function display(){
 const list=await (await call()).json()
 box.innerHTML='<h2>Hồ sơ pháp lý</h2>'+(owner?'<form id="publish"><label>Tên tài liệu<input required maxlength="120" name="title"></label><label>PDF đã duyệt, tối đa 10 MB<input type="file" required accept=".pdf" name="pdf"></label><button>Phát hành cho tất cả CTV</button></form>':'')+(list.length?'':'<p>Chưa có hồ sơ được phát hành.</p>')
 for(const doc of list){
 const line=document.createElement('p')
 line.textContent=doc.title+' · '+doc.created.slice(0,10)+' '
 const act=(label,fn)=>{const t=document.createElement('button');t.textContent=label;t.onclick=async()=>{try{await fn()}catch(e){alert(e.message)}};line.append(t)}
 act('Tải PDF',async()=>{const a=document.createElement('a');a.href=URL.createObjectURL(await (await call('/'+doc.id)).blob());a.download=doc.title+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)})
 if(owner)act('Thu hồi',async()=>{if(confirm('Ngừng cho tải tài liệu này?')){await call('/'+doc.id,{method:'DELETE'});await display()}})
 box.append(line)
 }
 if(owner)box.querySelector('form').onsubmit=async e=>{
 e.preventDefault()
 const f=new FormData(e.target)
 if(!confirm('Xác nhận tài liệu được phép chia sẻ với toàn bộ cộng tác viên?'))return
 try{await call('?title='+encodeURIComponent(f.get('title')),{method:'POST',body:f.get('pdf')});await display()}catch(err){alert(err.message)}
 }
 }
 try{await display()}catch(err){box.textContent=err.message}
}
