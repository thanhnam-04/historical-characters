# Kế hoạch đưa Historical Characters vào sử dụng thực tế

Ngày lập: 18/11/2026. Đây là kế hoạch đề xuất; chưa triển khai các hạng mục bên dưới.

## 1. Mục tiêu và giả định

Ra mắt bản thử nghiệm theo lời mời cho khoảng 30–50 người dùng, chưa thu phí.
Định vị đề xuất: Long Vân hướng dẫn khám phá một số chủ đề lịch sử đã chọn.
Chưa mô phỏng nhiều nhân vật lịch sử hoặc tự nhận là công cụ giảng dạy chính thức.
Các con số về quy mô, thời gian và tiêu chí nghiệm thu là mục tiêu đề xuất,
không phải khả năng đã đo được của hệ thống hiện tại.

Người dùng mục tiêu, ba chủ đề đầu tiên, người duyệt nội dung và ngân sách AI
cần được xác định ở bước đầu. Nếu triển khai cho trường học hoặc người dùng
nhỏ tuổi, phải bổ sung thiết kế tài khoản, dữ liệu và quy trình sử dụng phù hợp
trước khi mở thử nghiệm cho nhóm đó.

## 2. Hiện trạng đã xác minh

- React/Vite, web FastAPI 8767, AI service FastAPI 8768, SQLite và tài sản GLB.
- Đã có tài khoản/phân quyền, CSRF, lịch sử, SSE, TTS, quota, kiểm tra upload GLB.
- Kết quả ở các lượt trước: 36 kiểm thử backend, 19 frontend; chưa chứng minh
  khả năng chịu tải hoặc độ chính xác lịch sử bằng các kết quả này.
- Giao diện mới dùng nhiều quy tắc ghi đè giữa app.css, characters.css,
  editorial.css; cần hợp nhất khi chốt thiết kế thay vì thêm lớp ghi đè tiếp.
- Chỉ có một mô hình 3D dùng chung đang được chọn. Chưa có hồ sơ kiến thức,
  tính cách và hội thoại riêng cho nhiều nhân vật.
- AI hiện gọi OpenRouter với prompt và tối đa 24 tin nhắn, chưa truy xuất kho
  tài liệu hoặc trả nguồn trích dẫn có kiểm soát.
- Compose có hai service nhưng chưa có reverse proxy HTTPS, chính sách restart
  và kiểm tra readiness. Health hiện chỉ xác nhận tiến trình đang phản hồi.
- Script backup mới sao lưu SQLite, chưa đóng gói mô hình, lưu bí mật an toàn,
  chuyển bản sao ra máy khác hoặc kiểm chứng phục hồi.
- Khôi phục mật khẩu hiện qua admin; mô hình rồng được ghi CC BY-NC 4.0 trong repo.

## 3. Các giai đoạn thực hiện

### Giai đoạn 0 — Chốt phạm vi và mốc mã nguồn (1 ngày công)

1. Chốt người dùng mục tiêu, ba chủ đề lịch sử và công việc chính người dùng
   muốn hoàn thành: đặt câu hỏi, đọc nguồn, lưu và tiếp tục hội thoại.
2. Thống nhất tên sản phẩm và vai trò Long Vân; các lời giới thiệu khớp với
   chức năng thật. Không hiển thị lựa chọn nhiều nhân vật khi chưa có dữ liệu.
3. Chọn người duyệt tài liệu, kênh hỗ trợ và mức ngân sách vận hành/AI.
4. Rà soát thay đổi đang có, tạo mốc phiên bản có thể quay lại, tách dữ liệu
   phát triển/thử nghiệm/sử dụng thật và lập danh sách vấn đề ưu tiên.

**Đầu ra:** bản mô tả sản phẩm một trang và danh sách tính năng cho lần ra mắt.

### Giai đoạn 1 — Thiết kế theo nội dung thực (2–3 ngày công)

1. Chọn một trang tham khảo chính, ghi rõ học điểm nào về bố cục, ảnh, chữ và
   điều hướng. Lập wireframe trước khi viết CSS.
2. Làm mẫu ba màn hình: đăng nhập, bắt đầu trò chuyện, hội thoại đang có tin nhắn.
   Dùng nội dung tiếng Việt và tên hội thoại dài gần với thực tế.
3. Bỏ nhấn chữ nghiêng trang trí, nhãn in hoa lặp lại, biểu tượng lấp lánh và
   slogan chung chung. Dùng tiêu đề nói rõ hành động và giá trị sản phẩm.
4. Thay phong cảnh trang trí bằng hình nhân vật hoặc tư liệu có nội dung cụ thể,
   nguồn và quyền sử dụng rõ. Chưa có tài sản phù hợp thì ưu tiên bố cục chữ gọn.
5. Desktop dành phần lớn không gian cho việc đọc và chat. Nhân vật 3D có thể
   thu gọn; mobile mở ngay vùng hội thoại và ô nhập.

