# Tự tối ưu GLB sau upload — 18/11/2026

- Backend **67/67**, frontend **24/24** kiểm thử đạt; Ruff, ESLint và build đạt.
  Worker encoder có kiểm thử nén thật, đối chiếu vertex/morph/keyframe và kiểm tra
  transfer function sRGB/linear. Byte file gốc được giữ nguyên.
- Backend mới bao phủ công bố riêng bản tối ưu, tách URL cache, ứng viên lớn
  hơn hoặc tăng bộ nhớ, lỗi encoder, timeout, hủy/khôi phục tác vụ, xóa trong lúc
  đang nén, giới hạn nguồn và backup/restore cả file gốc lẫn file tối ưu.
- Chromium **10/10** luồng đạt. Luồng HTTP thật upload GLB có texture/morph,
  đợi xử lý nền, thấy báo cáo, xác nhận tải bản gốc đúng byte rồi gắn vào nhân
  vật. User tải được KTX2/Meshopt, có khẩu hình sẵn sàng, không có lỗi JS/3D.
  Dữ liệu nằm trong SQLite tạm, AI dùng fixture offline.
- Docker build thành công. Encoder thực trong container chỉ đọc, tmpfs 128 MiB,
  giới hạn RAM 768 MiB/1 CPU: nguồn fixture 58.536 → 25.896 byte. Chưa chạy toàn
  bộ stack production. Image và 22 cache record riêng của lần kiểm tra đã được
  dọn; phân vùng hệ thống vẫn đầy nên các bước còn lại dùng cache/temp trên SSD.
  Lần chạy Chromium cuối dùng đường dẫn tạm ngắn và thư mục cấu hình/cache trên
  SSD, cả 10 luồng đạt. Web/AI đã restart, health đạt, API tối ưu/migration 004
  đã hoạt động; database có snapshot riêng trước khi nâng cấp.
- Thử trên bản sao rồng đi kèm: 18.749.920 → 10.703.580 byte; geometry + texture
  ước tính 42.152.548 → 22.184.804 byte. Giữ 168.534 tam giác, 53 morph target,
  2 animation; chữ ký hình học, morph, keyframe và skin khớp. Không thay asset gốc.
- Báo cáo không phải phép đo RAM/GPU trực tiếp hoặc chứng nhận chất lượng cảm
  nhận. Texture UASTC có hao hụt, không giảm độ phân giải/lưới. Xem ngân sách
  xử lý và cách tính tại `docs/3d-optimization.md`.

# Giữ khung 3D suốt phiên mở trang — 18/11/2026

- Khung 3D được quản lý ở cấp ứng dụng và gắn vào vị trí của chat qua một
  portal cố định. Khi rời chat, giữ nguyên viewer/canvas và lần tải đang chạy;
  tạm dừng RAF, speech, animation, resize/visibility observer. Chat vẫn tháo
  bình thường để dừng stream, voice và micro.
- Bỏ TTL mặc định hai phút của cache mô hình cũ; giữ giới hạn hai entry và
  256 MiB ước tính. Viewer hiện tại được giữ riêng đến khi đổi mô hình/đóng
  trang. Đổi tên hoặc hội thoại dùng cùng model id/URL không dựng lại viewer.
- ESLint, **24/24** kiểm thử Node/jsdom, **10/10** luồng Playwright và production
  build đạt. Kiểm thử vòng đời xác nhận pause dừng frame/speech, activate dùng
  lại scene/camera, không đăng ký lặp observer/listener.
- Chromium qua HTTP thật với SQLite tạm: chặn tạm GLB, rời chat lúc đang tải,
  cho tải xong trong màn hình hồ sơ rồi quay lại vẫn dùng cùng canvas và chỉ
  một yêu cầu GLB. Rời chat và tiến đồng hồ 125 giây vẫn giữ canvas; chuyển
  nhân vật không có 3D rồi nhân vật dùng cùng GLB giữ canvas, cập nhật đúng tên
  và không phát sinh yêu cầu tải mô hình mới. Các kiểm tra mobile tiếp tục đạt.
- GLB trong kiểm thử là tam giác nhỏ, AI là fixture offline. Không thay dữ liệu
  thật; không đo tốc độ file nhân vật lớn. F5/đóng trang hoặc mất WebGL context
  vẫn cần dựng lại 3D. Server đang phục vụ đúng bản build mới.

# Danh sách chọn model AI — 18/11/2026

- Thay ô nhập có datalist và chọn nhanh GPT bằng dropdown Model chat ở đầu
  trang Cấu hình AI. Chia nhóm miễn phí/có phí, khóa nhóm có phí theo freeOnly;
  giữ model đã lưu nếu chưa có trong danh mục hoặc khi tải danh sách lỗi.
