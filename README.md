# Historical Characters — React JavaScript + Python

Frontend dùng **React với JavaScript/JSX và Vite**. Backend dùng **Python/FastAPI**,
SQLite và HTTPX. Không có backend Node.js, Next.js, Vinext hoặc mã TypeScript.
Node.js chỉ dùng để phát triển, build và kiểm thử giao diện.

Ứng dụng chạy bằng hai tiến trình riêng:

- **Web app — cổng 8767:** phục vụ React, tài khoản, phiên đăng nhập, SQLite,
  hội thoại, cấu hình quản trị và hạn mức.
- **AI service — cổng 8768:** gọi OpenRouter cho chat streaming, TTS, kiểm tra
  kết nối và danh sách model. Không mở database hoặc quản lý tài khoản.

Luồng yêu cầu: trình duyệt → web app → AI service → OpenRouter. Trình duyệt
chỉ gọi web app. Web gửi cấu hình và key đã lưu trong quản trị cho AI service
qua HTTP nội bộ; AI service không lưu chúng. Không tự gọi trực tiếp OpenRouter
khi AI service ngừng hoạt động.

Giọng sử thi cục bộ là tuỳ chọn: AI service gọi một worker VieNeu riêng, giữ
mô hình trong RAM và không gửi lời đọc hoặc key đến nhà cung cấp bên ngoài.

Dự án được chạy từ thư mục checkout hiện tại.
Mã nguồn giao diện nằm trong `frontend/src`; backend Python nằm trong `backend/app`.

## Bản thử nghiệm đã triển khai

- Giao diện tập trung vào chat; tự hiện 3D khi nhân vật có mô hình, lưu bản nháp trong phiên trình duyệt,
  mã gửi chống tạo tin nhắn/lượt dùng trùng khi thử lại.
- Quản trị → Tài liệu lịch sử: nhập bản nháp, kiểm tra và duyệt. Chỉ tài liệu đã duyệt
  được tìm kiếm bằng FTS5 và đưa làm ngữ cảnh. Nguồn được lưu cùng câu trả lời.
- Người dùng có thể báo thông tin sai và xóa vĩnh viễn hội thoại đã lưu trữ bằng xác nhận riêng.
- Giới hạn yêu cầu toàn hệ thống, phục hồi job hết hạn, readiness và request ID.
- Backup mã hóa gồm DB, mô hình và cấu hình phục hồi; restore vào thư mục mới.

Xem [phạm vi sản phẩm](docs/PRODUCT_BRIEF.md), [runbook vận hành](docs/OPERATIONS.md)
và [trạng thái thực hiện](EXECUTION_STATUS.md). Chưa có tài liệu lịch sử được
người phụ trách duyệt hoặc kết quả thử nghiệm với người dùng thật chỉ nhờ cài mã nguồn.

## Chạy trên máy

Mở `start-web.cmd`, giữ cửa sổ đó chạy và vào:

- Website: http://127.0.0.1:8767/login
- API tương tác: http://127.0.0.1:8767/docs
- Kiểm tra server: http://127.0.0.1:8767/api/health
- Kiểm tra AI service: http://127.0.0.1:8768/health

`/api/health` có trường `frontendBuild` để đối chiếu bản giao diện đang được
phục vụ. Cùng số phiên bản backend chưa bảo đảm đang xem cùng một bản build.

Trên Linux, chạy từ thư mục gốc dự án:

```bash
backend/.venv/bin/python scripts/run.py
```

Script khởi động cả hai tiến trình, dừng cả hai khi nhấn Ctrl+C hoặc một tiến
trình thoát. Đổi cổng bằng `--port 8777 --ai-port 8778`; khi đổi cổng web,
cập nhật `PUBLIC_ORIGIN` tương ứng trong `backend/.env`.

Script tự build lại khi mã nguồn hoặc tài nguyên frontend thay đổi, kể cả khi
đã có thư mục `dist`. HTML luôn được kiểm tra lại với máy chủ khi điều hướng.
Để mở web trên một địa chỉ LAN cụ thể, thêm `--host <IP-của-máy>`;
AI service vẫn chỉ nghe trên `127.0.0.1`.

Để chạy và khởi động lại từng phần độc lập, mở hai terminal ở thư mục gốc:

```bash
backend/.venv/bin/python scripts/run.py --service ai --ai-port 8768
backend/.venv/bin/python scripts/run.py --service web --port 8767
```

