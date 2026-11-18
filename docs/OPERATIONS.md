# Vận hành bản thử nghiệm

## Những bước đã chuẩn bị và những bước cần người vận hành

`compose.production.yaml` là cấu hình độc lập, không ghép với Compose local.
Chỉ proxy mở 80/443. Web 8767 và AI 8768 ở mạng Docker nội bộ.
AI không nhận APP_SECRET, không mount database và không cần quyền ghi dữ liệu.
Production tắt đăng ký công khai và yêu cầu có tài liệu duyệt phù hợp trước khi gọi AI.

Người vận hành cần domain trỏ về máy chủ, cổng 80/443 thông, nguồn tài liệu được
kiểm tra, tài khoản admin, ngân sách nhà cung cấp và địa điểm lưu backup ngoài máy.
Không đưa dữ liệu người dùng thật vào môi trường test.

## Chuẩn bị máy chủ

1. Dùng checkout riêng cho production. Giữ `.env` ngoài Git, quyền đọc hạn chế.
   APP_SECRET phải giữ đúng nếu phục hồi dữ liệu cũ; đổi tùy tiện sẽ hỏng đăng nhập
   và key mã hóa. Dùng AI_SERVICE_TOKEN ngẫu nhiên riêng, tối thiểu 32 ký tự.
2. Tạo thư mục dữ liệu production cho UID 10001 (container chạy không có quyền root).
   Ví dụ với thư mục mới: `install -d -m 700 -o 10001 -g 10001 backend/data`.
   Nếu nhập dữ liệu cũ, sao chép sang thư mục mới và kiểm tra quyền của toàn bộ file.
   Không thay quyền hoặc xóa thư mục dữ liệu đang chạy trong checkout phát triển.
3. Trong `backend/.env`, đặt APP_SECRET, DATABASE_PATH=data/app.sqlite3,
   DAILY_AI_LIMIT, AI_MAX_CONCURRENT và AI_REQUEST_TIMEOUT phù hợp ngân sách/tải.
4. Tạo `deploy/production.env` (không commit) với APP_DOMAIN, AI_SERVICE_TOKEN,
   RELEASE_TAG. Không dùng giá trị mẫu làm bí mật. AI_SERVICE_TOKEN truyền cho cả hai
   dịch vụ từ file này. Backup encryption key lưu riêng, không cùng bộ backup.
5. Chạy `docker compose --env-file deploy/production.env -f compose.production.yaml config --quiet`.
   Nếu subnet 172.30.86.0/24 trùng mạng máy chủ, đổi subnet và IP proxy cùng với
   `--forwarded-allow-ips`. Web chỉ tin header chuyển tiếp từ đúng IP proxy.

## Khởi tạo admin trước khi mở proxy

Build và chạy AI: `docker compose --env-file deploy/production.env -f compose.production.yaml up -d --build ai-service`.
Chạy web một lần có cổng chỉ bind loopback:

```sh
docker compose --env-file deploy/production.env -f compose.production.yaml run --rm -p 127.0.0.1:8767:8767 web
```

Truy cập qua SSH tunnel `ssh -L 8767:127.0.0.1:8767 user@server`, mở
http://127.0.0.1:8767/login và tạo admin. Giữ Host/Origin localhost ở bước này.
Dừng tiến trình bootstrap sau khi tạo xong, rồi:

```sh
docker compose --env-file deploy/production.env -f compose.production.yaml up -d --build
```

Kiểm tra domain HTTPS, đăng nhập, cookie Secure/HttpOnly/SameSite, Origin và IP
người dùng phía sau proxy. Đừng bật trust mọi proxy bằng dấu `*` trên mạng công khai.
Caddy tự cấp chứng chỉ khi domain và mạng đáp ứng; đây không phải xác nhận domain
của bạn đã có chứng chỉ. Không mở 8767/8768 ở firewall công khai.

## Kiểm tra sau phát hành

- `/api/health`: web còn phản hồi. `/api/ready`: DB và AI service phản hồi;
  `knowledgeReady` cho biết có ít nhất một tài liệu duyệt, không xác nhận độ đúng.
- `/ready` của AI chỉ kiểm tra tiến trình/cấu hình; kiểm tra OpenRouter qua trang admin.
- Trong admin: tạo tài khoản thử, thêm bản nháp tài liệu, duyệt nội dung phù hợp,
  thử chat có nguồn, giọng đọc, báo cáo sai và xem lịch sử sau tải lại.
- SSE phải hiện từng phần, nút dừng phải giải phóng lượt đang chạy; thử AI bị tắt.
- `/api/admin/operations` (chỉ admin): số request/lỗi/thời gian xử lý cộng dồn của
  tiến trình web, yêu cầu AI đang chạy, báo cáo mở và số tài liệu duyệt.
