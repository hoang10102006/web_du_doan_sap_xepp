# Smart Sort · 12 mô hình MLP

Ứng dụng FastAPI và NumPy gồm báo cáo tương tác theo 14 bước, dữ liệu đặc trưng, kết quả huấn luyện và tính năng dự đoán với nhiều mô hình trên một hoặc nhiều mảng mới. Đã chuẩn bị sẵn toàn bộ dữ liệu chạy web. Không cần sửa mã, huấn luyện lại hay chạy công cụ chuẩn bị.

## Triển khai lên Vercel

1. Giải nén **gói ngoài** vào một thư mục riêng. Giữ nguyên tệp **`models/ket_qua.zip`** bên trong. Máy chủ đọc trực tiếp 12 cặp trọng số và scaler từ tệp này.
2. Đưa toàn bộ nội dung đã giải nén lên GitHub, gồm các thư mục `lab`, `models`, `templates` và các tệp ở gốc. Nếu cập nhật dự án cũ, đặt bản mới vào đúng thư mục Vercel đang dùng. Tránh lồng thêm một cấp thư mục. Đừng đưa gói ZIP ngoài vào repository.
3. Chọn **Root Directory** chứa `main.py` và `vercel.json`. Preset **FastAPI** đã có trong cấu hình. Dùng thiết lập cài đặt, build và thư mục đầu ra mặc định. Không cần API key, cơ sở dữ liệu, Node.js hay biến môi trường riêng.
4. Với dự án mới, nhập repository tại [Vercel](https://vercel.com/new) rồi chọn **Deploy**. Với dự án đã kết nối Git, đẩy thay đổi lên nhánh triển khai.
5. Mở `/api/health`. Kết quả cần có `"model_count": 12`. Vào `/#du-doan/all`, chọn **Nhiều mảng** rồi bấm dự đoán để thử 4 mảng có sẵn.

Dữ liệu đặc trưng, báo cáo và ảnh được cung cấp cho khách truy cập website. Các endpoint của ứng dụng không cung cấp trực tiếp trọng số, scaler hay tệp ZIP gốc. Nếu cần giới hạn quyền đọc mã nguồn, hãy dùng repository riêng tư.

## Chạy trên máy tính

Dùng Python 3.13. Trên Windows chạy `run_local.bat`. Trên Linux hoặc macOS chạy `sh run_local.sh`. Lần đầu cần Internet để cài thư viện Python. Sau khi Uvicorn khởi động, mở [http://127.0.0.1:8000](http://127.0.0.1:8000). Giao diện cần máy chủ API để dự đoán.

## Các màn hình

| Mục | Chức năng |
| --- | --- |
| Tổng quan | Chuyển chỉ số trên bảng màu của 12 cấu hình và chọn ô để xem chi tiết. Hai chỉ số test ở đầu trang thuộc A · 64–32. |
| Quy trình | Xem B1 đến B14, gồm sinh mảng, benchmark, chọn mẫu bằng MILP, trích xuất đặc trưng, EDA, tương quan, VIF, Kruskal–Wallis, lựa chọn cột, chia tập, chuẩn hóa, huấn luyện, kiểm thử, kiến trúc và đánh giá. |
| Dữ liệu | Chọn bộ A–D, train/valid/test, nhãn, các cột và thứ tự sắp xếp. Riêng tập test cho phép chọn mô hình cùng bộ, lọc dự đoán đúng, sai hoặc nhãn dự đoán. Bấm số hàng để xem giá trị gốc. |
| Biểu đồ | Lọc theo bước, mô hình hoặc tên cột. Mở ảnh, chọn vùng, kéo, lăn chuột, chạm hai lần hoặc chụm hai ngón. Dùng ← và → để chuyển ảnh, + và − để thu phóng, 0 để đặt lại, Esc để đóng. |
| Mô hình | So sánh chỉ số và các đường học của những hàng đã đánh dấu. Bấm tên mô hình để xem kiến trúc, tham số, loss, accuracy, ma trận nhầm lẫn và các tệp báo cáo. Chọn một ô ma trận để mở đúng các mẫu test. |
| Dự đoán | Chọn mô hình riêng lẻ, một hàng, một cột hoặc cả 12. Nhập hoặc tải dữ liệu mới. Xem điểm Softmax, số phiếu, giá trị đặc trưng, ý nghĩa và Z-score. Xuất JSON hoặc CSV. |

## Cách nhập dữ liệu mới

- **Một mảng** nhận chuỗi số như `5, -3, 2.5, 8`, JSON `[5,-3,2.5,8]` hoặc đối tượng `{"array":[5,-3,2.5,8]}`.
- **Nhiều mảng** nhận mỗi dòng một mảng, JSON lồng như `[[5,3,1],[2,4,6]]` hoặc đối tượng `{"arrays":[[5,3,1],[2,4,6]]}`. Khi nhập tệp CSV nhiều dòng, chọn chế độ này trước khi mở tệp.
- TXT và CSV dùng dấu phẩy, chấm phẩy hoặc khoảng trắng để tách số. Dùng dấu chấm cho phần thập phân. Tệp chỉ chứa số và không có tiêu đề. Các CSV đặc trưng của dự án là dữ liệu đã trích xuất, không dùng làm mảng số thô.
- Mỗi mảng có ít nhất 2 số hữu hạn. Mỗi lượt nhận tối đa 100 mảng, tổng cộng 100.000 phần tử và yêu cầu tối đa 3 MB. Trình duyệt và NumPy dùng độ chính xác 64 bit. Số nguyên quá lớn có thể mất độ chính xác.
- Chế độ nhiều mảng có sẵn bốn ví dụ. Khi chọn cả 12 mô hình, mảng thứ hai có 6 phiếu Quick Sort, 5 phiếu Shell Sort và 1 phiếu Tim Sort. Đây là trường hợp không có đa số tuyệt đối.

Mỗi mảng chỉ cần trích xuất 20 đặc trưng một lần. Từng mô hình lấy đúng cột theo thứ tự lưu trong scaler riêng. Cột chung có cùng mean và std trong các lần chạy này. Nút **CSV đặc trưng** lưu giá trị gốc, ý nghĩa, công thức, Z-score, danh sách bộ và mô hình sử dụng. Các cột không được mô hình đã chọn sử dụng sẽ để trống Z-score. **CSV dự đoán** lưu một hàng cho mỗi cặp mảng và mô hình. JSON còn có mảng đầu vào, cấu trúc, điểm Softmax, các giá trị chuẩn hóa và từ điển đặc trưng.

## Cách đọc kết quả

| Bộ | Số đầu vào | Hai tầng ẩn | Số đầu ra |
| --- | ---: | --- | ---: |
| A | 20 | 64–32, 32–16, 16–8 | 3 |
| B | 16 | 64–32, 32–16, 16–8 | 3 |
| C | 11 | 64–32, 32–16, 16–8 | 3 |
| D | 9 | 64–32, 32–16, 16–8 | 3 |

Bốn bộ dùng chung 15.000 hàng, gồm 10.500 train, 2.250 validation và 2.250 test. Model A · 64–32 được chọn mặc định vì có validation loss nhỏ nhất ở epoch được lưu. Mô hình này đạt 2.229/2.250 mẫu đúng, accuracy 99,07% và F1 macro 99,04% trên test. D · 64–32 có accuracy validation cao nhất tại epoch được lưu, đạt 99,33%. Số 1.000 trong tên lần chạy là giới hạn epoch. Mỗi lần thực tế dừng sau 25 epoch liên tiếp không cải thiện validation loss.

Mỗi mô hình có một phiếu cho nhãn có điểm Softmax cao nhất. Chỉ kết luận theo đa số khi một nhãn được hơn 50% số phiếu. Biểu quyết là cách tổng hợp để tham khảo, chưa được đánh giá như một mô hình riêng. Accuracy test đo tỷ lệ khớp với nhãn benchmark. Để xác nhận thuật toán nhanh nhất trên một máy cụ thể cần đo thời gian chạy sắp xếp. Thời gian hiển thị trong dự đoán chỉ đo trích xuất và suy luận trên máy chủ.

## API

- `GET /api/health` trả trạng thái và giới hạn đầu vào.
- `GET /api/models` trả 12 mã mô hình, danh sách đặc trưng, cấu trúc, cấu hình và chỉ số đã lưu.
- `POST /api/predict` nhận đúng một trường `array` hoặc `arrays`. Danh sách `models` là tùy chọn. Nếu bỏ qua, ứng dụng dùng A · 64–32. Khi gửi một mảng và một mô hình, phản hồi vẫn có các trường kết quả đơn.
- `GET /docs` mở Swagger UI. Riêng trang Swagger mặc định có thể tải tài nguyên ngoài.

Ví dụ yêu cầu dự đoán hai mảng trên hai mô hình.

```json
{
  "arrays": [[3,2,1],[7,4,7,8,2]],
  "models": ["A_64_32_1000e", "D_16_8_1000e"]
}
```

## Thành phần gói

| Đường dẫn | Nội dung |
| --- | --- |
| `main.py`, `inference.py`, `features.py` | FastAPI, kiểm tra đầu vào, nạp trọng số, trích xuất và dự đoán. |
| `models/ket_qua.zip` | Nguyên bản kết quả 12 lần chạy, gồm 348 tệp. Giữ nguyên cả tên và vị trí. |
| `templates/index.html`, `lab/*.js`, `lab/*.css`, `lab/fonts` | Giao diện, logic tương tác và phông Inter kèm giấy phép. |
| `lab/dataset_A` đến `lab/dataset_D` | 12 CSV dữ liệu gốc theo bộ và tập. |
| `lab/charts`, `lab/previews.json`, `lab/report.json` | 53 biểu đồ EDA và chuẩn hóa, ảnh xem trước, 94 bảng CSV và thống kê tổng hợp. 36 ảnh huấn luyện và kiểm thử được đọc từ kho kết quả. Ảnh chuẩn hóa giống nhau được gộp trên giao diện. |
| `tools/main_training.py.txt` | Bản lưu nguyên văn script huấn luyện người dùng cung cấp. Tệp này chỉ để đối chiếu, phụ thuộc các module nghiên cứu ngoài gói và không chạy khi triển khai. |
| `tools/prepare.py` | Tái lập dữ liệu báo cáo và kiểm tra các lần chạy từ tài nguyên đã đóng gói. Đã chạy sẵn. |
| `tests/`, `TEST_REPORT.md` | Kiểm thử và phạm vi xác minh. |

Mảng thô cho toàn bộ tập huấn luyện, số đo từng lần chạy thuật toán và mã nguồn đầy đủ của bộ sinh không nằm trong dữ liệu được cung cấp. Gói này phục vụ xem kết quả, kiểm tra mô hình và dự đoán mới. Mã huấn luyện gốc không phải một phụ thuộc của ứng dụng.

Xem tài liệu triển khai [FastAPI trên Vercel](https://vercel.com/docs/frameworks/backend/fastapi) và [Python runtime](https://vercel.com/docs/functions/runtimes/python).