`AI_SERVICE_URL` trong `backend/.env` trỏ web đến AI service (mặc định
`http://127.0.0.1:8768`). Chế độ chạy cả hai tự đặt URL theo `--ai-port`.
`AI_SERVICE_TOKEN` phải giống nhau ở hai tiến trình; trên máy local nếu bỏ
trống, token được suy ra từ `APP_SECRET`. Khi triển khai độc lập, đặt token
riêng đủ mạnh trên cả hai và dùng mạng riêng hoặc HTTPS. Các endpoint
`/internal/*` yêu cầu token; `/health` chỉ báo tiến trình còn hoạt động,
không xác nhận key OpenRouter. Kiểm tra key bằng trang quản trị.

Python phục vụ cả API và bản React đã build trên cùng cổng 8767. Bản bàn giao đã
cài môi trường Python và build sẵn frontend. Máy mới cần Python 3.10+; lần đầu
chạy có thể cần tải thư viện. Khi chưa có `frontend/dist` hoặc frontend đã thay
đổi, cần thêm Node.js 22.13+ để script tự build giao diện.

Database nằm ở `backend/data/app.sqlite3`; biến môi trường nằm ở `backend/.env`.
Khi có database cũ, **giữ nguyên APP_SECRET** để đọc mật khẩu và key đã mã hóa.
Không commit `.env`, database hoặc bản sao lưu lên Git. Tài khoản, phiên đăng
nhập, cấu hình và lịch sử từ bản cũ đã chuyển sang backend Python. Sau khi dọn
bản cũ, bản sao lưu gọn nằm ở `backups/database.sqlite3` và `backups/backend.env`.

## Cấu trúc để sửa code

```text
frontend/
  src/
    components/          # Rồng Three.js dùng trong React
    features/auth/       # Đăng nhập, đăng ký, đặt mật khẩu
    features/chat/       # ChatPage, hook xử lý chat, voice và view tin nhắn
    features/admin/      # Trang quản trị và các panel riêng
    features/profile/    # Hồ sơ, mật khẩu, lượt sử dụng
    layouts/             # Khung ứng dụng, sidebar, menu
    services/api.js      # HTTP client, lỗi kết nối và CSRF
    hooks/               # Hook dùng chung
    utils/               # Điều hướng và kiểm tra dữ liệu quản trị
    styles/app.css       # CSS đã định dạng, gồm giao diện mobile
  public/dragon/         # GLB có khẩu hình, bộ điều khiển và Three.js
backend/
  ai_service/            # Tiến trình AI riêng, HTTP API nội bộ và OpenRouter
  app/
    main.py              # Factory ứng dụng, middleware, static files
    api/                 # Router: auth, profile, conversations, admin
    schemas.py           # Pydantic kiểm tra dữ liệu đầu vào
    services/            # Nghiệp vụ auth, chat/TTS, cấu hình, hạn mức
    repositories/        # Truy vấn tài khoản và hội thoại
    core/                # Cấu hình, mã hóa, lỗi ứng dụng
    database.py          # Kết nối SQLite và transaction
    schema.sql           # Bảng và index
  tests/                 # API, phân quyền, quota, crypto, streaming
scripts/
  run.py                 # Khởi động toàn bộ web
  backup.py              # Sao lưu SQLite nhất quán
```

Ví dụ: đổi cách gọi OpenRouter ở `backend/ai_service/provider.py`, hợp đồng gọi
AI của web ở `backend/app/services/ai_client.py`, đổi luồng
chat ở `frontend/src/features/chat/useChatController.js`, sửa form AI ở
`frontend/src/features/admin/components/AIConfigForm.jsx`.

## Phát triển

