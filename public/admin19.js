window.admin19=async root=>{
 const api19=b=>api('/api/ops19',b),h=x=>esc(String(x??'')),cash=x=>vnd(Number(x))
 const table=(labels,list)=>list.length?'<div class="scroll"><table><thead><tr>'+labels.split('|').map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+list.map(row=>'<tr>'+row.map(x=>'<td>'+h(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'<p>Chưa có bản ghi.</p>'
 const box=document.createElement('section');box.className='suite17';root.replaceChildren(box)
 async function show(msg=''){
 const d=await api19({action:'report'}),s=d.stats
 box.innerHTML=`<div class="bar"><h2>Vận hành hệ thống</h2><button data-op="report">Làm mới</button></div><div class="s17body"><p role="status">${h(msg)}</p>
 <div class="stats">${[['Dữ liệu',d.db],['Redis',d.redis],['Yêu cầu',s.requests],['Phản hồi trên 2 giây',s.slow],['Lỗi 5xx',s.errors],['Lượt dùng cache',s.hits]].map(([k,v])=>'<div>'+k+'<h3>'+h(v)+'</h3></div>').join('')}</div>
 <h3>Kiểm tra giao hàng</h3><button data-op="ghn">Đưa vận đơn GHN vào hàng đợi</button><p>${d.jobs.map(j=>h(j.state)+' · '+j.n).join(' / ')}</p>
 ${table('Đơn|Vận đơn|GHN|Nội bộ',d.delivery.map(x=>[x.code,x.tracking,x.delivery,x.status]))}
 <h3>COD chờ đối soát</h3>${table('Đơn|Vận đơn|Phải thu|Cước',d.cod.map(x=>[x.code,x.tracking,cash(x.total),cash(x.freight)]))}
 <h3>Giao dịch cần kiểm tra</h3>${table('Mã|Đơn|Số tiền|Kết quả|UTC',d.mismatch.map(x=>[x.ref,x.code,cash(x.amount),x.result,x.at]))}
 <h3>Đơn hủy đã thu tiền cần kiểm tra</h3><p>Đối chiếu sao kê, ghi nhận khoản đã hoàn bằng mã giao dịch trước khi đóng hồ sơ.</p>
 ${table('Đơn|Đã thu|Đã hoàn|Còn lại',d.pendingRefunds.map(x=>[x.code,cash(x.total),cash(x.refunded),cash(x.pending)]))}
 <h3>Lịch sử hoàn tiền</h3>${table('Đơn|Giao dịch|Hoàn lần này|Đã hoàn|Người ghi',d.refunds.map(x=>[x.code,x.reference,cash(x.amount),cash(x.refunded),x.actor]))}
 <h3>Đồng bộ chi phí quảng cáo</h3><p>Dùng tài khoản VND. Số liệu mới thay thế chi phí cùng ngày, kênh và tên chiến dịch.</p>
 <form><select aria-label="Nền tảng" name="source"><option value="facebook">Meta</option><option value="google">Google</option><option value="tiktok">TikTok</option></select><input aria-label="Ngày" required name="day" type="date" value="${new Date(Date.now()-17*3600000).toISOString().slice(0,10)}"><button>Nhập từ nền tảng</button></form>
 ${table('Nguồn|Ngày|Chiến dịch|Đồng bộ UTC',d.imports.map(x=>[x.source,x.day,x.n,x.at]))}
 <h3>Phiên quản trị và CTV</h3>${d.sessions.map(x=>'<p>Tài khoản #'+x.uid+' · Hết hạn '+h(new Date(x.exp).toLocaleString('vi-VN'))+' '+(x.current?'Phiên này':'<button data-op="revoke" data-id="'+h(x.id)+'">Thu hồi</button>')+'</p>').join('')}</div>`
 }
 const act=async b=>{try{if(b.action==='report')return await show()
 const r=await api19(b);await show(r.n==null?'Đã thu hồi phiên.':'Số bản ghi mới xử lý · '+r.n)}catch(e){box.querySelector('[role=status]').textContent=e.message;$('#msg').textContent=e.message}}
 box.onclick=e=>{if(e.target.dataset.op)act({action:e.target.dataset.op,id:e.target.dataset.id})}
 box.onsubmit=e=>{e.preventDefault();if(confirm('Cập nhật chi phí cho ngày đã chọn?'))act({action:'ads',...Object.fromEntries(new FormData(e.target))})}
 await show()
}
