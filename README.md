# BrainStreak

Nền tảng luyện thi và trắc nghiệm thông minh (React + Vite + Express).

## Chạy nhanh (không cần cài PostgreSQL)

```bash
npm run build
npm start
```

Mở trình duyệt tại `http://localhost:3001`.
Mặc định backend tự động tạo và lưu dữ liệu SQLite tại `server/data/brainstreak.sqlite`.

## Tài khoản Admin mặc định

Tự động được tạo khi khởi động server lần đầu:

- **Email:** `admin@brainstreak.local`
- **Mật khẩu:** `Admin@123`

Có thể đổi bằng biến môi trường `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` trong `server/.env`.

## Chạy chế độ phát triển (dev)

```bash
# Terminal 1: Backend API
npm run dev:server

# Terminal 2: Frontend Vite (proxy /api -> :3001)
npm run dev
```

## Dùng PostgreSQL (tùy chọn khi deploy)

Tạo file `server/.env` (tham khảo `server/.env.example`) và đặt `DATABASE_URL`. Khi có biến này, server tự động chuyển sang PostgreSQL và khởi tạo bảng từ `server/schema.sql`.