Mở terminal thứ nhất ở `backend`:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:create_app --factory --reload --host 127.0.0.1 --port 8767
```

Mở terminal thứ hai ở `backend` để chạy AI service:

```powershell
.\.venv\Scripts\python.exe -m uvicorn ai_service.main:create_app --factory --reload --host 127.0.0.1 --port 8768
```

Mở terminal thứ ba ở `frontend`:

```powershell
npm ci
npm run dev
```

Vào http://127.0.0.1:5173. Vite chuyển `/api` đến Python ở cổng 8767. Khi sửa
giao diện để chạy bằng `start-web.cmd`, chạy lại `npm run build` trong `frontend`.

## Luồng đã có

- Lần đầu khởi tạo admin qua localhost; đăng ký, đăng nhập, đăng xuất.
- Cookie HttpOnly, CSRF, kiểm tra Origin, mật khẩu PBKDF2 có pepper, key AES-GCM.
- User: chat streaming, dừng tạo câu trả lời, lịch sử phân trang, đổi tên,
  lưu trữ/khôi phục, xuất toàn bộ JSON, hồ sơ, đổi mật khẩu, xem lượt dùng.
- Voice: nhập giọng nói qua SpeechRecognition tiếng Việt, đọc bằng OpenRouter
  TTS hoặc speechSynthesis của trình duyệt; dừng/nghe lại, đồng bộ khẩu hình.
- Admin: thống kê, tìm/tạo/sửa tài khoản, vai trò, khóa, hạn mức, link đặt mật
  khẩu một lần, thu hồi phiên, cấu hình AI, tìm model miễn phí, thử kết nối và
  giọng đọc, xem hội thoại và nhật ký truy cập/thay đổi.
- Hạn mức dùng chung cho chat và TTS; lỗi nhà cung cấp được hoàn lượt. Mỗi user
  chỉ có một yêu cầu AI đang chạy. Không tự chuyển sang model trả phí.

Link đặt lại mật khẩu do admin gửi riêng; chưa tích hợp dịch vụ gửi email.
SpeechRecognition phụ thuộc trình duyệt và quyền micro. SpeechSynthesis phụ
thuộc giọng được cài trên máy. Khẩu hình theo âm lượng/thời gian là gần đúng.
Tình trạng miễn phí và khả năng đáp ứng của model do OpenRouter quyết định.

## Kiểm tra

```powershell
# Trong backend
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m ruff check app ai_service tests
.\.venv\Scripts\python.exe -m ruff format --check app ai_service tests
# Trong frontend
npm run lint
npm test
npm run build
```

Test dùng SQLite tạm, key giả và OpenRouter giả lập; không dùng key thật, không
tính phí. React được mount bằng jsdom để kiểm tra tab admin, retry, form,
streaming và lifecycle voice. Kiểm tra này không thay thế việc nghe loa, cấp
quyền micro và xem WebGL trên thiết bị thực.

## Sao lưu

```powershell
backend\.venv\Scripts\python.exe scripts\backup.py
```

Giữ riêng cả file database lẫn `backend/.env`. Khi phục hồi, dừng server rồi
đặt database vào `backend/data/app.sqlite3` và khôi phục đúng `.env` đi kèm.

## Kiểm thử bổ sung

```bash
# Từ thư mục gốc; dùng provider giả, không gọi OpenRouter thật
backend/.venv/bin/python scripts/load_smoke.py
backend/.venv/bin/python scripts/evaluate.py
# Trong frontend; cài Chromium trước lần chạy đầu
npx playwright install chromium
npm run test:e2e
```

Chạy Docker smoke test sau khi build image:

```bash
docker build -t historical-characters:pilot .
backend/.venv/bin/python scripts/container_smoke.py
```

Bộ 50 câu trong `evals/history-pilot.json` chờ bổ sung đáp án/nguồn chuẩn và
người duyệt. `evaluate.py` không gọi AI và không tự đánh dấu chất lượng đạt.

## Đưa lên server

Backend này cần môi trường chạy Python. Link Sites/Cloudflare Worker của bản
trước không chạy FastAPI; bản Python chạy ở địa chỉ local hoặc host Python riêng.
Dockerfile và Compose đóng gói thành hai container riêng:

```powershell
docker compose up --build -d
```

Ví dụ trên dùng local và chưa cần HTTPS. Khi dùng domain công khai, cấu hình
`PUBLIC_ORIGIN=https://domain-cua-ban`, reverse proxy HTTPS và volume lưu SQLite.
Khởi tạo admin ở localhost trước khi công khai. Bản đóng gói và HTTPS local đã có kiểm thử tự động. Domain, chứng chỉ công khai,
backup ngoài máy và giám sát cần được cấu hình trên môi trường triển khai thật.

Mô hình rồng: OSCAR CREATIVO, CC BY-NC 4.0. Giữ phần ghi công trong giao diện;
tài sản này dành cho mục đích phi thương mại.

Production dùng file độc lập `compose.production.yaml` với Caddy HTTPS;
đọc [hướng dẫn vận hành](docs/OPERATIONS.md) trước khi chạy. AI service chỉ ở mạng
nội bộ, đăng ký công khai tắt và chế độ có tài liệu duyệt được bật. Compose local
vẫn dùng loopback; cổng AI không publish ra host khi chạy Docker.

## Chọn model AI