**Đầu ra:** ba màn hình desktop/mobile đủ cụ thể để góp ý trước khi triển khai.
**Nghiệm thu:** năm người dùng thử xác định được chức năng chính và bắt đầu
đặt câu hỏi mà không cần hướng dẫn. Ghi nhận lỗi thay vì chỉ hỏi “có đẹp không”.

### Giai đoạn 2 — Hoàn thiện frontend (3–4 ngày công)

1. Hợp nhất token màu/chữ/khoảng cách; chỉnh CSS gốc và component thay vì
   thêm một stylesheet ghi đè. Tận dụng React và Lucide đang có.
2. Đồng bộ form, button, thông báo, dialog, sidebar, bảng và trạng thái focus.
3. Hoàn thiện trạng thái tải/chờ AI/hết quota/mất mạng/hết phiên/AI ngừng hoạt động.
   Tránh mất bản nháp khi lỗi; thử lại thao tác gửi phải tránh tạo tin nhắn trùng.
4. Tải mô hình 3D theo nhu cầu và có phương án dùng chat khi WebGL không khả dụng.
5. Hiển thị rõ quyền truy cập hội thoại của admin, nơi xử lý AI và cách yêu cầu
   hỗ trợ/xóa dữ liệu. Bổ sung xóa vĩnh viễn theo quy trình đã thống nhất;
   thao tác lưu trữ hiện tại không được trình bày như xóa dữ liệu.
6. Với thử nghiệm kín, có thể giữ cấp/reset tài khoản qua admin. Trước khi mở
   đăng ký rộng, hoàn thiện luồng xác minh và khôi phục tài khoản tự phục vụ.

**Nghiệm thu:** đi hết luồng đăng nhập → hỏi → dừng → tiếp tục → nghe → tìm lại
hội thoại trên desktop và điện thoại; vẫn sử dụng được khi 3D/voice không hỗ trợ.

### Giai đoạn 3 — Chất lượng nội dung và AI (3–5 ngày công, cần người duyệt)

1. Chuẩn bị kho tài liệu cho ba chủ đề; mỗi tài liệu có tên, tác giả/cơ quan,
   URL, phiên bản hoặc ngày cập nhật và trạng thái duyệt.
2. Thêm bước tìm đoạn tài liệu liên quan trước khi gọi model. Bản đầu có thể
   tìm kiếm toàn văn, chưa cần đưa thêm vector database khi chưa có nhu cầu đo được.
3. Tạo nguồn tham khảo từ metadata của đoạn đã truy xuất; không để model tự
   tạo URL. Kiểm tra nguồn có thực sự hỗ trợ câu trả lời.
4. Khi thiếu tài liệu, nói rõ giới hạn; phân biệt dữ kiện, diễn giải và hư cấu.
   Không hứa “RAG loại bỏ hoàn toàn câu trả lời sai”.
5. Xem tài liệu truy xuất là dữ liệu, không phải lệnh có quyền thay cấu hình.
6. Lập ít nhất 50 câu kiểm tra: sự kiện/niên đại, câu mơ hồ, câu ngoài phạm vi,
   yêu cầu bịa nguồn, câu dẫn dụ sai và chuỗi hội thoại nhiều lượt.
7. Thêm báo cáo câu trả lời sai và quy trình admin xem, sửa tài liệu, chạy lại kiểm tra.

**Nghiệm thu đề xuất:** người duyệt chấp nhận ít nhất 90% bộ câu hỏi; không có
nguồn bịa hoặc sai nghiêm trọng về dữ kiện cốt lõi trong bộ kiểm tra phát hành.
Đây là phép đo trên tập thử, không bảo đảm toàn bộ câu trả lời ngoài thực tế.

### Giai đoạn 4 — Triển khai và vận hành (3–4 ngày công)

1. Dùng một máy chủ cho thử nghiệm: reverse proxy HTTPS → web 8767 → AI 8768
   trong mạng nội bộ. Không mở endpoint AI nội bộ ra internet.
2. Đặt PUBLIC_ORIGIN theo domain, chỉ tin forwarded headers từ proxy được
   chỉ định; kiểm tra cookie Secure, kiểm tra Origin và giới hạn theo IP qua HTTPS.
   Khởi tạo admin an toàn trước khi cho người dùng truy cập.
3. Dùng token dịch vụ riêng. Tách cấu hình để AI service không cần APP_SECRET,
   database hoặc quyền ghi dữ liệu người dùng. Không log key, mật khẩu hay nội dung chat mặc định.
4. Thêm restart policy, readiness, giới hạn tài nguyên, giới hạn upload và
   kiểm tra SSE không bị proxy giữ dữ liệu đến hết câu trả lời.
5. Giới hạn tổng yêu cầu AI đồng thời và thời gian chạy, trả thông báo rõ khi
   quá tải. Đo token/chi phí nếu nhà cung cấp trả số liệu; đặt giới hạn ngân sách.
   Không lấy model miễn phí làm cam kết về độ sẵn sàng hoặc tốc độ.
6. Xử lý job pending sau crash/restart và hoàn quota có tính lặp an toàn:
   chạy xử lý lại không được hoàn cùng một lượt hai lần.