- ESLint, **23/23** kiểm thử Node/jsdom, **10/10** luồng Playwright và production
  build đạt. Bao phủ chọn miễn phí, mở model có phí, lưu đúng model/giọng/chế độ,
  thử lại khi danh mục lỗi và chuyển lại miễn phí khi bật freeOnly.
- Chromium 390px và 1440px: dropdown nằm trong viewport, không tràn ngang.
  Chọn miễn phí/có phí, lưu và tải lại giữ đúng lựa chọn. API trong luồng này
  là fixture tại trình duyệt; ảnh `model-picker-390.png`, `model-picker-1440.png`
  nằm trong kết quả Playwright.
- Dịch vụ AI thực tại thời điểm kiểm tra trả 478 model chat, gồm 15 miễn phí;
  chỉ lấy danh mục, không gọi chat hoặc thay đổi cấu hình thật. Frontend đang
  chạy khớp bản build mới.

# Tái sử dụng mô hình 3D — 18/11/2026

- Tải sớm module hiển thị khi danh sách có nhân vật gắn 3D; giữ tạm viewer đã
  dựng để dùng lại trong cùng trang. Khi ẩn: dừng RAF, speech, animation và tháo
  listener/observer. Giới hạn hai viewer, 256 MiB ước tính và TTL hai phút.
- ESLint, **22/22** kiểm thử Node/jsdom, **9/9** luồng Playwright và production
  build đạt. Kiểm thử mới bao phủ tái sử dụng, thu hồi theo dung lượng/số lượng,
  hết hạn, mô hình chưa tải xong và context không còn dùng được.
- Chromium qua HTTP thật với SQLite tạm: rời chat sang hồ sơ rồi trở lại giữ
  nguyên đối tượng canvas và không phát sinh yêu cầu GLB mới. Dùng lại mô hình
  cho nhân vật khác cập nhật đúng tên; các kiểm tra tự hiển thị và mobile đạt.
- Mô hình kiểm thử là GLB tam giác nhỏ; không đo thời gian tải file nhân vật thật.
  Cache không tồn tại sau khi tải lại hoặc đóng trang.

# Tự hiển thị 3D ở màn hình user — 18/11/2026

- Mô hình tự tải khi chọn nhân vật có 3D hoặc mở lại hội thoại; bỏ nút xem/đóng
  3D. Nhân vật chưa gắn mô hình vẫn dùng giao diện chat.
- ESLint, 19 kiểm thử Node/jsdom, 9 luồng Playwright và production build đạt.
- Kiểm thử HTTP thật xác nhận tự tải đúng GLB sau khi admin gắn mô hình, tải lại
  trang vẫn hiện, đổi sang nhân vật có mô hình tự hiện lại. Đổi sang nhân vật
  không có mô hình hoặc nhân vật bị admin ẩn sẽ tháo khung 3D.
- Chromium tại 375×667, 390×844, 768×844, 1280×844: toàn bộ canvas 3D và nút gửi
  ở trong viewport, không tràn ngang. Trên điện thoại, 3D và hội thoại chia theo
  chiều dọc trong cùng màn hình. Ảnh `always-visible-3d-mobile.png` nằm trong kết
  quả Playwright. Mô hình kiểm thử là tam giác GLB, AI là fixture offline.

# Gắn 3D trực tiếp vào nhân vật — 18/11/2026

- Đưa mục chọn mô hình ra ngoài phần thu gọn, thêm nút Gắn 3D/Đổi 3D trong danh
  sách nhân vật và tải GLB ngay trong form. Lấy lại thư viện mỗi lần mở form.
- ESLint, 19 kiểm thử Node/jsdom và Vite build đạt. Tám luồng trình duyệt cũ đạt;
  luồng HTTP thật được mở rộng và chạy lại đạt sau khi sửa nhãn trường chọn.
- Chromium với SQLite tạm: file GLB hỏng báo lỗi và có thể thử lại; tải GLB hợp lệ
  tự chọn mô hình mới; lưu rồi tải lại trang vẫn giữ liên kết. Chọn mô hình có
  sẵn cho nhân vật khác cũng lưu được.
- Tài khoản user tải đúng toàn bộ byte GLB đã gắn; Three.js tạo canvas và hiển
  thị một tam giác thử nghiệm, không có lỗi tải mô hình hoặc lỗi JavaScript.
  Ảnh `assigned-3d.png` nằm trong thư mục kết quả kiểm thử. Đây là mẫu GLB nhỏ,
  không xác nhận chất lượng mô hình nhân vật thật hoặc khẩu hình.
- Không thay đổi schema, API hay dữ liệu thật; các tệp tải lên trong kiểm thử
  nằm trong thư mục SQLite tạm và được dọn khi hoàn tất.