Vào **Quản trị → Cấu hình AI**. Khung **Model AI trò chuyện** nằm đầu trang;
bấm danh sách **Model chat** để chọn trực tiếp. Danh mục lấy từ OpenRouter,
chia nhóm miễn phí/có phí; model chỉ tạo giọng đọc không nằm trong danh sách chat.
Bỏ tích **Chỉ cho phép model miễn phí** để mở nhóm có phí, rồi bấm **Lưu cấu hình**.
Bật lại chế độ miễn phí khi đang chọn model có phí sẽ chuyển lựa chọn chat về
`openrouter/free`. Thay đổi chỉ được áp dụng sau khi lưu.

Nếu lấy danh sách lỗi, giao diện báo lỗi và giữ model đã lưu; bấm **Tải lại
danh sách** để thử lại. Model này dùng chung cho các nhân vật và yêu cầu chat mới.

## Nhân vật lịch sử

Vào Quản trị → Nhân vật lịch sử → Thêm nhân vật. Nhập tên, thời kỳ, giới thiệu
và hướng dẫn cách trả lời. Bật **Hiển thị cho người dùng** rồi lưu để nhân vật
xuất hiện trong màn hình chọn của user. Nhân vật mới mặc định ở chế độ ẩn.
Ba nhân vật có sẵn cũng nằm trong database và có thể sửa hoặc ẩn tại đây.

