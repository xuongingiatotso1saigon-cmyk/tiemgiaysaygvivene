# G’Vive Giặt Sấy

Website tĩnh bằng HTML, CSS và JavaScript, dùng ảnh thật của tiệm. Không cần cài thư viện hoặc chạy build trước khi đưa lên GitHub Pages.

## Chạy thử

Trong thư mục dự án, chạy `python3 -m http.server 3000` và mở http://localhost:3000/.

## Đưa lên GitHub Pages

Đẩy nội dung thư mục này lên nhánh `main` của repository. Trong **Settings → Pages**, chọn **Deploy from a branch → main → / (root)** rồi bấm **Save**. Các đường dẫn tài nguyên dùng đường dẫn tương đối để chạy được trong trang của repository.

## Sửa nội dung

- `index.html` chứa thông tin tiệm, bảng giá hiển thị và ảnh.
- `booking.js` chứa danh mục, cách tính giá, menu nước và mốc lấy đồ tối thiểu.
- `app.js` chứa logic đặt lịch và số nhận SMS. Khi đổi hotline, sửa thêm các liên kết gọi trong `index.html`.
- Yêu cầu đặt lịch được tạo trong trình duyệt. Khách tự gửi SMS hoặc gọi tiệm để xác nhận. Website không lưu thông tin khách trên máy chủ.
- Với chăn, drap từ 1,5 kg, bảng giá gốc cho thấy mức 25.000 ₫/kg nhưng mốc áp dụng bị che. Đơn để tiệm báo giá cho nhóm này và giày dép.