# Liên thông nhân vật giữa admin và user — 18/11/2026

- Backend: **57/57** kiểm thử đạt. Bao phủ admin tạo/sửa/bật/ẩn nhân vật, phân quyền
  và CSRF; user chỉ chọn nhân vật được bật; prompt và giọng đọc theo nhân vật;
  gắn/xóa mô hình tùy chọn; nâng cấp database và giữ lịch sử cũ.
- Frontend: ESLint, **19/19** kiểm thử Node/jsdom và production build đạt.
- Playwright: **9/9** luồng đạt, gồm giao diện tại năm kích thước màn hình và
  kiểm thử micro bằng SpeechRecognition giả lập.
- Luồng mới chạy bằng hai tài khoản riêng trên Chromium và hai tiến trình Python
  qua HTTP thật với SQLite tạm: admin tạo bản ẩn → bật → user chọn/chat → tải lại
  hội thoại → admin đổi tên/ẩn → user nhận thay đổi, giữ lịch sử và chọn nhân vật khác.
- Nhà cung cấp AI là fixture offline; không dùng key, database hoặc tài khoản thật.
  Không xác nhận chất lượng giọng đọc, micro thật hoặc hình ảnh WebGL từ kiểm thử này.
- Ảnh chụp và log của luồng mới nằm trong `frontend/test-results/figure-catalog-*/`.
  `npm run test:e2e` build frontend trước khi kiểm thử; luồng HTTP cần môi trường
  Python đã cài tại `backend/.venv`.

# Chỉnh UI sau phản hồi còn giống mẫu chatbot — 18/11/2026

- ESLint, **19/19** kiểm thử frontend và Vite production build: đạt.
- Playwright **7/7** luồng: đăng nhập/chat tại 375, 390, 768, 1024, 1440px;
  giữ bản nháp và request ID khi tải lại; nguồn/báo cáo; tạo và nhập tài liệu nháp;
  xác nhận xóa; chọn câu hỏi không tự gửi và không ghi đè bản nháp.
- Xem ảnh chụp desktop 1440×1000 và mobile 390×844: đăng nhập, chat trống, chat có
  nội dung. Không tràn ngang hoặc lỗi JavaScript; ô nhập nằm trong viewport điện thoại.
- Tài khoản và câu trả lời trong ảnh là fixture tại trình duyệt. Không gọi OpenRouter
  hoặc sửa hội thoại thật. Ảnh ở `.runtime/screenshots/refined/`.
- Trang đăng nhập dùng bản đồ thật có nguồn, không còn SVG minh họa của bản trước.
  Backend không thay đổi trong lần chỉnh UI này; các báo cáo cũ dưới đây giữ làm lịch sử.

# Kiểm tra giao diện mới — 18/11/2026

- **19/19** kiểm thử frontend đạt; Vite production build thành công.
- Chrome headless: đăng nhập, chat trống, chat có tin nhắn và tổng quan quản trị
  trên desktop 1440px và mobile 390px; không có lỗi JavaScript.
- Kiểm tra thêm đăng nhập, chat, tổng quan và cấu hình AI tại 375, 768, 1024px:
  không có tràn ngang toàn trang.
- Nút mở/thu gọn nhân vật 3D và menu điện thoại hoạt động. Mô hình mặc định
  tải và hiển thị trên desktop. Dữ liệu tài khoản giả lập tại trình duyệt,
  không thay đổi tài khoản thật hoặc gửi yêu cầu đến OpenRouter.
- Trang đăng nhập và minh họa SVG trên server 8767: HTTP 200.

# Kiểm tra tách Web / AI service — 18/11/2026

- Backend: **36/36** bài pytest đạt. Fixture chạy web → HTTP ASGI → AI service
  → OpenRouter giả lập, không chi tiền hoặc gửi dữ liệu đến OpenRouter thật.
- Kiểm tra mới: token ở tất cả endpoint nội bộ, không lộ key khi validation lỗi,
  chặn model trả phí, AI không tạo database, token cấu hình riêng, đóng upstream
  khi hủy stream và hoàn quota/mở khóa khi AI service mất kết nối.
- Ruff và định dạng Python cho `app`, `ai_service`, `tests`, `scripts/run.py`: đạt.
- Chạy hai tiến trình thật: trang đăng nhập và health web ở cổng 8767, health AI
  ở cổng 8768 đều HTTP 200. Endpoint AI thiếu token trả 401; token đúng với key
  OpenRouter trống trả 503 và không gọi nhà cung cấp.
- `docker compose config --quiet`: đạt. Chưa build/chạy hai container.
- Không sửa frontend; không chạy lại bộ test frontend trong lần refactor này.
- Vẫn có cảnh báo deprecation Starlette TestClient/httpx từ thư viện hiện tại.

