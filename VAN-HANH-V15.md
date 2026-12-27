# Hoàng An v15 · Hướng dẫn vận hành

Đọc README.md để cài, team.md để tạo nhân sự và marketing.md để cấp quyền CTV. Bộ mã chạy một tiến trình Node.js 24, SQLite WAL và ổ đĩa bền vững. Giữ kiến trúc v9 để nâng cấp tại chỗ. Không cần npm. Không chạy nhiều bản dùng chung tệp DB.

## Lần đầu mở

1. Máy mới dùng Docker Desktop và start.bat trong thư mục có server.js, hoặc chạy node server.js. Khi dùng dữ liệu cũ phải chép bản sao data và .env trước lần chạy đầu. /healthz trả version 15. Chỉ chạy bản thử trên máy riêng. Tắt thử nghiệm khi mở bán.
2. Đăng nhập /admin và đổi mật khẩu. Nếu khởi tạo sạch và không dùng .env thì dùng admin và hoangan-local. Nếu sao chép .env.example, hãy thay ADMIN_PASSWORD trước lần chạy đầu tiên. Tài khoản cũ giữ mật khẩu cũ.
3. Nhập giá, ảnh thật, thông tin nhãn, liên hệ, phí, chính sách và kho đúng thực tế. Hai sản phẩm ban đầu có giá và tồn 0. Kiểm tra đặc biệt ảnh minh họa cao ống trước khi bật bán và chạy quảng cáo. Đặt thử một đơn và hủy trên dữ liệu thử.
4. Khi chuyển từ v9, dữ liệu tồn cũ thuộc phần ngoài lô. Đơn cũ không tự hết hạn và chưa có giá vốn. Nếu phân bổ lại tồn cũ, xuất điều chỉnh số lượng tương ứng trước khi nhập lô. Nếu không làm vậy có thể tính trùng tồn.

## Làm việc hằng ngày

- Sản phẩm tạo từng quy cách riêng. SKU & giá bán gán mã duy nhất, nhóm chung, tên biến thể, giá vốn ngoài lô và giá giảm theo ngày Việt Nam. Có thể dán tối đa 300 dòng đã cập nhật từ Excel. Giữ ID và đủ cột. Một dòng sai sẽ hủy cả lần cập nhật.
- Lô & hạn dùng cộng vào kho. Giao dịch ưu tiên lô còn hạn gần nhất, sau đó hàng ngoài lô. Ngày hết hạn vẫn tính được bán trong ngày. Lô quá hạn bị trừ khỏi lượng khả dụng. Xuất lô khi xử lý hàng hỏng. Tồn kho tổng có thể cao hơn số bán được.
- Đơn hàng trừ tồn ngay khi tạo. Đơn không phải COD còn mới, chưa thu tiền và chưa có vận đơn sẽ hủy sau HOLD_MINUTES, mặc định 60, từ 5 đến 10080. Quét mỗi phút và khi khởi động. Kiểm tra chuyển khoản trễ. Không để đơn chuyển khoản thủ công chờ lâu hơn thời gian giữ hàng.
- Chọn các đơn trên một trang để phân công, nhận đơn, chuyển trạng thái hoặc in. Admin có thể giao lại. Nhân viên nhận đơn chưa phân công. Nếu hai người cùng nhận, người sau thấy lỗi. Nhân viên vẫn xem được danh sách chung. Ô lọc dùng đúng tên đăng nhập. Xem Nhật ký & lô hàng trong đơn để kiểm hàng.
- Các bước thường dùng gồm xác nhận, đóng gói, chờ lấy, đang giao và hoàn thành. Khi giao thất bại có thể giao lại hoặc chuyển Đang hoàn. Với đơn có vận đơn, xử lý bên hãng trước và chỉ hủy sau khi hàng thực sự về, vì hủy sẽ hoàn toàn bộ tồn. Nếu hàng hỏng, xuất điều chỉnh ngay. Đồng bộ GHN khi bấm nút, trạng thái nội bộ do người vận hành xác nhận. Hãng khác nhập vận đơn thủ công.
- Đối soát nhận COD trên đơn hoàn thành. Điền tổng tiền thu hộ, phí thực tế và mã duy nhất từng đơn. Nếu chung bảng kê, dùng mã bảng kê kèm mã đơn. Dùng mục sửa phí cho giao dịch khác. Giá trị thu sau hoàn tính theo ngày đặt, gồm phí khách trả. Chi phí thiếu được xem là 0. Số còn lại chỉ là ước tính, chưa điều chỉnh vốn hàng hoàn và các chi phí ngoài hệ thống.
- /tai-khoan cho khách hủy đơn mới chưa thu tiền, gửi yêu cầu đổi hoặc trả nguyên đơn đã hoàn thành. Nhân viên có thể ghi nhận hộ. Admin duyệt, nhận hàng, chọn nhập lại nếu đủ điều kiện, thực hiện đổi hoặc hoàn bên ngoài rồi đóng yêu cầu. Đơn đổi thay thế tạo thủ công. Đối soát chỉ ghi nhận tiền đã hoàn với mã tham chiếu duy nhất, có thể ghi nhiều lần trong giới hạn số đã thu.
- Khách đăng ký làm CTV trong tài khoản. Admin duyệt hồ sơ, khóa hoặc mở tài khoản. CTV chỉ dùng cổng đặt hàng và tải hồ sơ PDF được cấp. Link giới thiệu nằm ở tài khoản khách được duyệt. Không tính hoa hồng hay tạo ví tiền.

## Quảng cáo

