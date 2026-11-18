# Kiểm tra dependency — 18/11/2026

## Đã xử lý

- Vite 8.0.13 → 8.3.8, esbuild 0.28.0 → 0.28.2, khóa phiên bản trong package-lock.
- Cryptography 46.0.7 → 50.0.2; requirements runtime và lock đã đồng bộ.
  Bộ kiểm tra mã hóa/mật khẩu/backup được chạy lại để kiểm tra tương thích.
- `pip-audit -r backend/requirements.lock.txt --no-deps --disable-pip`: không phát
  hiện lỗ hổng đã biết sau cập nhật. Đây là kiểm tra package đã khóa, không phải
  chứng nhận toàn hệ thống an toàn.
- `npm audit --omit=dev`: không có phát hiện trong dependency production.

## Phát hiện còn tồn tại trong công cụ phát triển/build

`npm audit` đầy đủ vẫn có 5 mục high lan truyền qua cùng dependency picomatch
4.0.7 (picomatch, fdir, tinyglobby, vite, @vitejs/plugin-react).
[GHSA-fc5q-39xc-vjpf](https://github.com/advisories/GHSA-fc5q-39xc-vjpf)
ghi chưa có bản vá tại thời điểm kiểm tra. Không dùng `npm audit fix --force`
để hạ Vite xuống phiên bản cũ chỉ nhằm làm mất cảnh báo.

Phạm vi triển khai hiện tại: Node/Vite và node_modules nằm trong tầng build;
image chạy cuối cùng chỉ có Python và static assets. Vite dev server bind loopback,
không dùng làm server production. Không nhận glob hoặc cấu hình build từ người
dùng web. Vì vậy đường chạy production đã kiểm tra không đưa input từ người
dùng đến picomatch, nhưng rủi ro công cụ build vẫn cần theo dõi.

Người vận hành cần ghi nhận phát hiện này khi phát hành, theo dõi bản vá upstream,
tránh build repo/config không tin cậy và chạy lại kiểm tra sau khi nâng bản vá.
Không công bố rằng audit đầy đủ đã sạch hoặc không còn mọi rủi ro bảo mật.