Chạy cả hai: `backend/.venv/bin/python scripts/run.py`. Dùng `--service web`
hoặc `--service ai` để chạy riêng. Xem README để đổi cổng hoặc cấu hình token.

# Báo cáo trước refactor — 16/11/2026

## Tự động

- Backend Python: **27/27** bài pytest đạt.
- Frontend React JavaScript: **19/19** bài Node/jsdom đạt.
- Ruff, ESLint và kiểm tra định dạng Python: đạt.
- Vite production build: thành công.
- 19 đường dẫn giao diện/API/tài sản trên bản sao dữ liệu cũ: HTTP 200.
- Đường dẫn API không tồn tại: HTTP 404.

Backend bao phủ khởi tạo admin, đăng nhập/đăng xuất, CSRF/Origin, phân quyền và
quyền sở hữu hội thoại, đăng ký đóng/mở, link reset một lần, đổi mật khẩu, khóa
tài khoản, thu hồi session, cấu hình key mã hóa, danh sách model miễn phí,
streaming tiếng Việt, quota/refund, TTS, lưu trữ/khôi phục, đổi tên, phân trang,
xuất toàn bộ lịch sử và ghi nhật ký xem hội thoại. Kiểm tra cancellation xác nhận
phần trả lời đã nhận được lưu với trạng thái `interrupted` và khóa được giải phóng.

Frontend bao phủ chuyển tab admin, dữ liệu sai/thiếu và retry, modal đóng bằng
Escape, xác nhận mật khẩu, render SSE tiếng Việt, dừng voice, response TTS tới
muộn và callback sau khi component/avatar đã bị tháo. Hai lỗi trước đây liên quan
`chatModel` và `textContent` được kiểm tra trong nhóm hồi quy này.

## Dữ liệu cũ

11 bảng có số bản ghi khớp trước/sau khi sao chép. SQLite `integrity_check` trả
`ok`; key cũ giải mã được bằng Python. Bản sao giữ 1 tài khoản, 1 hội thoại và
8 tin nhắn cùng cấu hình, phiên, nhật ký, hạn mức. Xem `migration-report.json`
để biết số lượng chi tiết; báo cáo không chứa mật khẩu, API key hoặc nội dung chat.

## OpenRouter thực

Dùng key đã có trên server và câu chào mẫu, không gửi lịch sử riêng tư:

- Xác thực key và lấy danh sách model: HTTP 200.
- Chat từ Python với chế độ chỉ model miễn phí: HTTP 200, có câu trả lời bằng chữ.
- TTS từ Python: `audio/mpeg`, 56.005 byte, có header MP3 hợp lệ.

Không xác nhận chất lượng nghe chỉ từ header. Chưa kiểm tra loa, quyền micro,
SpeechRecognition, giọng cài trên thiết bị và hình ảnh WebGL trong trình duyệt
thực vì môi trường điều khiển trình duyệt hiện không khả dụng. Dockerfile đã được
chuẩn bị nhưng chưa chạy Docker. Pytest có một cảnh báo deprecation từ thư viện
Starlette TestClient/httpx; các bài kiểm tra đều hoàn tất.

## Vị trí và bản đang chạy

Bản mới: `C:\Users\ADMIN\Downloads\nhan vat lich su\historical-characters`.
Server Python chạy ở http://127.0.0.1:8767/login; khởi động lại bằng `start-web.cmd`.
Hai bản dự án cũ đang được giữ để chờ xác nhận xóa. Database và cấu hình được sao lưu
gọn ở `backups/database.sqlite3` và `backups/backend.env`; dữ liệu cũ được
đối chiếu với bản đang chạy. Cache và dữ liệu test tạm đã được dọn.

## Thư viện nhân vật 3D

Kiểm tra mới: phân quyền admin và CSRF, upload/preview/activate/delete, chặn xóa
mô hình đang dùng/mặc định, giới hạn upload, file GLB hỏng, tài nguyên ngoài và
compression chưa hỗ trợ. Kiểm tra Three.js với mô hình không có morph target,
kích thước lớn và lệch gốc: tải thành công, chuẩn hóa kích thước và căn giữa.
React kiểm tra tải file và giữ mô hình vừa tải trong khung xem thử trước khi áp dụng.

Smoke test server thật ở cổng 8767: upload GLB rồng 18.749.920 byte trả HTTP 201,
tải lại khớp toàn bộ dữ liệu, kích hoạt, khôi phục nhân vật trước đó rồi xóa
mô hình test đều thành công. Không gửi dữ liệu đến dịch vụ 3D bên ngoài.
Chưa xác nhận trực quan WebGL trong trình duyệt thực tại môi trường này.