- JSON logs chỉ chứa request ID/phương thức/status/thời gian; không ghi query, body,
  token reset hoặc key. Tắt access log mặc định của Uvicorn để tránh lộ query string.
- Giám sát bên ngoài: HTTPS uptime, 5xx, độ trễ, dung lượng đĩa, tuổi bản backup.
  Đấu nối cảnh báo đến kênh của người vận hành khi kênh đó được cung cấp.

## Giới hạn và quản lý ngân sách

Mặc định tối đa 8 yêu cầu AI đồng thời và 500 yêu cầu/ngày toàn hệ thống.
Đây là giới hạn số yêu cầu, không phải cam kết giới hạn hóa đơn bằng tiền.
Đặt thêm giới hạn chi tiêu trên tài khoản nhà cung cấp và kiểm tra giá/model trước
khi bật model trả phí. Không có chuyển tự động sang model trả phí.
Không cam kết độ sẵn sàng của model miễn phí. Thời gian chạy AI mặc định 90 giây;
job hết hạn được phát hiện, hoàn quota một lần, và mở khóa.

Chạy một instance web và một instance AI trong pilot. SQLite/FTS5 được giữ để
vận hành đơn giản. Chỉ mở rộng sau đo tải; không tăng số instance tùy tiện vì
metrics/admission của AI hiện nằm trong từng tiến trình.

## Sao lưu và phục hồi

Tạo key ngẫu nhiên một lần trên máy vận hành bằng `openssl rand -base64 32 > /secure/backup.key`,
đặt quyền 600 và lưu bản sao key ở địa điểm bảo vệ riêng. Mất key sẽ không giải mã được backup.
Lệnh `/secure/...` là ví dụ vị trí do người vận hành chọn, không do ứng dụng tự tạo.

```sh
backend/.venv/bin/python scripts/backup.py --bundle --key-file /secure/backup.key
backend/.venv/bin/python scripts/restore.py backups/<ten>.hcbackup /srv/restore-drill --key-file /secure/backup.key
```

Bundle gồm snapshot SQLite nhất quán, các GLB có trong snapshot, cấu hình cần
phục hồi, manifest và checksum; được mã hóa/xác thực AES-256-GCM. Key không đi
vào bundle. Mô hình đang bị xóa trong khi backup sẽ làm lệnh thất bại thay vì
báo thành công với bản sao thiếu file. Thực hiện trong thời gian không chỉnh thư viện mô hình.
Restore chỉ chấp nhận thư mục chưa tồn tại, kiểm tra checksum và integrity_check,
không ghi đè dữ liệu live. Thư mục phục hồi có backend/.env và backend/data.

Lập lịch hằng ngày và sao chép bundle ra máy khác, kiểm tra exit code rồi mới
đánh dấu backup thành công. Ví dụ cron với đường dẫn tuyệt đối tới checkout và
key: `0 2 * * * cd /srv/historical-characters && backend/.venv/bin/python scripts/backup.py --bundle --key-file /secure/backup.key`.
Chỉ cài cron và lệnh đồng bộ sau khi xác định vị trí production/đích ngoài máy.
Mục tiêu đề xuất: tối đa 24 giờ dữ liệu mất và phục hồi trong 60 phút; phải đo bằng
buổi diễn tập thực tế trước khi cam kết. Chốt thời hạn lưu backup với người vận hành.

## Cập nhật và rollback

Trước mỗi bản: backup mã hóa → giữ image/tag cũ → chạy CI → build image/tag mới →
thử staging với bản sao dữ liệu → nâng production → kiểm tra readiness và luồng chat.
Các migration trong backend/app/migrations chạy theo thứ tự và có sổ phiên bản.
Không sửa nội dung migration đã được áp dụng; tạo migration mới.

Nếu lỗi ứng dụng, quay về image cũ chỉ khi schema tương thích. Nếu cần khôi phục
DB, dừng web và AI, restore vào thư mục mới, kiểm tra dữ liệu rồi đổi volume sang
bản phục hồi; giữ nguyên dữ liệu lỗi để điều tra. Rollback dữ liệu có thể mất
thay đổi sau thời điểm snapshot nên phải có người chịu trách nhiệm quyết định.

## Quyền dùng tài sản và phạm vi mở thử nghiệm

Mô hình rồng hiện có ghi CC BY-NC 4.0. Giữ attribution, xác nhận mục đích sử dụng;
trước thương mại hóa cần model có quyền phù hợp hoặc quyền bổ sung của chủ sở hữu.
Không tự coi tài liệu tải từ web là được phép sao chép toàn bộ. Admin chịu trách
nhiệm kiểm tra nguồn/quyền dùng và duyệt nội dung, không chỉ bật trạng thái approved.