Trong Chiến dịch tạo trang đích, ví dụ /?landing=tet&utm_source=facebook&utm_medium=cpc&utm_campaign=tet. Gắn thêm ref từ link CTV nếu cần. Để dừng, mở trang, bỏ Xuất bản và lưu. Tạo voucher trước rồi thêm điều kiện theo ngày, SKU có trong giỏ, email đã xác minh hoặc miễn ship. Giảm giá tính trên tổng hàng, điều kiện SKU chỉ kiểm tra có mặt.

Tab Hiệu quả lấy chi do admin nhập theo ngày, nguồn, chiến dịch. Nhập lại cùng khóa sẽ thay tổng chi. ROAS lấy tiền đơn hoàn thành sau số tiền đã hoàn chia cho chi đã nhập. Không có đồng bộ chi phí tự động. Phiên đo là phiên trình duyệt đã đồng ý, tách theo ngày và chiến dịch. Chưa phải tổng số khách truy cập. Có thể xuất CSV mã nhấp lưu cùng đơn hoàn thành để đối chiếu. Cần ánh xạ cột trước khi nhập vào nền tảng quảng cáo. Không tự gửi chuyển đổi ngoại tuyến.

Feed tại /products.xml gồm sản phẩm công khai có giá và ảnh. SITE_URL phải trỏ về tên miền thật. Duyệt lại hình, định danh, chính sách giao hàng, nội dung và kiểm tra trên công cụ chẩn đoán của nền tảng trước khi quảng cáo. Chưa kiểm tra duyệt feed. Ghi nhận Purchase lúc tạo đơn, kể cả chưa thu tiền. Không dùng số Purchase để kết luận đã thu đủ.

## Cấu hình thêm trong .env

- Dùng miền HTTPS ở SITE_URL. PAY_MODE=off là mặc định. Dùng sandbox trên DB thử tách biệt, dùng live với khóa thật sau khi thử và đối soát. Chỉ phương thức đủ biến cấu hình mới hiện. Kết quả chuyển hướng của trình duyệt không tự đánh dấu đã thanh toán.
- VNPAY dùng VNP_TMN, VNP_SECRET và IPN GET /api/v15/pay/vnpay. MoMo dùng MOMO_PARTNER, MOMO_ACCESS, MOMO_SECRET với IPN POST /api/v15/pay/momo. ZaloPay dùng ZALO_APP, ZALO_KEY1, ZALO_KEY2 với callback POST /api/v15/pay/zalopay. Ghép các đường dẫn vào SITE_URL, đăng ký với nhà cung cấp và kiểm tra chữ ký, số tiền, đơn trùng, thông báo muộn. Bộ kết nối mới chỉ qua kiểm thử mô phỏng. Không dùng khóa thử trên dữ liệu bán thật.
- RESEND_KEY và MAIL_FROM thuộc miền đã xác minh để gửi email xác minh, đặt lại mật khẩu và cập nhật trạng thái. Link một lần hết hạn sau 30 phút. Chỉ gửi trạng thái tới tài khoản đã xác minh. Trong Chiến dịch, nút gửi sau xác nhận sẽ xếp hàng thư cho toàn bộ người đã đăng ký. Hủy nhận tin tại cửa hàng. Giỏ hàng tài khoản trên 1 giờ chỉ hiện để xem, chưa tự gửi nhắc.
- TWILIO_SID, TWILIO_TOKEN, TWILIO_FROM và SMS_ORDERS=yes bật SMS giao dịch có phí. Phải kiểm tra khả năng gửi tại Việt Nam và quyền nhận trước khi bật. Không gửi SMS quảng cáo. Hàng đợi thử tối đa ba lượt. Trạng thái đã gửi chỉ phản ánh nhà cung cấp chấp nhận yêu cầu. Không tự gửi lại khi phục hồi DB cũ nếu chưa kiểm tra outbox. Tắt toàn bộ kết nối trong bản phục hồi thử.
- Tùy chọn NODE_ENV=production kiểm tra HTTPS, mật khẩu admin mặc định và chặn PAY_MODE=sandbox. Dùng reverse proxy TLS có giới hạn truy cập, không mở trực tiếp cổng 3000. Đặt giới hạn theo IP, đặc biệt đăng nhập, đặt hàng, reset và chat. Lưu bản sao DB và ảnh ngoài máy. Phân quyền thư mục data và .env. Kiểm tra quyền riêng tư, dữ liệu cá nhân và điều kiện kinh doanh trước khi công khai.

## Kiểm thử và giới hạn

Bộ thử Node dùng dữ liệu tạm, gồm tranh mua, từ chối đơn chưa thu tiền, đơn trùng, duyệt CTV, cô lập quyền, lô, hoàn kho, đối soát, hiệu quả quảng cáo, callback ký với khóa giả và hết hạn khi khởi động lại. test-team.mjs mô phỏng 3 admin, 10 nhân viên, 50 CTV đăng nhập, 500 đơn cùng 130 lượt đọc trên máy cục bộ. Không mô phỏng cả ngày, lưu lượng khách quảng cáo hay hạ tầng của cửa hàng.

Kiểm tra trên Chrome với dữ liệu mẫu ở 320, 390, 768, 1440 px cho trang cửa hàng, chi tiết, giỏ, chat và các tab admin không ghi nhận tràn ngang. Chưa kiểm tra mọi trạng thái mở rộng, thiết bị vật lý, Windows, Docker Desktop, máy in, dịch vụ thật, rà soát bảo mật độc lập hay tải trên máy chủ bán hàng. Đây là bản chạy cục bộ. Chưa triển khai lên Internet.
