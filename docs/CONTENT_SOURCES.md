# Tài liệu khởi đầu và bước duyệt

`frontend/public/assets/starter-documents.json` gồm ba ghi chú ngắn, đều ở trạng
thái draft. Nút “Nhập bản nháp gợi ý” trong admin chỉ tạo bản nháp; không tự duyệt.
Đây chưa phải bộ tài liệu đầy đủ cho ba chủ đề và chưa chứng minh chất lượng AI.

Nguồn đã kiểm tra ngày 18/11/2026:

- [UNESCO — Hoàng thành Thăng Long](https://whc.unesco.org/en/list/1328/).
- [Bảo tàng Lịch sử quốc gia — Văn hóa Đông Sơn: quá trình phát hiện và nghiên cứu](https://baotanglichsu.vn/VI/Articles/3101/15921/van-hoa-djong-son-qua-trinh-phat-hien-va-nghien-cuu.html).
- [UNESCO — Quần thể di tích Cố đô Huế](https://whc.unesco.org/en/list/678/).

Hai ghi chú từ UNESCO diễn đạt lại bằng tiếng Việt, không phải bản dịch chính thức.
Mô tả gốc và các phần tóm lược tương ứng tuân theo [CC BY-SA IGO 3.0](https://creativecommons.org/licenses/by-sa/3.0/igo/);
nguồn, cơ quan xuất bản và việc diễn đạt lại được ghi trong ghi chú. Điều này
không thay đổi giấy phép của mã nguồn hoặc mô hình 3D. Ghi chú Đông Sơn chỉ tóm
lược thông tin, không sao chép toàn văn hoặc hình ảnh của bảo tàng.

Trước khi duyệt: đối chiếu toàn văn, kiểm tra niên đại/thuật ngữ, xác nhận quyền
sử dụng, bổ sung thông tin thiếu và ghi người chịu trách nhiệm. Tài liệu sai có
thể chuyển về draft để ngừng truy xuất. Lịch sử tài liệu và trả lời có thể cần
quy trình biên tập chặt hơn khi mở rộng ra nhiều người duyệt.

Bộ `evals/history-pilot.json` gồm 50 tình huống, chưa có bộ đáp án/nguồn chuẩn
được duyệt. Dùng `scripts/evaluate.py` để kiểm tra cấu trúc, sau đó nhập kết quả
đã được người phụ trách chấm. Không thể coi việc có đủ 50 câu hỏi là đã đạt 90%.