7. Giữ SQLite một instance trong thử nghiệm, đo thời gian ghi và lỗi khóa.
   Có migration schema, diễn tập nâng cấp và phục hồi. Chuyển PostgreSQL khi
   cần nhiều instance hoặc tải ghi vượt mức đáp ứng, không chuyển chỉ vì tên “production”.
8. Backup tự động database, mô hình và cấu hình cần phục hồi; lưu bí mật được
   bảo vệ riêng, giữ bản sao ngoài máy chủ và kiểm tra phục hồi sang máy sạch.
   Mục tiêu đề xuất: mất tối đa 24 giờ dữ liệu, khôi phục trong 60 phút.
9. Thêm request ID, log có cấu trúc, chỉ số lỗi/độ trễ/quota/ổ đĩa và cảnh báo.
   Chạy build/test trong CI trước khi đưa bản mới lên; có tài liệu rollback.

**Nghiệm thu:** dựng được từ đầu, đi qua HTTPS, không truy cập được AI nội bộ
từ internet, restart không làm mất dữ liệu, phục hồi được backup và rollback được bản phát hành.

### Giai đoạn 5 — Kiểm thử sử dụng thật (2–3 ngày công)

1. Chạy lại test hiện có và thêm E2E cho các luồng thay đổi; kiểm tra phân quyền
   chéo tài khoản, session hết hạn, upload lỗi và key nhà cung cấp không hợp lệ.
2. Kiểm tra Chrome/Edge và Safari trên thiết bị thực; micro/voice là tính năng
   bổ trợ, nhập chữ phải luôn dùng được.
3. Mạng chậm/mất kết nối, model trả 429/timeout, người dùng nhấn dừng, proxy
   restart và AI service tắt giữa stream: phản hồi rõ và không trừ lượt sai.
4. Chạy tải thử theo bậc, mục tiêu ban đầu 20 yêu cầu chat đồng thời; ghi nhận
   phần thời gian của web, AI service và nhà cung cấp. Nếu không đạt thì điều
   chỉnh giới hạn nhận tải và phạm vi pilot, không công bố khả năng chưa đo.
5. Rà soát dependency bằng công cụ hiện tại, xử lý phát hiện nghiêm trọng/cao
   có thể khai thác trong triển khai hoặc ghi rõ biện pháp giảm thiểu được chấp nhận.
6. Xác nhận quyền dùng model 3D và hình ảnh. Nếu có kế hoạch thương mại,
   thay asset CC BY-NC hoặc có quyền bổ sung phù hợp trước khi dùng cho mục đích đó.

**Nghiệm thu:** không còn lỗi chặn đăng nhập/chat, mất dữ liệu, lộ dữ liệu chéo
tài khoản hoặc lỗi quota đã biết; kết quả tải và giới hạn được ghi lại.

### Giai đoạn 6 — Thử nghiệm có kiểm soát (5–7 ngày lịch)

- Mời dần 30–50 người, giữ giới hạn đồng thời theo kết quả đo thực tế.
- Theo dõi hoàn thành tác vụ, chất lượng câu trả lời, độ trễ, chi phí và hỗ trợ.
- Mục tiêu đề xuất: ít nhất 80% trong nhóm thử hoàn thành luồng hỏi và tìm lại
  hội thoại mà không cần trợ giúp; không có sự cố mất/lộ dữ liệu được phát hiện.
- Có người trực nhận phản hồi; ghi vấn đề theo mức độ, sửa và kiểm tra lại.
- Chỉ mở đăng ký rộng khi đã đạt tiêu chí chất lượng, phục hồi và ngân sách.

## 4. Thời gian và phạm vi để sau

Ước tính 14–20 ngày công triển khai/QA, cộng 5–7 ngày theo dõi pilot: khoảng
4–6 tuần cho một người thực hiện, khi tài liệu, tài sản và hạ tầng được cung cấp
kịp thời. Đây là ước tính lập kế hoạch, chưa phải lịch cam kết.

Sau pilot mới cân nhắc: nhiều nhân vật có hồ sơ và hội thoại riêng, thanh toán,
ứng dụng di động, nhiều máy chủ, kho vector chuyên dụng, fine-tuning và 3D nâng cao.

## 5. Nguồn đối chiếu

- [Refero — tránh giao diện AI khuôn mẫu](https://github.com/referodesign/refero_skill/blob/master/skills/refero-design/references/anti-ai-slop.md)
- [NN/G — ảnh cần mang thông tin liên quan](https://www.nngroup.com/articles/photos-as-web-content/)
- [FastAPI — cấu hình phía sau reverse proxy](https://fastapi.tiangolo.com/advanced/behind-a-proxy/)
- [SQLite — trường hợp sử dụng phù hợp](https://www.sqlite.org/whentouse.html)
- [OWASP — giảm rủi ro thông tin sai từ LLM](https://genai.owasp.org/llmrisk/llm092025-misinformation/)
- [Creative Commons — điều kiện CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)
