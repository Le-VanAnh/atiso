# Biên bản đánh giá của PM • Hoàng An

Ngày đánh giá 27/12/2026. Đối tượng là mã nguồn chạy trong môi trường thử nghiệm. Mức 9,5/10 chưa được nghiệm thu. Chưa có dữ liệu vận hành và xác nhận từ tài khoản dịch vụ thật. Thứ tự xử lý dựa trên nguy cơ sai tiền, mất dữ liệu và gián đoạn bán hàng.

## Trải nghiệm và bằng chứng

| Vai trò | Kịch bản kiểm tra | Kết quả và giới hạn |
|---|---|---|
| Khách mua | Chromium 390 và 1440 px, tìm kiếm, thêm giỏ, voucher, COD, tra cứu | test-browser19.cjs kiểm tra giá sau giảm. 390 px chủ động cắt phản hồi sau khi DB ghi thành công, tải lại, thử sai và đúng số điện thoại. Máy thử dùng trình duyệt headless. |
| Khách mua | Mạng lỗi, hết hàng, gửi trùng, tài khoản | test-load19.mjs kiểm tra gửi lại cùng mã 20 lần, 30 lượt mua khi còn 9 sản phẩm, tra cứu khác quyền. Chưa mô phỏng đồng thời hai điện thoại đặt cùng nội dung bằng mã khác nhau. |
| Nhân viên | Nhận và xử lý đơn, giao thất bại, chuyển hoàn, kho và đối soát | test-v15.mjs kiểm tra xuất hàng theo hạn, xung đột nhân viên, COD sai số tiền, trả hàng và hoàn lặp. test-ops19.mjs dùng mock GHN kiểm tra sai mã, lỗi, trạng thái lặp, giao thất bại và hoàn hàng. Chưa gửi vận đơn thật. |
| Nhân viên | Vai trò | test-v17.mjs và test-final17.mjs kiểm tra sáu bộ phận, chuyển giao công việc, nhân viên không tự duyệt kiểm kê, thay quyền và khóa phiên. Chromium thử màn hình nhân viên, nghiệp vụ chi tiết thử qua API. |
| CTV | Đăng ký, xét duyệt, lấy link, đơn và hồ sơ | test-v9.mjs kiểm tra từ chối, duyệt, chặn xem chéo, ẩn mã và dữ liệu nhạy cảm trên đơn giới thiệu. test-team.mjs kiểm tra 50 CTV, 10 nhân viên, 3 quản trị. Không phát sinh công nợ hoa hồng. |
| Chủ doanh nghiệp | Doanh thu, chi phí, LTV, đối soát, cảnh báo hoàn tiền | test-v22.mjs kiểm tra 105 khách, 210 đơn hoàn thành, 1 đơn hủy đã thu, hoàn từng phần, chống hoàn trùng. Chỉ ghi nhận số tiền sau khi có chứng từ. Xem Admin → Vận hành hệ thống. |
| Chủ doanh nghiệp | Chi phí quảng cáo, hiệu quả, phân quyền | test-v19.mjs giả lập cả phản hồi thành công và từ chối từ ba kênh, test-reports23.mjs tách quyền, phạm vi ngày, làm mới và hết hạn. Dữ liệu nền tảng thật và sai lệch phân bổ chưa đối chiếu. |
| Quản trị | Khôi phục | test-recovery23.mjs chạy bản V18 gốc với dữ liệu tự tạo, chuyển PostgreSQL, phục hồi SQLite và kiểm tra lại mật khẩu cũ, số tiền, đơn, tệp và dữ liệu tiếng Việt. test-storage23.mjs kiểm tra chữ ký yêu cầu và nội dung PUT tại máy chủ S3 giả lập. |
| Quản trị | An toàn | Kiểm tra quyền truy cập, thu hồi phiên, TOTP, chống phát lại, giới hạn yêu cầu và đồng ý đo lường. Chưa có kiểm định độc lập. Không dùng dữ liệu khách thật. |

## Điều kiện chặn nghiệm thu 9,5

