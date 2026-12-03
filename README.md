# HocBE

REST API todo: Express 5, TypeScript, PostgreSQL (Drizzle ORM), JWT + refresh token.
Frontend React (Vite) ở `todo-frontend/`.

## Chạy local

```bash
npm install
cp .env.example .env        # rồi điền DATABASE_URL thật
npm run dev                 # backend :8000, tự chạy migration khi khởi động

cd todo-frontend
npm install
npm run dev                 # frontend :5173
```

Database: dùng Neon (chuỗi kết nối trong `.env`) hoặc `docker compose up -d` rồi dùng
`DATABASE_URL=postgres://todo:todo@localhost:5432/todo`.

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm test` | Test API (PGlite, không cần database thật) |
| `npm run typecheck` | Kiểm tra kiểu TypeScript |
| `npm run db:generate` | Sinh migration mới sau khi sửa `src/db/schema.ts` |
| `npm run db:seed` | Thêm 30 nhân viên mẫu (bỏ qua nếu bảng đã có dữ liệu) |
| `npm run db:studio` | Xem dữ liệu bằng giao diện web |

## API

| Method | Đường dẫn | Ghi chú |
|---|---|---|
| POST | `/api/auth/register`, `/login` | Trả `accessToken` (15 phút) và `refreshToken` (7 ngày) |
| POST | `/api/auth/refresh`, `/logout` | Refresh xoay vòng, mỗi token dùng 1 lần |
| GET/POST | `/api/todos` | Tìm và lọc: `?search=&completed=&categoryId=&page=&limit=` (search không phân biệt hoa thường) |
| GET/PUT/DELETE | `/api/todos/:id` | PUT nhận `title`, `completed`, `categoryId` |
| GET/POST/DELETE | `/api/categories` | |
| GET | `/api/employees` | `?search=&department=&status=&sortBy=&sortOrder=&page=&limit=` (sortBy: code, fullName, department, salary, joinedAt, status) |
| POST | `/api/employees` | Thêm nhân viên (mã NVxxx tự sinh, email không trùng, sđt dạng 0xxxxxxxxx) |
| GET | `/api/employees/:id` | Chi tiết một nhân viên |
| GET | `/api/employees/stats` | Tổng, theo trạng thái, lương trung bình, danh sách phòng ban |
| GET | `/health` | Health check |

Các route `/api/todos`, `/api/categories` và `/api/employees` cần header `Authorization: Bearer <accessToken>`.

## Cấu trúc frontend (`todo-frontend/src`)

```
features/
  auth/        AuthProvider, context, LoginPage, types
  employees/   mọi thứ của nhân viên: components/ hooks/ pages/ types.ts constants.ts utils.ts
  todos/       TodoPage, hooks, types
routes/        AppRoutes, ProtectedRoute, LoginRoute
layouts/       MainLayout (menu + đăng xuất)
pages/         NotFoundPage
lib/           api.ts (fetch + refresh token), queryClient.ts
hooks/         hook dùng chung (useDebounce, useDarkMode)
```

Route: `/login`, `/employees` (bộ lọc nằm trên URL: `?q=&department=&status=&sortBy=&sortOrder=&page=&limit=`),
`/employees/:id` (ngăn chi tiết), `/todos`, còn lại là 404. Khi deploy cần rewrite mọi đường dẫn về
`index.html` (đã có `public/_redirects` cho Netlify và `vercel.json` cho Vercel).

## Deploy (chưa thực hiện)

1. Đẩy code lên GitHub, CI (`.github/workflows/ci.yml`) sẽ chạy `tsc` và test.
2. Backend: Render hoặc Railway. `render.yaml` là cấu hình mẫu. Đặt `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`.
3. Frontend: Vercel hoặc Netlify, đặt `VITE_API_URL=https://<backend>/api` (xem `todo-frontend/.env.example`).
4. `CORS_ORIGIN` của backend phải đúng URL frontend.

## Bài tập SQL

`sql/practice.sql`.
