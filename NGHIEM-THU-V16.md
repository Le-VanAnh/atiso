# ATISO HOÀNG AN · V16 Growth Ready
## Nâng cấp và nghiệm thu kỹ thuật — 26/12/2026

Bản nâng cấp trực tiếp từ source V15, giữ dữ liệu và luồng nghiệp vụ SQLite. Chạy bằng Node 24, Docker Compose tùy chọn. Không đưa dữ liệu khách, khóa API hoặc dữ liệu giá/tồn thử vào ZIP.

### Bàn giao và chạy
1. Dừng V15, sao lưu nguyên thư mục data và .env ra nơi riêng trước khi chuyển.
2. Giải nén V16, chép bản sao data và .env (nếu đang dùng V15). Không ghi đè data cũ bằng data demo.
3. Windows: Docker Desktop + start.bat, hoặc mở CMD cạnh server.js chạy node server.js (Node 24, không npm install). Nếu có .env, chạy node --env-file=.env server.js.
4. http://localhost:3000 — cửa hàng; /admin — quản trị; /tai-khoan — khách; /ctv — CTV đã đăng nhập.
5. Admin khởi tạo local: admin / hoangan-local nếu không có ADMIN_PASSWORD. Mật khẩu cũ được giữ nếu dùng data V15. Đổi ngay.
6. Nhập giá/tồn thật, nội dung, liên hệ, điều khoản, ảnh thực tế. Sản phẩm seed chưa có giá/tồn, không nhận đơn. Ảnh cao nguyên là minh họa AI, không phải bằng chứng vùng nguyên liệu. Ảnh cao ống giữ nhãn minh họa từ V15; thay ảnh thật nếu có.

### Thay đổi V16
- Storefront: hero riêng, bảng màu heritage, ảnh atiso, navigation sticky, product cards, menu và thanh mobile, giỏ hàng responsive, câu chuyện, footer và trạng thái rỗng kiến thức.
- Admin: menu nhóm chức năng, dashboard biểu đồ, thẻ KPI, bộ lọc và trạng thái đơn; mobile drawer. CTV: chọn theo tên/SKU, ảnh, tăng giảm số lượng, form tối ưu PC/mobile, giấy tờ PDF phân quyền. Giữ đăng ký khách, duyệt CTV, khóa tài khoản, nguồn đơn/referral, không tính hoa hồng.
- Security: cấu hình TOTP riêng mỗi owner, chống dùng lại mã một lần, giới hạn request theo địa chỉ kết nối, headers mới. Vẫn có hạn chế session RAM, proxy IP chung, chưa pentest.
- Growth: GTM tùy chọn, Meta CAPI Purchase hàng đợi SQLite, event ID trùng mã đơn để dedup browser/server, chỉ phát nếu consent và không phải đơn CTV nhập tay. Hash điện thoại, retry tối đa 5 lần; không phát khi chưa có cấu hình đầy đủ. Purchase ở đây nghĩa là đơn được tạo, không phải thanh toán thành công; đối chiếu doanh thu hoàn thành trong Admin.
- Ops: giữ 3 admin, 10 staff, 50 CTV. Thêm index điện thoại và tìm mã/điện thoại chính xác; tìm tự do vẫn scan. Backup nhất quán SQLite + upload, manifest SHA256 và kiểm tra DB. CI mẫu.

### Bật tích hợp
Đọc VAN-HANH-V15.md, marketing.md và .env.example. Không bật provider live trước khi khai báo thông tin thật; test trên staging. GA_ID, GOOGLE_ADS_ID/LABEL, META_PIXEL_ID, GTM_ID; tránh tạo tag Purchase trùng trong GTM. META_CAPI_TOKEN, META_GRAPH_VERSION (phiên bản được Meta hỗ trợ do chủ tài khoản chọn), META_TEST_EVENT_CODE chỉ staging; cần SITE_URL HTTPS. CAPI chưa được kiểm thử qua tài khoản Meta thật. Không bật CAPI cho chiến dịch tối ưu tiền đã thu nếu chưa sửa trigger thành paid/completed. Xem hàng đợi bằng GET /api/admin/meta16 với token admin; không cấp token cho CTV.
TOTP: mỗi owner có secret base32 riêng tối thiểu 20 byte, lưu ngoài repo, nhập ADMIN_TOTP_JSON={"admin":"<SECRET>"} và cấu hình tương ứng trong authenticator theo TOTP SHA1 6 số 30 giây. Bật REQUIRE_ADMIN_TOTP=yes sau khi thử từng owner và chuẩn bị phương án khôi phục offline. Không chia sẻ seed. Staff/CTV không bắt buộc TOTP. Khôi phục quyền: chủ server thay secret và khởi động lại; không xóa bảng chống replay.
Thanh toán VNPay/MoMo/ZaloPay/SePay, GHN, OpenAI, Resend/Twilio theo tài liệu V15; phần lớn chưa được nghiệm thu live. Đối soát thực tế bằng dịch vụ thật. Không đưa API keys vào ZIP/git.