1. **P0 – Giao dịch thật.** Cần tài khoản của doanh nghiệp, đối chiếu chữ ký, giao dịch thất bại, gửi trùng, hủy, COD, hoàn hàng, hoàn tiền và chứng từ. Chưa xác minh đối soát bên ngoài. Chưa nên bật quảng cáo dẫn lượng khách lớn vào website.
2. **P0 – Vận hành.** Cần chạy Docker Compose trên staging độc lập với HTTPS, khóa bảo mật và bản sao được quản lý riêng. Phải diễn tập phục hồi từ kho S3 thật trên máy khác. Chưa đo thời gian gián đoạn thực và mức mất dữ liệu tối đa. Một tiến trình web, một điểm ghi; chưa có tự chuyển dự phòng.
3. **P1 – Hiệu năng.** Kịch bản 5.000 đơn là một chuỗi đợt 50 yêu cầu qua API một CTV. Đo 1.000 GET danh mục cùng lúc riêng. Không gộp hai số này thành 1.000 người đang mua đồng thời. Kết quả dao động khi có tải khác cùng máy. Chưa thử liên tục một ngày, mạng di động và cấu hình máy chủ thật. Báo cáo đầu tiên vẫn nặng.
4. **P1 – Dữ liệu tăng trưởng.** Cần so sánh cùng ngày, múi giờ, loại tiền và tên chiến dịch với báo cáo Meta, Google, TikTok. Xác minh quyền OAuth, chi phí, sự kiện và khử trùng. Chưa thể đánh giá ROAS, tỷ lệ chuyển đổi hay CAC kinh doanh bằng dữ liệu mô phỏng.
5. **P1 – QA đa thiết bị.** Chưa thử Safari iOS, trình duyệt nhúng mạng xã hội, Android thật, khả năng tiếp cận đầy đủ. Bài check-layout.mjs cũ không trả kết quả trong môi trường hiện tại. Bằng chứng giao diện là test-browser19.cjs với Chromium, không phải kiểm thử mọi màn hình.

## Diễn giải log

QA-V19.txt đến QA-V23.txt lưu bằng chứng theo bản. Dòng duplicate key trong quá trình kiểm thử SKU và hoàn tiền là các ca cố tình thử trùng, có kiểm tra HTTP 400. Ghi nhận riêng sự cố ECONNRESET của V22; chưa có căn cứ kết luận nguyên nhân chỉ từ một lỗi. Không so sánh thời gian giữa các lần chạy như thử nghiệm A/B trên máy chuyên dụng.

Có thể chạy lại `node test-recovery23.mjs "../thu-muc-source-V18"` với QA19_PG cục bộ và npm ci. Workflow production-check.yml chạy thủ công trên GitHub khi người vận hành chủ động kích hoạt. Phiên này chỉ kiểm tra cú pháp YAML, không chạy workflow hoặc đẩy mã lên GitHub.

## Thang đánh giá để quyết định mở bán

| Nhóm | Trọng số | Bằng chứng còn thiếu để nhận đủ điểm |
|---|---:|---|
| Giỏ hàng, giao dịch, tồn kho, đổi trả | 25 | Kịch bản qua ngân hàng và hãng vận chuyển thật |
| Quản trị, CRM, nhân viên và CTV | 15 | Nghiệm thu bởi người dùng thật theo từng phòng ban |
| Tracking, phân bổ và tăng trưởng | 15 | Đối chiếu tiền và sự kiện trên tài khoản quảng cáo |
| Dữ liệu, phân quyền và an toàn | 15 | Kiểm định độc lập trên staging |
| Dự phòng, khả năng chịu tải và giám sát | 20 | Khôi phục từ S3 thật, cảnh báo, chịu tải kéo dài và dự phòng |
| UX và khả năng tiếp cận | 10 | iOS, Android và trình duyệt nhúng thực tế |

Mốc 95/100 chỉ được công nhận sau khi đóng các mục P0 và đo được các chỉ tiêu bên ngoài. Không quy đổi số bài test PASS thành điểm kinh doanh.
