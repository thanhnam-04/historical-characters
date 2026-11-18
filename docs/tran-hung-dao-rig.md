# Rig Trần Hưng Đạo

`scripts/rig_tran_hung_dao.py` tạo một GLB mới từ bản quét tĩnh Trần Hưng Đạo hiện tại. Công cụ chỉ được hiệu chỉnh cho mô hình này, không dùng như công cụ gắn xương tự động cho các mô hình khác. Cần Python và NumPy.

```bash
python scripts/rig_tran_hung_dao.py \
  backend/data/models/7f115ef9-3b0a-46f1-97f2-c1fab6885f51.glb \
  backend/data/models/7f115ef9-3b0a-46f1-97f2-c1fab6885f53.glb
python scripts/test_rig_tran_hung_dao.py \
  backend/data/models/7f115ef9-3b0a-46f1-97f2-c1fab6885f53.glb
```

Bản gốc được giữ nguyên. Bản mới khoảng 102,2 MiB, có 18 xương, trọng số skin tối đa 4 xương/đỉnh, 8 morph target và clip `MOTION` lặp 6 giây. Clip tạo chuyển động nhẹ ở thân, đầu và hai cánh tay; chưa có hoạt ảnh đi bộ hay bàn tay. Các xương chân chủ yếu điều khiển phần dưới chân, giữ phần áo dài ổn định. Các trục của mesh được đưa về Y hướng lên, Z hướng trước và giữ nguyên texture.

`DragonLipSync` nhận trực tiếp `jawOpen`, `viseme_aa`, `viseme_E`, `viseme_I`, `viseme_O`, `viseme_U`, `viseme_PP`, `viseme_FF`. Khi có bộ phân tích âm thanh, trình hiển thị hiện tại điều khiển `jawOpen` theo âm lượng; khi không có bộ phân tích, trình hiển thị luân phiên các khẩu hình mô phỏng. Đây chưa phải nhận diện âm vị tiếng Việt từ âm thanh. Bản rig tự chạy clip nghỉ khi mở (trừ khi hệ điều hành yêu cầu giảm chuyển động). Đầu xoay khoảng 9°, thân và hai tay chuyển động nhẹ. Bấm nút chuyển động trong khung 3D để tắt/bật; lựa chọn này được giữ trong phiên trình xem. Mở lại nhân vật sẽ tiếp tục nếu trước đó đang bật.

Khẩu hình là biến dạng cục bộ, biên độ nhỏ của bề mặt quét kín. Không có khoang miệng, răng hoặc lưỡi; phần râu che miệng và chất lượng texture giới hạn độ rõ. Xương hàm được cung cấp cho việc chỉnh sửa sau này; bộ điều khiển giọng nói dùng morph target thay vì quay xương hàm. Muốn mở miệng thật và có biểu cảm rõ hơn cần chỉnh topology vùng môi, tạo khoang miệng và hiệu chỉnh lại trọng số trong phần mềm 3D.

Kiểm chứng: kiểm tra giới hạn buffer, tổng trọng số, inverse bind matrix ở tư thế nghỉ, phạm vi morph target và vòng lặp quaternion. Kiểm tra trình duyệt dùng GLTFLoader/DragonAvatar thật, xác nhận nhận đủ xương/khẩu hình, clip làm đầu chuyển động, âm lượng thử làm miệng cử động và miệng trở về nghỉ sau `endSpeech`. Chưa kiểm chứng phát một hội thoại TTS thật hoặc hiệu năng trên điện thoại. Bản có morph target và skin tăng dung lượng bộ nhớ khi tải.

Trong dữ liệu cục bộ, nhân vật `tran-hung-dao` được gắn với model `7f115ef9-3b0a-46f1-97f2-c1fab6885f53`. Để quay lại bản tĩnh, chọn lại mô hình gốc trong quản trị. Các tệp GLB và SQLite thuộc dữ liệu cục bộ, không được Git theo dõi; triển khai nơi khác cần mang theo dữ liệu hoặc tải GLB lên và gắn lại nhân vật. Bản sao CSDL trước khi đổi và biên bản thay đổi nằm trong `.runtime/rigging/`.
