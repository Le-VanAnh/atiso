# Hoàng An v15 · Tài khoản, cộng tác viên và nguồn đơn

Giữ nguyên bản v8 và sao lưu data trước khi nâng cấp. Khi chạy v9 lần đầu, hệ thống thêm bảng tài khoản khách, hồ sơ, link và thông tin nguồn đơn. Tệp .env cũ vẫn dùng được. Bổ sung các biến mới theo .env.example khi cần.

## Bắt đầu

1. Khách vào /tai-khoan, đăng ký bằng email, số điện thoại, mật khẩu. Phiên khách lưu theo tab tối đa 24 giờ, bị xóa khi khởi động lại máy chủ. Đơn mua trong phiên được gắn tài khoản. Không tự nhận đơn mua nhanh theo email hoặc số điện thoại trùng. Lưu được một địa chỉ chi tiết, chọn tỉnh và xã lúc thanh toán.
2. Khách chọn Đăng ký làm CTV, gửi kênh và thông tin giới thiệu. Admin vào Duyệt CTV & khách, chọn hồ sơ chờ duyệt. Khách tải lại trang để xem quyết định. Nếu từ chối có thể gửi lại. Nếu duyệt, khách có link riêng và nút mở cổng CTV. Không tự động cấp quyền nhân viên.
3. Nhân sự & CTV quản lý tài khoản nội bộ. Khóa quyền CTV vẫn giữ tài khoản mua hàng. Khóa toàn bộ khách ở Duyệt CTV & khách sẽ hủy phiên, chặn vào cổng và ngừng ghi nhận link mới. CTV cũ được cấp trực tiếp vẫn đăng nhập ở /admin. Admin lấy link cho CTV cũ trong Nguồn đơn. Không tính hoa hồng hay tạo nghĩa vụ thanh toán.
4. Duyệt thủ công cần xác minh danh tính và kênh liên hệ. Chưa tích hợp xác minh email, OTP hoặc khôi phục mật khẩu khách qua email. Không gửi giấy tờ riêng qua ô giới thiệu. Chỉ phát hành PDF được phép chia sẻ toàn nhóm.

## Nguồn đơn

- Admin chọn Nguồn đơn, tạo đường dẫn theo đối tác, nguồn, kênh, chiến dịch, nội dung. Ví dụ /?ref=MA_THAT&utm_source=tiktok&utm_medium=affiliate&utm_campaign=qua_tet&utm_content=clip01. Đổi tên miền local thành tên miền bán hàng trước khi chia sẻ. Không đưa thông tin khách hàng vào URL.
- Lần truy cập có tham số gần nhất trên trình duyệt thay thế toàn bộ nguồn cũ trong 30 ngày. Lượt trực tiếp giữ nguồn chưa hết hạn. UTM được ưu tiên. Nếu thiếu utm_source, gclid/gbraid/wbraid gợi ý Google, fbclid gợi ý Facebook. Những dấu hiệu này không chứng minh là quảng cáo trả phí. Link có ref hợp lệ mới gắn CTV, loại trừ tự giới thiệu trong cùng tài khoản. CTV nhập tay ghi riêng. Nguồn đơn cũ không hồi tố.
- Ghi nguồn nội bộ bằng localStorage độc lập với quyền gửi sự kiện cho bên thứ ba. Không theo dõi xuyên thiết bị, không kết nối API các mạng affiliate. Nguồn và tên chiến dịch do URL cung cấp, dùng để tham khảo. Xem chi tiết trong CSV đơn hàng, nhập tổng chi theo ngày ở tab Hiệu quả để tính ROAS trên đơn hoàn thành.
- Cấu hình .env với GA_ID, META_PIXEL_ID dạng số, GOOGLE_ADS_ID dạng AW-123456 và GOOGLE_ADS_LABEL của hành động chuyển đổi. Chạy lại máy chủ. Chỉ nạp thẻ khi khách đồng ý tại cửa hàng. Có PageView, xem chi tiết, thêm giỏ, bắt đầu điền thanh toán, tìm kiếm và đặt hàng. Purchase ghi khi máy chủ nhận đơn, gồm cả COD và chuyển khoản chưa đối soát. Không gửi đơn nhập trong cổng CTV, không tự điều chỉnh đơn hủy. Doanh thu trên báo cáo nội bộ chỉ cộng đơn hoàn thành, gồm phí giao hàng. Hãy kiểm tra sự kiện bằng tài khoản thử trước khi tối ưu quảng cáo. Chưa có Meta CAPI hay nhập chuyển đổi ngoại tuyến.
- Chạy node test-v9.mjs để kiểm tra vòng đời hồ sơ, nguồn, quyền, thẻ quảng cáo mô phỏng. Không dùng số liệu local làm căn cứ chạy chiến dịch thật.
