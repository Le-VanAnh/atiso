# Atiso Hoàng An: bản lõi chạy thử

Chạy: cài Docker Desktop, mở terminal tại thư mục này, gõ `docker compose up -d --build` (hoặc start.bat). Dừng: `docker compose down`.
Cửa hàng: http://localhost:3000. Quản trị: http://localhost:3000/admin, mật khẩu local `hoangan-local`.
Đổi mật khẩu: chép .env.example thành .env, sửa rồi chạy lại.
Database SQLite tự tạo trong data/. Sao lưu: dừng hệ thống rồi chép thư mục data; khôi phục: chép lại.
Trước khi bán: vào quản trị nhập giá và tồn kho (mặc định 0).

## Chưa có
Tài khoản khách, danh mục/lọc/sắp xếp, trang chi tiết, trang nội dung/blog, đánh giá, voucher, lịch sử kho, phân quyền, cổng VNPay/MoMo/ZaloPay, GHN/GHTK/Viettel Post, GA4, chat, AI chatbot, email/SMS. Dùng Node + SQLite thay cho Next.js/NestJS/PostgreSQL.
Chưa sẵn sàng đưa lên Internet (chưa có HTTPS, giới hạn đăng nhập sai, chính sách pháp lý).
