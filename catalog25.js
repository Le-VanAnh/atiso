const jar='Lá atisô tươi, chất bảo quản INS 211. Xem tỷ lệ trên nhãn của lô hàng.\n\nCách pha • Khuấy 3 g cao (khoảng một muỗng cà phê) với 150–200 ml nước ấm. Có thể thêm đường hoặc mật ong. Theo nhãn, dùng 2–3 lần mỗi ngày, giữa hai bữa ăn hoặc cách bữa ăn 30 phút.\n\nBảo quản • Để nơi khô ráo, thoáng mát, tránh nắng trực tiếp. Không dùng khi có nấm mốc hoặc mùi vị lạ. Hạn dùng theo hồ sơ cao hũ là 12 tháng từ ngày sản xuất. Kiểm tra ngày in trên sản phẩm.'
const tube='Mỗi hộp gồm 10 ống, mỗi ống 10 ml. Thành phần, hướng dẫn sử dụng, bảo quản và hạn dùng theo nhãn hộp. Cần thêm thông tin? Liên hệ Hoàng An trước khi đặt.'
const items=[
 ['HA-CA150','Cao Atiso Hoàng An','1 hũ · 150 g',150,'Cao hũ',[19,18,27,0],'Cao mềm, sệt, màu nâu đến nâu đen. Vị đắng nhẫn, hậu hơi mặn nhẹ. Một hũ thủy tinh cho khoảng 50 lần pha nếu dùng 3 g mỗi lần.'],
 ['HA-OKD','Cao ống Atiso không đường','10 ống × 10 ml',79,'Cao ống',[21,23],'Phiên bản không đường. Từng ống nhỏ gọn, dễ mang theo khi đi làm hoặc đi xa.'],
 ['HA-X03','Hộp quà xanh · 3 hũ cao Atiso','3 × 150 g · 450 g',450,'Hộp quà xanh',[17,11,9,13,10],'Ba hũ cao xếp thành một hàng trong hộp xanh in hình bông atisô. Một món quà gọn gàng cho những lần thăm nhà.'],
 ['HA-X06','Hộp quà xanh · 6 hũ cao Atiso','6 × 150 g · 900 g',900,'Hộp quà xanh',[14,15,13,9],'Sáu hũ cao trong hộp xanh hai hàng, phù hợp để chia sẻ cùng gia đình.'],
 ['HA-T03','Quà Tết · 3 hũ cao Atiso','3 × 150 g · 450 g',450,'Quà Tết',[16,8,10,32,28],'Hộp đỏ dáng dài, chữ vàng Chúc Mừng Năm Mới. Ba hũ cao dành cho bàn trà ngày Tết.'],
 ['HA-T05','Quà Tết · 5 hũ cao Atiso','5 × 150 g · 750 g',750,'Quà Tết',[30,28,29,31],'Hộp đỏ lớn gồm năm hũ xếp thành hai hàng. Ảnh chụp cùng hộp ba hũ để so sánh kích thước. Ảnh khay mở minh họa cách xếp hũ.'],
 ['HA-ONG','Cao ống Atiso','10 ống × 10 ml',69,'Cao ống',[22],'Hộp ngang 100 ml, chia thành 10 ống riêng. Nếu muốn chọn loại không đường, hãy tìm hộp có dòng chữ “Không đường”.']
]
const settings={
 phone:'0941223279',email:'atisohoangandalat@gmail.com',address:'Thôn 2, xã Lạc Dương, tỉnh Lâm Đồng',facebook:'https://www.facebook.com/p/Atiso-Ho%C3%A0ng-An-%C4%90%C3%A0-L%E1%BA%A1t-61558345688541/',
 story:'Trên hộp là một bông atisô tím xanh. Bên trong hũ, chính lá atisô tươi mới là nguyên liệu làm nên phần cao nâu sệt. Tại Lạc Dương, Lâm Đồng, Hoàng An chế biến cao, đóng từng hũ thủy tinh và xếp vào những hộp quà mang màu lá.',
 about:'Công ty TNHH Atiso Hoàng An Đà Lạt · MST 5801514380\nDoanh nghiệp thành lập ngày 01/02/2024. Biểu tượng tròn AN ATISO ĐÀ LẠT trên bao bì là dấu hiệu nhận diện của Hoàng An.',
 region:'Hồ sơ cơ sở năm 2024 ghi nhận atisô đến từ Lâm Đồng. Tại cơ sở ở Lạc Dương, nguyên liệu được tiếp nhận, đưa vào sản xuất, đóng gói rồi chuyển về kho thành phẩm.',
 faq:'Một hũ dùng được bao nhiêu lần?|Khoảng 50 lần pha với 3 g cao mỗi lần.\nCao hũ pha thế nào?|Khuấy 3 g cao trong 150–200 ml nước ấm. Có thể thêm mật ong hoặc đường.\nLàm sao nhận biết cao ống không đường?|Tìm dòng chữ Không đường trên mặt hộp. Cả hai phiên bản đều gồm 10 ống, mỗi ống 10 ml.\nHộp quà có mấy hũ?|Hộp xanh có 3 hoặc 6 hũ. Hộp Tết màu đỏ có 3 hoặc 5 hũ. Mỗi hũ 150 g.\nĐăng ký cộng tác viên ở đâu?|Đăng nhập Tài khoản, mở mục cộng tác viên và gửi hồ sơ để quản trị viên duyệt. Hiện hệ thống ghi nhận nguồn đơn, chưa tính hoa hồng.'
}
const news=[
 ['Một hũ cao, khoảng 50 lần pha','Dùng thìa sạch lấy khoảng 3 g cao, cho vào cốc rồi thêm 150–200 ml nước ấm. Khuấy cho tan. Vị đắng nhẫn và hậu hơi mặn nhẹ là đặc điểm của cao hũ Hoàng An. Có thể thêm mật ong tùy khẩu vị.\n\nMột hũ 150 g cho khoảng 50 lần pha theo cách này. Nhớ kiểm tra hạn dùng trên hũ. Cao ống có hướng dẫn riêng trên nhãn.'],
 ['Chọn hộp quà theo số hũ','Hộp xanh ba hũ nặng 450 g, hộp sáu hũ nặng 900 g tính theo khối lượng cao. Bộ quà Tết màu đỏ mang lời chúc năm mới có hai lựa chọn 450 g và 750 g.\n\nCần đặt quà cho nhiều người? Hãy gửi số lượng, mẫu hộp và thời điểm cần nhận qua mục Liên hệ để Hoàng An kiểm tra tồn kho.'],
 ['Hoàng An tại kỳ đánh giá OCOP Lâm Đồng 2026','Trong đợt đánh giá cấp tỉnh đầu tiên năm 2026, Cao Atiso Hoàng An nằm trong chín sản phẩm của bốn đơn vị được hội đồng xem xét. Các chủ thể trình bày về nguyên liệu, quy trình sản xuất, bao bì và định hướng thị trường.\n\nBản tin ghi nhận việc tham gia đánh giá. Hoàng An chưa công bố hạng sao tại đây. Nguồn: Cổng thông tin tỉnh Lâm Đồng, Hội nghị đánh giá, phân hạng sản phẩm OCOP cấp tỉnh đợt 1 năm 2026.']
]
module.exports={items,install(db,tx){
 const run=(s,...a)=>db.prepare(s).run(...a),get=(s,...a)=>db.prepare(s).get(...a)
 // Data-only extension for both SQLite and already migrated PostgreSQL stores.
 run('CREATE TABLE IF NOT EXISTS brand25(k TEXT PRIMARY KEY,v TEXT NOT NULL)')
 tx(()=>{
 if(get("SELECT k FROM brand25 WHERE k='installed'"))return
 const rows=db.prepare('SELECT * FROM products').all()
 for(const [i,[sku,name,spec,price,cat,photos,desc]] of items.entries()){
 const p=rows.find(x=>x.id===i+1)
 const pic=n=>'/ha/'+n+'.webp'
 const v=[name,spec,desc,pic(photos[0]),price*1000,photos.slice(1).map(pic).join('\n'),cat==='Cao ống'?tube:jar,cat,[0,1,2].includes(i)?1:0]
 if(rows.some(x=>x.sku.toUpperCase()===sku))continue
 const original=i<2&&p&&p.image===['/img/hu.png','/img/ong.webp'][i]&&p.name===['Cao Atiso','Cao ống Atiso không đường'][i]&&p.sku==='HA-'+p.id
 if(original&&!p.deleted&&!p.price&&!p.stock&&p.visible&&!p.info&&!p.gallery&&!get('SELECT 1 FROM movements WHERE product=? AND delta<>0',p.id)){
 run('UPDATE products SET name=?,spec=?,description=?,image=?,price=?,gallery=?,info=?,category=?,featured=?,stock=1000 WHERE id=?',...v,p.id)
 }else if(!original&&!rows.some(x=>x.name===name||i===0&&x.name==='Cao Atiso')){
 const staged=rows.length>2||rows.some(x=>x.price||x.stock||x.deleted||!x.visible)
 run('INSERT INTO products(name,spec,description,image,price,gallery,info,category,featured,stock,sku,visible)VALUES(?,?,?,?,?,?,?,?,?,1000,?,?)',...v,sku,staged?0:1)
 }
 }
 const s=Object.fromEntries(db.prepare('SELECT k,v FROM settings').all().map(r=>[r.k,r.v]))
 for(const [k,v] of Object.entries(settings))if(!s[k])run('INSERT OR REPLACE INTO settings VALUES(?,?)',k,v)
 for(const [title,body] of news)if(!get('SELECT id FROM posts WHERE title=?',title))run('INSERT INTO posts(title,body,visible)VALUES(?,?,1)',title,body)
 run("INSERT INTO brand25 VALUES('installed','1')")
 })
}}
