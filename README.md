# Atiso Hoàng An Đà Lạt • V25.1

**Mở V25.1.md trước khi chạy hoặc nâng cấp**. Dùng Node 24.24.0, chạy node server.js rồi mở http://localhost:3000. Cài mới local admin / hoangan-local. Bằng chứng trong QA-V25.1.txt. ZIP có tài liệu riêng, không công khai.

## Hướng dẫn các phiên bản trước

# Atiso Hoàng An Đà Lạt • V24.1
Đọc V24.1.md và QA-V24.1.txt để xem bản sửa và các giới hạn.
Đọc V24.md để chuyển dữ liệu. Các tài liệu dưới đây theo từng phiên bản.
Đọc V19.md trước khi chạy hoặc chuyển dữ liệu.
Đọc V18.md và V17.md trước khi nâng cấp. Tài liệu V16 bên dưới mô tả các chức năng kế thừa.
**Đọc NGHIEM-THU-V16.md trước khi nhận đơn.**

**Đọc VAN-HANH-V15.md để xem các chức năng mới và giới hạn trước khi nhận đơn.**

**Đọc marketing.md để cấu hình quảng cáo và duyệt CTV.**
**Đọc team.md trước khi cấp tài khoản hàng loạt.**

## Nâng cấp từ V16, v15, v9, v8, v7, v6 hoặc v5

1. Dừng bản cũ bằng stop.bat hoặc docker compose down. Sao lưu toàn bộ thư mục data và tệp .env nếu có.
2. Giải nén V17 vào thư mục mới. Chép bản sao data và .env vào cạnh server.js trước lần chạy đầu tiên. Giữ nguyên bản sao lưu riêng.
3. Chạy V17 theo hướng dẫn dưới đây. Kiểm tra đơn cũ, ảnh tải lên và tồn kho. Tải lại các tab cũ. Nếu cần quay lại bản cũ, dùng bản sao lưu trước nâng cấp.

## Chạy trên máy cá nhân

- Windows với Docker Desktop đang chạy, mở start.bat. Lần đầu cần mạng để tải image Node. Hoặc mở terminal cạnh server.js và chạy `docker compose up -d --build`. Dừng bằng stop.bat hoặc `docker compose down`.
- Nếu có Node.js 24, chạy `node server.js` tại thư mục dự án và dừng bằng Ctrl+C. Không cần npm install. Mặc định Node chỉ lắng nghe trên 127.0.0.1.
- Cửa hàng http://localhost:3000 và quản trị http://localhost:3000/admin
- Khi tạo cơ sở dữ liệu mới, tài khoản admin dùng ADMIN_PASSWORD, mặc định local là hoangan-local. Với Docker có thể sao chép .env.example thành .env và thay mật khẩu trước lần khởi tạo. Với Node trực tiếp dùng node --env-file=.env server.js nếu có .env. Thay .env sau khi tạo không đổi tài khoản cũ. Đổi tại Tài khoản trong Admin.
- Giá và tồn ban đầu bằng 0. Vào Sản phẩm nhập giá và tồn để mở bán. Sản phẩm khôi phục cần bật Hiện trên cửa hàng. Dùng số nguyên, ví dụ 150000 hoặc 150.000.
- Phí giao 35.000 đồng, miễn phí khi tiền hàng trước giảm giá trên 1.000.000 đồng. COD hoặc chuyển khoản kiểm tra thủ công. Thiết lập ngân hàng trong Nội dung và liên hệ. Dịch vụ ảnh VietQR cần Internet và nhận thông tin chuyển khoản để tạo QR.
- Đơn chỉ chuyển trạng thái tiến, cho phép bỏ qua bước. Hủy và hoàn thành là trạng thái cuối. Hủy trả tồn và lượt mã. Không dùng hủy để xử lý hàng trả sau hoàn thành.
- Nếu mất kết nối khi đặt hàng, gửi lại cùng thông tin trong cùng trang. Nếu đã tải lại hoặc sửa thông tin hãy kiểm tra với cửa hàng trước.

## Dùng các chức năng v7

- Khách chọn Tra đơn, nhập mã và số điện thoại. Khi đơn hoàn thành có thể gửi một đánh giá mỗi sản phẩm. Chủ cửa hàng duyệt trong Bài viết & đánh giá. Kiểm tra nội dung và thông tin riêng tư trước khi công khai.
- Kho hàng ghi nhận biến động từ lúc cài v7. Số dư đầu kỳ lấy từ dữ liệu cũ. Nhập số dương để nhập kho, số âm để xuất. Giao diện hiển thị 1.000 biến động gần nhất.
- Khách hàng nhóm đơn theo số điện thoại. Tổng chi tiêu cộng các đơn hoàn thành, bao gồm phí vận chuyển. Ghi chú nội bộ dùng chung cho nhân viên.
- Hỗ trợ trực tuyến qua Tư vấn và Tin nhắn, đồng bộ sau khoảng 4–5 giây khi cửa sổ đang mở. Trình duyệt lưu mã hội thoại trong localStorage. Không dùng máy công cộng cho nội dung riêng tư. Khi thiếu khóa AI hoặc nhà cung cấp không trả lời, hệ thống hiện danh mục và phí giao hàng. Nhân viên xem 500 tin gần nhất.
- Trong Đơn hàng, nhập thủ công hãng và mã vận đơn hoặc dùng GHN. Cập nhật trạng thái xử lý đơn riêng. Đánh dấu thu tiền thủ công chỉ sau khi chủ cửa hàng đã kiểm tra giao dịch. Hủy đơn nội bộ không tự hoàn tiền hay hủy vận đơn bên ngoài.
- Trang sản phẩm có URL /san-pham/ID và dữ liệu có cấu trúc. Có /sitemap.xml và /robots.txt. Đặt SITE_URL đúng tên miền khi triển khai.
- Kết nối & sao lưu hiển thị dịch vụ có cấu hình, không chứng nhận khóa đã hoạt động. Đăng ký và hủy nhận tin lưu trong SQLite. Xem VAN-HANH-V15.md để bật gửi chiến dịch qua Resend và thông báo đơn qua Twilio.

