# Hướng giao diện: thư viện lịch sử và hỏi đáp

Cập nhật 18/11/2026 sau phản hồi giao diện còn giống một mẫu chatbot chung.

## Vấn đề và cách sửa

- Màn hình trước có nhiều cấp tiêu đề lặp, hộp chat nằm trong một hộp lớn và
  gợi ý chung chung. Bản này giữ một cột đọc, gộp công cụ vào đầu hội thoại,
  bỏ khung bao quanh và chỉ dùng đường phân cách giữa các nhóm nội dung.
- Trạng thái trống đưa ba chủ đề cụ thể: Thăng Long, Đông Sơn, Huế, kèm bối cảnh
  và câu hỏi. Chọn câu hỏi chỉ điền ô nhập, không tự gửi và không ghi đè bản nháp.
  Đây là câu hỏi gợi ý, không phải danh mục tài liệu đã được duyệt.
- Đăng nhập dùng một bản đồ có nguồn thay danh sách ba tính năng và lời quảng bá.
  Trên điện thoại, biểu mẫu đứng trước tư liệu, cả về thứ tự hiển thị lẫn thứ tự bàn phím.
- Dùng chữ sans-serif hệ thống, trắng/xám trung tính, mực tối và đỏ nâu cho hành động.
  Không đưa lại kiểu serif/nền kem của bản từng bị phản hồi.
- Bỏ breadcrumb lặp ở chat, thông tin cấu hình AI chỉ xuất hiện trong quản trị.
  Nhãn nguồn thành “Tài liệu để đối chiếu”; vẫn giải thích giới hạn của việc truy xuất.
- Giữ nội dung giới thiệu do quản trị viên cấu hình, giữ báo cáo sai và nguồn đã lưu.
  Công cụ giọng đọc chỉ hiện khi cấu hình cho phép. 3D chỉ tải khi mở, có nút đóng ngay tại mô hình.

## Nguồn tham khảo

- [Rijksmuseum — Discover](https://www.rijksmuseum.nl/en/collection/discover):
  cách tổ chức nội dung theo chủ đề, con người và địa điểm. Chỉ học cách tổ chức,
  không sao chép giao diện hay đưa chức năng chưa có vào sản phẩm.
- [NN/G — Visual Hierarchy](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/):
  phân cấp theo nội dung chính, giảm các yếu tố cạnh tranh với tác vụ đọc và đặt câu hỏi.
- [Bản đồ Hà Nội thể hiện năm 1873 — Wikimedia Commons/BnF](https://commons.wikimedia.org/wiki/File:Hano%C3%AF,_1873._Plan_dessin%C3%A9_par_Pham-Dinh-Bach.jpg):
  tài sản thật dùng tại đăng nhập, có chú thích và đường dẫn nguồn.

CSS được sửa trong app.css và characters.css; không tạo lớp stylesheet ghi đè mới.
Nguồn và thông tin tài sản nằm trong docs/UI_ASSETS.md. Bản này vẫn cần được người dùng
đánh giá cảm giác thiết kế; kiểm thử tự động chỉ xác nhận hoạt động và bố cục.
