# Phát triển MewCode trên máy

Không cần ChatGPT Plus hay quyền Sites để chạy mã nguồn local. Quyền cập nhật
website đang host trên Sites là riêng biệt với quyền chỉnh sửa repository.

## Khởi động

Cài Node.js >=22.13.0 (kèm npm), mở terminal trong thư mục repository rồi chạy:

```sh
npm run install:ci
npm run dev -- --hostname 127.0.0.1
```

Chỉ cần cài dependencies lần đầu hoặc khi lockfile thay đổi. Mở URL terminal
in ra, thường là http://127.0.0.1:5173. Lưu file để cập nhật giao diện bằng HMR.
Dừng server bằng Ctrl+C.

Đăng nhập giả lập local tại:
http://127.0.0.1:5173/signin-with-chatgpt?return_to=/

Mock auth chỉ dành cho development loopback, không dùng cho production.
Database local lưu trong `.wrangler/state`, độc lập với dữ liệu website cũ.
Không commit thư mục này hay các file môi trường.

Lịch sử nộp bài mới lưu cả code. Trước khi dùng tính năng này trên database
local đã có sẵn, chạy `npm run build`, rồi áp dụng migration bổ sung:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0002_submission_sources.sql
```

Migration tạo bảng riêng, không xóa lịch sử cũ. Các lần nộp trước khi có tính
năng này vẫn hiện kết quả nhưng không thể khôi phục code chưa từng được lưu.

## Các tính năng phụ thuộc dịch vụ

- Game, chạy thử SQL và trình chạy Python/JavaScript không gắn bài học có thể chạy local.
- Nộp SQL được server chấm bằng SQLite trong môi trường Python cô lập của Judge0;
  chỉ cho phép một truy vấn đọc, tối đa 1000 hàng kết quả. Không chạy SQL học viên trên D1.
- Chấm bài học bằng Judge0 cần mạng và dịch vụ Judge0 khả dụng.
- Gemini cần cấu hình server-side riêng; không có khóa thì phần AI sẽ không
  hoạt động. Không gửi API key qua chat hoặc commit vào Git.
- Trợ giảng local hỗ trợ Ollama với model `qwen2.5-coder:1.5b` nếu đã cài.
- Gói ChatGPT và chi phí API AI là hai dịch vụ riêng biệt.

## Kiểm tra trước khi đưa thay đổi lên GitHub

```sh
npm test
npx tsc --noEmit --incremental false
npm run lint
npm run build
```

Push GitHub lưu mã nguồn; không tự cập nhật website trừ khi đã cấu hình pipeline
deploy. URL Sites hiện có chỉ cập nhật khi có quyền deploy đúng project.
Chuyển sang hosting khác cần cấu hình đăng nhập, database và secrets tương ứng.