## Kết nối ngoài

Chép .env.example thành .env, sửa các mục cần thiết và khởi động lại bằng start.bat hoặc node --env-file=.env server.js. Không chia sẻ .env, thư mục data hoặc bản sao lưu.

1. SePay. Nhập đúng tài khoản ngân hàng nhận tiền ở Nội dung và liên hệ. Tạo webhook HMAC-SHA256 gửi POST tới https://TEN-MIEN/api/v7/sepay và điền khóa ký vào SEPAY_SECRET. Cần địa chỉ HTTPS công khai, thời gian máy chủ đồng bộ. Giao dịch tiền vào cần đúng tài khoản, số tiền, mã đơn HA và đơn chuyển khoản chưa hủy. Sai số tiền hoặc không khớp mã được ghi để kiểm tra. Đồng bộ sai giờ, sai tài khoản hoặc sai chữ ký sẽ bị từ chối. Kiểm tra giao dịch tại ngân hàng khi có nghi vấn, đặc biệt khi webhook bị mất. Tài liệu https://developer.sepay.vn/en/sepay-webhooks/bao-mat
2. GHN. Điền GHN_TOKEN và GHN_SHOP_ID của môi trường thử nghiệm. Chỉ chuyển GHN_LIVE=yes cùng khóa thật trên cơ sở dữ liệu bán hàng riêng sau khi thử xong. Dùng thông tin gửi của shop GHN, địa chỉ nhận hai cấp. Đơn đã xác nhận, nếu chuyển khoản cần thu đủ. Nhập khối lượng thực cả gói (1–30.000 g) và kích thước cm. Gói tiêu chuẩn, shop trả phí GHN, không cho xem hàng. Phí khách thanh toán theo quy tắc cửa hàng, có thể khác cước GHN. Bấm Đồng bộ GHN để lấy trạng thái. Nếu bị gián đoạn khi tạo, kiểm tra trên GHN, nhập mã đã có hoặc chỉ mở khóa sau khi xác minh chưa có vận đơn. Tài liệu https://developer.ghn.vn/en/docs/order/create
3. OPENAI_API_KEY và OPENAI_MODEL bật trả lời AI. Câu hỏi ở chế độ tự động, danh mục công khai, số lượng tồn và FAQ được chuyển cho nhà cung cấp. Có thể phát sinh phí. Hãy đánh giá nội dung và chính sách riêng tư trước khi bật.
4. GA_ID dạng G-... chỉ tải GA4 khi người dùng chọn Cho phép thống kê. Có theo dõi lượt trang, nhấp thêm giỏ và mua hàng. Không dùng GA4 để đối soát doanh thu.

## Sao lưu và phục hồi

Máy chủ sao lưu SQLite khi chạy lần đầu mỗi ngày UTC, kiểm tra mỗi giờ. Có nút Sao lưu ngay trong Kết nối & sao lưu. Giữ 14 bản mới nhất trong data/backups. Các bản .db này không chứa tệp tải lên. Sao chép data/up và các bản .db sang thiết bị khác định kỳ. Khi khôi phục, tắt máy chủ, sao lưu nguyên thư mục data hiện tại, đặt bản .db cần phục hồi vào thư mục data sạch với tên shop.db, chép lại up rồi khởi động. Không ghi đè cơ sở dữ liệu đang mở.

## Kiểm thử

Với Node 24 chạy lần lượt node test.mjs, node test-v7.mjs, node test-v9.mjs, node test-v15.mjs và node test-team.mjs, hoặc mở test-all.bat. Dùng dữ liệu thử biệt lập. Xem VAN-HANH-V15.md. Trên Windows có Node 24 và Edge/Chrome, chạy test-layout.bat để thử lại chiều rộng trang.

## Bằng chứng gần nhất

Đọc NGHIEM-THU.md và QA-V24.txt. Các phiên bản cũ được lưu để đối chiếu. Với bản mới, thông tin V24.md và V19.md được ưu tiên hơn hướng dẫn các bản cũ. Tài liệu QA là số đo thử, không phải cam kết dịch vụ.