Ảnh đại diện (link HTTP/HTTPS), giọng đọc riêng và mô hình 3D đều là tùy chọn.
Không có ảnh thì dùng tên viết tắt; không có 3D vẫn chat và dùng giọng nói được.
Giọng để trống dùng cấu hình chung; giọng riêng có thể dùng OpenRouter hoặc worker cục bộ.
Trong phần tùy chọn, **Model giọng AI riêng** và **Cách diễn giọng** cho phép
nhân vật dùng giọng diễn AI dù giọng chung đang là giọng trình duyệt. Trần Hưng
Đạo trong dữ liệu khởi tạo được đặt sẵn Fish Audio miễn phí với
[giọng Nam Trầm tiếng Việt](https://fish.audio/app/m/0d8d700984bd49d3b286694256cbddde/)
và phong cách hào hùng, uy nghi.
Viết cách diễn ngắn gọn; có thể sửa tại đây để nghe thử phong cách khác.
Tắt giọng đọc trong cấu hình chung vẫn tắt giọng của mọi nhân vật.
User lấy danh sách từ API chung, cập nhật khi quay lại tab và mỗi 30 giây khi
trang đang hiển thị. Vai AI và giọng đọc được backend đọc từ database cho từng yêu cầu.

### Giọng sử thi tái tạo từ mẫu Grand Epic Narrator

Máy hiện tại có thể dùng worker [VieNeu-TTS v3 Turbo](https://github.com/pnnbao97/VieNeu-TTS)
để tái tạo chất giọng từ mẫu Grand Epic Narrator tiếng Việt đã chọn. Đây là
bản tái tạo, không phải kết nối dịch vụ NaturalReader, và không bảo đảm giống
giọng gốc hoàn toàn. Worker đọc văn bản mới cho mỗi câu trả lời, không phát
lại tệp mẫu. Chất giọng và cách diễn lấy từ đoạn tham chiếu; trường **Cách diễn
giọng** không có tác dụng với model cục bộ này.

Cài một lần bằng Python 3.13 và ffmpeg:

```bash
python3.13 scripts/setup_epic_voice.py
# Nếu máy không có kết nối IPv6:
python3.13 scripts/setup_epic_voice.py --ipv4
```

Trong Quản trị → Nhân vật lịch sử → Trần Hưng Đạo, chọn **Grand Epic — sử thi
(tái tạo)** từ **Giọng đọc từ kho**. Có thể nhập thủ công nếu cần:

- **Model giọng AI riêng:** `local/vieneu-v3-turbo:free`
- **Mã giọng đọc:** `grand-epic-recreated`
- **Cách diễn giọng:** để trống

Giọng chạy trên CPU, không cần API key hoặc credit; vẫn tính lượt dùng trong
hạn mức nội bộ của ứng dụng. AI service giữ một worker trong RAM, lần đầu
nạp lâu hơn các lần sau; các lượt đọc cục bộ được xử lý lần lượt. Worker tắt
cùng AI service, được khởi động lại nếu lỗi hoặc yêu cầu bị hủy. Không tự đổi
sang provider trả phí khi worker lỗi. Chat vẫn dùng model chat đã cấu hình.

Mẫu giọng được lưu ở `backend/data/voices/grand-epic/` và đi cùng bản backup
mã hóa `--bundle`. Môi trường Python và cache mô hình nằm trong `.runtime/`,
không vào Git hoặc bản backup. Máy mới cần chạy lại script cài giọng. Script
kiểm tra checksum mẫu và tải mô hình khi chuẩn bị; lúc đọc giọng chạy offline.

### Kho giọng đọc AI

Quản trị → **Kho giọng đọc AI** (`/admin?section=voices`) lưu tên, mô tả, vùng
miền, dịch vụ/model, mã giọng, cách diễn, nguồn và trạng thái trong SQLite.
Kho có sẵn Grand Epic tái tạo và Nam trầm Fish Audio. Khi nâng cấp, giọng
riêng đã lưu của nhân vật được đưa vào kho và giữ nguyên cấu hình.

Quản trị viên có thể tìm kiếm, thêm/sửa, bật/tắt, nghe thử với tối đa 400 ký tự
và xem các nhân vật đang dùng giọng. Nghe thử tính một lượt đọc, tuân thủ hạn
mức, chế độ chỉ dùng model miễn phí và nút tắt giọng toàn hệ thống. Tài khoản
thường không truy cập API quản lý hoặc nghe thử trong kho.

Chọn giọng từ kho trong biểu mẫu nhân vật để dùng lại mà không nhập mã.
Sửa một giọng áp dụng cho mọi nhân vật được gán. Tắt giọng dừng đọc cho các
nhân vật đó; giọng đang được gán không thể xóa. Đổi nhân vật sang giọng khác
hoặc giọng mặc định trước khi xóa. Các thao tác được ghi nhật ký quản trị.

Ẩn nhân vật sẽ bỏ nhân vật khỏi danh sách chọn và tạm dừng gửi tin nhắn mới cho
nhân vật đó; lịch sử cũ vẫn xem được. Bật lại để tiếp tục trò chuyện. Các thay đổi
không xóa tài khoản, hội thoại hoặc tin nhắn cũ.

## Mô hình 3D

Vào Quản trị → Mô hình 3D để tải GLB 2.0 có texture nhúng (tối đa 500 MB).
File mới được tự tối ưu trong nền, ưu tiên chất lượng và giữ bản gốc. Admin thấy
báo cáo dung lượng/bộ nhớ ước tính trước và sau; mô hình đã có trong thư viện có
nút **Tối ưu 3D**. [Cơ chế, kết quả thử và giới hạn](docs/3d-optimization.md).
Hoặc vào Nhân vật lịch sử → Gắn 3D: chọn mô hình đã có hoặc bấm **Tải file .glb**
ngay trong form. Mô hình tải xong được chọn sẵn; bấm **Lưu nhân vật** để gắn vào
nhân vật. Nút cập nhật cạnh nút tải lấy lại danh sách nếu có mô hình vừa tải từ
tab khác. Mô hình tự hiển thị ngay khi user chọn nhân vật có gắn 3D hoặc mở lại
hội thoại với nhân vật đó; trên điện thoại, mô hình ở phía trên khung chat.
Nút đặt mặc định trong thư viện 3D chỉ áp dụng cho hội thoại cũ chưa chọn nhân vật.

Thư viện hiển thị 3D được tải sớm khi danh sách có nhân vật gắn mô hình. Khung 3D
hiện tại được giữ nguyên suốt phiên mở trang, kể cả khi chuyển sang hồ sơ/quản
trị hoặc nhân vật chưa có mô hình. Khi ẩn, bộ hiển thị và chuyển động tạm dừng;
quay lại dùng cùng canvas và góc nhìn. Nếu đang tải lần đầu, chuyển màn hình
không hủy quá trình tải. Đổi tên nhân vật hoặc đổi hội thoại dùng cùng mô hình
không dựng lại 3D.

Các mô hình trước đó được giữ trong bộ nhớ đệm tối đa hai mô hình với tổng dung
lượng ước tính 256 MiB, không tự hết hạn sau hai phút. Mô hình quá lớn hoặc vượt
giới hạn sẽ được giải phóng khi đổi mô hình; lỗi/mất WebGL context cần dựng lại.
Đây là bộ nhớ trong trang hiện tại: F5 hoặc đóng trang vẫn cần dựng lại 3D.
Lần đầu mở file lớn vẫn phụ thuộc dung lượng mô hình và thiết bị.

File lưu trong `backend/data/models/`; cần sao lưu thư mục này cùng database
và `.env`. Chỉ admin được tải/chọn/xóa mô hình. Không xóa được mô hình mặc định
đang dùng cho hội thoại cũ hoặc rồng mặc định. Xóa mô hình khác sẽ bỏ liên kết
3D của nhân vật và giữ phần chat/voice. Mô hình không có morph target vẫn hiển
thị nhưng không tự có khẩu hình.
