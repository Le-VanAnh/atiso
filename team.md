# Hoàng An v9 · Vận hành đội bán hàng

1. Dừng bản cũ. Sao lưu nguyên thư mục data, kể cả tệp WAL nếu có, và .env. Chép bản sao vào cùng cấp server.js của v9. Không dùng chung data giữa hai phiên bản đang chạy.
2. Chạy start.bat với Docker Desktop hoặc node server.js với Node 24. Vào /admin và đổi mật khẩu quản trị mặc định ngay khi khởi tạo mới. Xác nhận sản phẩm có giá và tồn.
3. Có thể tạo từng người tại Tài khoản. Để tạo hàng loạt, sau khi đã khởi tạo DB, dừng web rồi chạy setup-team.bat nếu dùng Docker hoặc node provision.cjs nếu dùng Node. Lệnh tạo bù đủ 3 admin (tính cả admin gốc), 10 nhân viên, 50 CTV đang hoạt động. Không xóa người có sẵn, không đặt trần, không bật lại người bị khóa. Chỉ chạy khi thực sự cần cấp bù.
4. Lệnh tạo tệp data/accounts-....csv chứa mật khẩu ngẫu nhiên của riêng tài khoản mới. Chuyển riêng từng dòng cho đúng người rồi xóa CSV trước khi sao lưu hoặc chia sẻ. Khởi động lại web. Mọi người đăng nhập tại /admin. Với CTV hệ thống tự chuyển tới /ctv. Đổi mật khẩu cá nhân khi đăng nhập lần đầu.
5. Admin có toàn quyền kể cả cấp quyền, tài chính và phát hành PDF. Nhân viên giữ chức năng v7 về đơn, kho, sản phẩm, mã giảm giá, báo cáo, khách hàng, chat và vận đơn thủ công. CTV tạo đơn theo giá cửa hàng và tải hồ sơ đang phát hành. CTV không có danh sách đơn, CRM, quản lý kho, báo cáo, cài đặt hay quyền upload. Cửa hàng công khai vẫn cho khách lẻ mua không đăng nhập. Đơn qua cổng CTV mới được gắn người tạo.
6. Hồ sơ CTV nhận PDF đã duyệt tối đa 10 MB/tệp. Không có giấy tờ thật đi kèm. Tài liệu lưu trong SQLite, có trong bản sao lưu. Thu hồi chặn lượt tải mới, không xóa bản người nhận đã lưu. Chỉ tải lên tài liệu tin cậy được phép chia sẻ cho toàn bộ nhóm. Nhật ký ghi người đăng, thu hồi và tải.
7. Tìm theo mã, tên, điện thoại hoặc tên đăng nhập CTV. Danh sách 20 đơn/trang. Xuất CSV lấy hết các trang theo bộ lọc, nên chọn kỳ ngắn và xuất lúc ít đơn phát sinh. CRM 50 khách/trang. Chỉ số hôm nay theo giờ Việt Nam. Không khóa bán khi vượt 500 đơn.
8. Một tiến trình Node, một SQLite trên đĩa cục bộ. Dùng cho kiểm thử local, không mở thẳng cổng 3000 ra Internet. Muốn truy cập từ xa cần máy chủ, HTTPS, chính sách bảo vệ tài liệu và kiểm tra quyền trên môi trường thật. Các dịch vụ ngoài vẫn cần cấu hình riêng.

## Kiểm thử

Chạy node test.mjs, node test-v7.mjs, node test-team.mjs. Bộ cuối dùng cổng 39106, tự tạo DB tạm, chạy cấp quyền và đăng nhập 63 người. 10 lượt, mỗi lượt 50 CTV gửi đơn cùng 13 lượt đọc danh sách. Kiểm tra 500 mã duy nhất, tồn cuối, phân quyền, tải PDF thử, thu hồi, phân trang, số dư, xung đột trạng thái và khóa phiên. Không gọi dịch vụ đối tác thật. Đây là thử tải ngắn trên localhost, không cam kết năng lực hạ tầng hoặc độ bền dài hạn.
