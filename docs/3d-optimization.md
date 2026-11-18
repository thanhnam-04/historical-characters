# Tối ưu GLB khi tải lên

Upload lưu nguyên file gốc, tạo một tác vụ trong SQLite rồi trả về. Một worker
chạy lần lượt các tác vụ bằng encoder Node.js tại máy chủ; không gửi mô hình
đến dịch vụ bên ngoài. Đóng trình duyệt không hủy tác vụ. Tác vụ bị gián đoạn
khi server dừng được xếp hàng lại ở lần khởi động sau.

Mặc định ưu tiên chất lượng:

- Loại dữ liệu accessor/texture trùng; nén hình học bằng Meshopt không lượng tử
  hóa số liệu. Không giảm số đa giác, không thay đổi độ phân giải ảnh, không
  resample animation hoặc bỏ morph target.
- Texture chuyển sang KTX2 UASTC, mức chất lượng 3, có mipmap, tắt RDO; giữ đúng
  sRGB cho màu và linear cho normal/data map. Đây là nén có hao hụt, không phải
  khôi phục pixel gốc chính xác. Giữ bản gốc để đối chiếu khi cần.
- Sau khi ghi GLB, đọc lại và so chữ ký hình học, chỉ số tam giác (chuẩn hóa phép
  xoay tương đương), morph, keyframe và skin. Không công bố nếu kiểm tra thất bại.
- Chỉ chọn bản tối ưu khi file nhỏ hơn bản gốc và bộ nhớ ước tính không tăng.
  Lỗi, vượt thời hạn hoặc không có lợi thì tiếp tục dùng bản gốc.

Admin thấy trạng thái và báo cáo trong **Mô hình 3D** hoặc form **Gắn 3D**. Mô hình
cũ đã tải lên có nút **Tối ưu 3D**. Chức năng upload trực tiếp vào nhân vật chờ
kết quả trước khi chọn mô hình; khi mất kết nối, file đã lưu vẫn nằm trong thư viện.
Nút **Tải bản gốc** luôn trả đúng file gốc.

## Cách tính

Ước tính file lấy từ số byte thực trên ổ đĩa. Ước tính bộ nhớ lấy tổng byte của
các accessor duy nhất, cộng bộ nhớ texture có mipmap:

```
RGBA8:       Σ(width_mip × height_mip × 4)
UASTC 4×4:   Σ(ceil(width_mip / 4) × ceil(height_mip / 4) × 16)
```

Với ảnh lớn, tổng mipmap gần bằng 4/3 mức gốc. Một ảnh RGBA 4096×4096 chiếm
khoảng 85,3 MiB kể cả mipmap; UASTC 4×4 khoảng 21,3 MiB trên thiết bị dùng định
dạng GPU tương ứng. KTX2 được Three.js chuyển mã sang định dạng thiết bị hỗ trợ;
nếu phải fallback RGBA, bộ nhớ có thể cao hơn ước tính nén.

Đây không phải số RAM/GPU đo trực tiếp. Chưa tính shader, framebuffer, driver,
scene graph, bản sao CPU, quá trình giải mã và cách GPU lưu morph targets. Cache
viewer ở trình duyệt đếm kích thước mipmap nén thực khi có, thay cho công thức RGBA.

## Giới hạn và khôi phục

- Upload vẫn tối đa 500 MiB. Bộ tối ưu tự động hiện xử lý nguồn tối đa 128 MiB,
  texture tối đa 4096×4096, mỗi job tối đa 300 giây; các nguồn vượt ngân sách
  vẫn được lưu nguyên bản, không tự hạ chi tiết để ép qua giới hạn.
- Một encoder chạy tại một thời điểm. Heap Node giới hạn 256 MiB và bộ nhớ tuyến
  tính WASM tối đa 256 MiB; đây không phải giới hạn RSS tổng của tiến trình.
- Cần Node.js 22.13+. `scripts/run.py` cài dependencies đã khóa phiên bản trong
  `backend/model_optimizer/` khi cần. Docker đóng gói Node và encoder sẵn.
- File gốc: `backend/data/models/<id>.glb`; bản tối ưu: `<id>.optimized.glb`.
  Backup mã hóa sao lưu cả hai; restore kiểm tra checksum. Tệp xử lý tạm được dọn
  khi hoàn tất, lỗi hoặc hủy. Không thay đổi các mô hình cũ nếu chưa bấm tối ưu.
- URL bản tối ưu có `?optimized=true`, tách cache khỏi file gốc. Draco chưa được
  hỗ trợ; upload GLB thường, Meshopt hoặc KTX2 có dữ liệu nhúng.

## Kết quả trên mô hình rồng đi kèm

Thử trên bản sao `frontend/public/dragon/assets/dragon.glb`, không thay asset gốc:

| Chỉ số | Gốc | Tối ưu |
| --- | ---: | ---: |
| Dung lượng file | 18.749.920 byte | 10.703.580 byte |
| Hình học + texture ước tính | 42.152.548 byte | 22.184.804 byte |
| Tam giác | 168.534 | 168.534 |
| Morph target theo primitive | 53 | 53 |
| Animation | 2 | 2 |

Chữ ký hình học, morph, keyframe và skin khớp. Chưa đo chất lượng cảm nhận trên
toàn bộ mô hình của người dùng; không khẳng định đây là điểm tối ưu toàn cục về
chất lượng/dung lượng.

Tham khảo: [Meshopt trong glTF Transform](https://gltf-transform.dev/modules/functions/functions/meshopt),
[KTX2Loader của Three.js](https://threejs.org/docs/pages/KTX2Loader.html),
[tùy chọn UASTC](https://husong.me/ktx2-encoder/guide/advanced.html).