### Kết quả test (local Node 24)
- test.mjs: PASS 49 API responses + 3 pages; storefront, 8 admin tabs DOM simulation.
- test-v7.mjs: PASS 46 API responses, mock provider, SEO, SQLite restore.
- test-v9.mjs: PASS 36 API responses + ad tags simulated.
- test-v15.mjs: PASS 65 API responses, FEFO, staff collision, returns, finance, channels, signed sandbox IPN.
- test-team.mjs: PASS 63 users (3 owner, 10 staff, 50 partner), PDF, permission negatives, 500 unique orders, 130 admin reads concurrently, stock, session revocation, pagination. First run V16 4.20 s / p95 352 ms; regression after QA corrections 5.54 s / p95 703 ms. Synthetic isolated machine, not SLA or production traffic.
- test-v16.mjs: PASS TOTP valid/absent/replay, role exemption, request limit, CAPI consent, dedup, hash. No real external network call.
- Browser Chrome: 320, 390, 768, 1440px, shop, product detail, chat, 21 admin tabs (84 checks) no reported horizontal overflow or admin message error, LAYOUT_PASS after waiting for async quote. Real screenshots shop/admin/CTV desktop + mobile. CTV shown with test account, no live order. Browser check does not cover every button and accessibility.
- Backup: VACUUM INTO, files and manifest generated, PRAGMA integrity_check ok on fixture; not disaster recovery drill.
- Fixes through QA: mobile duplicate cart overlay, contrast logout, knowledge empty state, async checkout wait in test harness.
- Docker deployment, real payment, shipping, Meta/Google conversion verification, mobile physical device, security penetration test not executed here.

### Kiến trúc hiện hành và giới hạn scale
Node HTTP server + modular service files (orders, team, members, operations, features, payment, mail, SEO, marketing16/security16), SQLite WAL and transactions, static storefront/admin/CTV, persistent data volume. One writer instance only; no multi-instance session or workers. SQLite remains intentionally compatible with V15. PostgreSQL/Redis/S3/Nginx architecture originally requested is NOT deployed in this release. Do not claim high availability.
For 500 orders/day use one monitored instance with SSD, TLS reverse proxy and private port, daily encrypted offsite copy. Before running backup tool stop app and run node tools/backup.cjs NEW_DIRECTORY; manifest stores counts and hashes. Restore by verifying hashes, staging restart from copy, then migration during maintenance; never copy only shop.db from live WAL. Include .env separately. Load test at expected traffic after choosing host, watch p95, database size, CPU, queue failures, disk and uptime. Add alerts and logs outside app; cloud monitoring not configured here.
Growth plan: when database scan or lock latency rises, first add suitable indexes/summary tables and bounded exports, then migrate each repository to PostgreSQL with transactional compatibility, data checksum/count reconciliation, migration rehearsal & rollback. Move sessions and rate limits to Redis and uploads to private object storage; use worker leases/outbox retry with observability. Separate web/worker only after atomic order/inventory/refund tests and restoration rehearsal. Scale traffic through CDN/proxy after verifying origin and rate limits. Current in-process rate limiter is per socket; reverse proxy needs own per-client limit, never blindly trust forwarded headers.

### PM score (internal, not independent certification)
UI/UX 8.0 (20%); commerce 8.3 (25%); growth 7.2 (20%); security 6.8 (15%); scale & reliability 7.2 (15%); delivery & QA 8.0 (5%). Weighted 7.62/10. Target 8.5 not reached: production tests, external providers, security audit, PostgreSQL/Redis migration and real traffic/backup recovery verification remain. Not a market comparison or external audit.
