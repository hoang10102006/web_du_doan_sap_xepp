# Kiểm tra bản Smart Sort 12 mô hình

## Phép kiểm tra có thể chạy lại

Dùng môi trường ảo Python 3.13 tại thư mục gốc dự án.

```bash
python -m pip install -r requirements.txt -r requirements-dev.txt
python -m unittest discover -s tests -v
```

Kiểm thử sử dụng NumPy 2.3.5, FastAPI 0.128.2, Uvicorn 0.48.0 và HTTPX 0.28.1. Cả 13 bài kiểm thử đều đạt.

- Xác minh 12 cặp trọng số và scaler, tên cột, số chiều, thứ tự nhãn và thống kê chuẩn hóa tính từ train.
- Kiểm tra các cột và thứ tự nhãn của A, B, C, D trên cả 3 tập. Tính lại loss và accuracy trên train, valid, test cho cả 12 lần chạy, đối chiếu lịch sử, ma trận nhầm lẫn, precision, recall và F1.
- Xác minh từng hàng dự đoán test với bảng đã lưu trên web. Tổng cộng có 27.000 cặp mô hình và mẫu test, từ 2.250 mẫu dùng chung. Không cộng những lần dự đoán này thành 27.000 mẫu độc lập.
- Đối chiếu trực tiếp phép nhân ma trận, ReLU và Softmax cho các mảng mới khi chọn nhiều mô hình. Kiểm tra mặc định, không có đa số, yêu cầu không hợp lệ, giới hạn kích thước, dữ liệu không hữu hạn và mã mô hình sai.
- Xác minh 348 tệp trong kho kết quả, 89 ảnh PNG khác nhau và 94 CSV báo cáo. Kiểm tra các đường dẫn đến trọng số không được phục vụ công khai.

## Kiểm tra trình duyệt

Chromium kết nối HTTP với máy chủ Uvicorn cục bộ. Các thao tác kiểm thử gồm mở 14 bước, chọn từng mô hình, chuyển loss và accuracy, đối chiếu đường học, xem ma trận theo hàng hoặc số mẫu, lọc sai trên test của 12 mô hình, chuyển bộ, xem từng hàng, đổi cột, phóng ảnh, kéo và tải PNG.

Kiểm tra cả một mảng và nhiều mảng, 7 kiểu tạo dữ liệu mẫu, nhập tệp TXT, JSON và CSV, thay đổi lựa chọn theo hàng hoặc cột, sao chép, tải JSON và xuất hai bảng CSV. Các tương tác chính được thử ở chiều rộng 390 và 1.440 px. Kiểm tra bố cục từ 320 đến 1.600 px. Trình duyệt đọc được đủ 89 ảnh gốc và 89 ảnh xem trước.

## Phạm vi

Bộ build Python của Vercel được chạy cục bộ ở chế độ thu thập tài nguyên FastAPI. Kiểm tra hàm Python 3.13, mã suy luận, tệp HTML, kho kết quả và 78 tệp tĩnh. FastAPI cũng có thể phục vụ trực tiếp thư mục tĩnh.

Chưa triển khai lên tài khoản Vercel hay kiểm thử trên thiết bị di động vật lý. Kết quả nghiên cứu được xác nhận từ các CSV đặc trưng và trọng số đã lưu. Không có toàn bộ mảng thô để tái chạy benchmark gốc hoặc đối chiếu từng phép trích xuất ban đầu. Các mảng mới dùng bộ trích xuất NumPy từ phiên bản Smart Sort trước.
