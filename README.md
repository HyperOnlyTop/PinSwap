# Pin Swap

Tài liệu tổng quan dự án Pin Swap (frontend + backend). README này mô tả kiến trúc, các chức năng chính, cách chạy dự án, biến môi trường quan trọng, các endpoint chính và hướng dẫn quản trị cơ bản.

---

## Mục lục
- **Mô tả ngắn**
- **Tính năng chính**
- **Kiến trúc & Công nghệ**
- **Cấu trúc code chính**
- **Luồng thu gom thủ công (Manual collection)**
- **Forms công khai (Public Forms)**
- **Quyền hạn (Roles)**
- **Cài đặt & Chạy**
- **Biến môi trường**
- **API chính (ví dụ)**
- **Các model dữ liệu chính**
- **Hướng phát triển tiếp theo**

---

## Mô tả ngắn
Pin Swap là hệ thống web cho phép người dùng thu gom pin (pin cũ), ghi nhận ảnh/địa điểm, trao đổi điểm lấy voucher, và quản lý bởi admin/doanh nghiệp. Gồm frontend (React) và backend (Node.js + Express + MongoDB).

## Tính năng chính

- Đăng ký / đăng nhập người dùng (JWT)
- Thu gom pin: ảnh / điểm / phương thức (scan / auto / manual)
- Thu gom thủ công: tạo yêu cầu, cần doanh nghiệp và admin duyệt (có thể cấu hình chính sách duyệt một bên)
- Doanh nghiệp: dashboard để quản lý voucher, duyệt thu gom thủ công, thống kê
- Admin: quản lý người dùng, doanh nghiệp, voucher, forms, duyệt thu gom thủ công và các tác vụ quản trị
- Voucher: CRUD (admin), quản lý voucher theo doanh nghiệp (business-scoped), người dùng có thể redeem
- Bảng xếp hạng (leaderboard) hiển thị người dùng theo điểm
- Lịch sử thu gom có phân trang server-side
- Forms công khai: gửi yêu cầu đăng ký địa điểm / tạo voucher / gửi tin tức (lưu `FormRequest`)
- Notifications lưu trong DB; cố gắng gửi email nếu SMTP được cấu hình
- Upload ảnh/scan + hệ thống image-hash để phát hiện trùng lặp và crop ảnh

Chi tiết chức năng theo mô-đun (tóm tắt):

- Auth: register/login, fetch profile, reset password
- Scan / Collections: upload ảnh, detect pins, tạo collection, lịch sử, manual approval
- Business: quản lý pending collections, vouchers, approve/reject
- Admin: quản lý users/businesses/vouchers/forms/collections, dashboards
- Vouchers: issue, list, redeem, voucher history
- Forms: công khai gửi form, admin review
- Notifications: in-app + optional email
- Image pipeline: dedupe (image-hash), crop, optional OCR/detect scripts

## Kiến trúc & Công nghệ
- Frontend: React (Create React App), React Router, Contexts (Auth, Pin, Voucher), axios
- Backend: Node.js, Express, Mongoose (MongoDB), JWT, Multer (upload), Nodemailer (email)
- DB: MongoDB (Mongoose models)

## Cấu trúc code chính

- `node-mongo-backend/` — backend server
  - `src/index.js` — entry point server
  - `src/routes/` — các route chính: `authRoutes.js`, `userRoutes.js`, `businessRoutes.js`, `collectionRoutes.js`, `formRoutes.js`, `adminRoutes.js`, v.v.
  - `src/controllers/` — controller cho logic nghiệp vụ: `collectionController.js`, `adminController.js`, `businessController.js`, `voucherController.js`, `formController.js`, `userController.js`, etc.
  - `src/models/` — schema Mongoose: `collectionModel.js`, `formRequestModel.js`, `voucherModel.js`, `userModel.js`, `businessModel.js`, `notificationModel.js`, etc.

- `src/` (root) — frontend React app
  - `src/pages/` — pages: `PinCollection.js`, `CollectionHistory.js`, `BusinessDashboard.js`, `AdminDashboard.js`, `PublicForms.js`, `Leaderboard.js`, v.v.
  - `src/components/` — Header, Footer, ChatWidget, other UI components
  - `src/contexts/` — `AuthContext`, `PinContext`, `VoucherContext`
  - `src/utils/axiosConfig.js` — axios instance with token injection and response handling

## Luồng thu gom thủ công (Manual collection)
- Khi người dùng gửi thu gom thủ công (method = `manual`), server lưu record với trạng thái `pending` và hai cờ `businessApproved` và `adminApproved` mặc định false.
- Nếu submission gắn với một `businessId`, doanh nghiệp đó sẽ nhận thông báo; cả doanh nghiệp và admin đều cần duyệt (hai bước):
  - Doanh nghiệp thực hiện `POST /api/collections/:id/business-approve` (hoặc qua giao diện Business Dashboard)
  - Admin thực hiện `POST /api/admin/collections/:id/admin-approve`
- Khi cả hai đã duyệt, backend gán `status='completed'` và cộng điểm cho user theo `totalPoints` trong bản ghi collection.
 - Khi người dùng gửi thu gom thủ công (method = `manual`), server lưu record với trạng thái `pending` và hai cờ `businessApproved` và `adminApproved` mặc định false.
 - Nếu submission gắn với một `businessId`, doanh nghiệp đó sẽ nhận thông báo; doanh nghiệp và admin cần duyệt (mặc định hai bước):
   - Doanh nghiệp: `POST /api/collections/:id/business-approve`
   - Admin: `POST /api/admin/collections/:id/admin-approve`
 - Khi điều kiện duyệt thỏa (cấu hình mặc định là cả hai), backend gán `status='completed'` và cộng điểm cho user theo `totalPoints` trong bản ghi collection. (Kiểm tra `node-mongo-backend/src/controllers/*` để xác định chính sách hiện tại; hệ thống đã từng được sửa để cho phép hoàn tất sau 1 approval.)

## Forms công khai (Public Forms)
- Endpoint công khai để gửi: `POST /api/forms` với payload: `{ type: 'location'|'voucher'|'news', data: {...}, contact: {name,email,phone} }`.
- Các forms được lưu trong collection `formrequests` (model `formRequestModel.js`) cùng trạng thái `pending|reviewed|rejected`.
- Admin có thể: `GET /api/forms` (paginated), `PATCH /api/forms/:id` (cập nhật status/data/contact), `DELETE /api/forms/:id`.
- Frontend có page `/forms` (component `PublicForms.js`) để gửi các yêu cầu này; Admin quản lý trong `AdminDashboard` → tab `Forms`.

## Quyền hạn (Roles)
- `user` / `citizen`: người dùng bình thường, có thể thu gom, gửi forms, đổi voucher
- `business`: tài khoản doanh nghiệp — có dashboard để quản lý voucher, duyệt thu gom thủ công liên quan tới doanh nghiệp, xem thống kê
- `admin`: toàn quyền — duyệt doanh nghiệp, duyệt thu gom thủ công, quản lý users, vouchers, forms, notifications
- Lưu ý: middleware `isAdminOrBusiness` đã được điều chỉnh để chặn doanh nghiệp chưa được admin `verified` (trả 403) — nghĩa là doanh nghiệp chưa duyệt không thể sử dụng các chức năng trong Business Dashboard.

## Cài đặt & Chạy (local)

1. Backend

```powershell
cd node-mongo-backend
npm install
# copy .env.example (nếu có) -> .env và sửa biến
npm start
```

2. Frontend

```powershell
cd ..\
npm install
npm start
```

Frontend dev mặc định proxy API tới `http://localhost:5000` (xem `package.json` root: `proxy`).

### Docker (recommended)
Từ thư mục gốc dự án:

```bash
docker-compose up --build
```

Lưu ý:

- Khi frontend chạy trong container nhưng bạn truy cập ứng dụng từ browser trên host, hãy đảm bảo `REACT_APP_API_URL` trỏ tới `http://localhost:5000` (backend published port) trong `docker-compose.yml`.
- Backend container cần `MONGO_URI=mongodb://mongo:27017/PinSwap` trong `node-mongo-backend/.env` để kết nối tới service `mongo`.

## Biến môi trường quan trọng (backend)
- `MONGO_URI` — MongoDB connection string (ví dụ `mongodb://localhost:27017/PinSwap`)
- `PORT` — cổng server (mặc định 5000)
- `JWT_SECRET` — secret cho JWT (mặc định code có fallback `'secret'` nếu không set)
- `FRONTEND_URL` / `REACT_APP_FRONTEND_URL` — để redirect reset password
- SMTP / mail settings (nếu muốn gửi email): `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`
- Các biến khác (tùy code): API keys cho tích hợp (Google, GeminAI, etc.)

## API chính (ví dụ)

Below is a web-focused API reference grouped by feature. For full details (body / response examples) I can generate `docs/API.md` or a Swagger spec on request.

Auth
- POST /api/auth/register — public
  - Body: { name, email, password }
  - Returns: created user (no token) or success message
- POST /api/auth/login — public
  - Body: { email, password }
  - Returns: { token }
- GET /api/users/me or GET /api/auth/me — auth
  - Returns: current user profile
- POST /api/auth/forgot-password — public
  - Body: { email } — send reset link
- POST /api/auth/reset-password — public
  - Body: { token, password }

Users
- GET /api/users/me — auth — current user
- PATCH /api/users/:id — auth — update profile (admin may update other users)

Collections & Scan
- POST /api/scan — auth
  - multipart/form-data images — runs detection/ocr, returns detected items, crops, confidence
- POST /api/collections — auth
  - Body: { method: 'scan'|'auto'|'manual', items: [...], totalPoints, photos: [...], photoUrl, businessId? }
  - Creates collection record (status: pending or completed depending on flow)
- GET /api/collections — auth
  - Query: page, limit, method, userId, businessId — paginated list
- GET /api/collections/:id — auth — details incl photos, items
- POST /api/collections/:id/business-approve — auth (business)
- POST /api/admin/collections/:id/admin-approve — auth (admin)
- POST /api/collections/:id/reject — auth (business/admin)

Business
- GET /api/businesses/:id/collections?status=pending — auth (business)
- POST /api/businesses/:id/vouchers — auth (business)
- GET /api/businesses/:id/vouchers — auth (business)

Admin
- GET /api/admin/users — auth (admin) — list users (paginated)
- GET /api/admin/businesses — auth (admin)
- POST /api/admin/businesses/:id/approve — auth (admin)
- GET /api/admin/collections — auth (admin)
- POST /api/admin/collections/:id/admin-approve — auth (admin)

Vouchers
- GET /api/vouchers — public or auth — list
- POST /api/vouchers/:id/redeem — auth — user redeems a voucher (deduct points)
- GET /api/vouchers/:id — auth — voucher details

Forms (public)
- POST /api/forms — public
  - Body: { type: 'location'|'voucher'|'news', data: {...}, contact: { name, email, phone } }
- GET /api/forms — auth (admin) — paginated
- PATCH /api/forms/:id — auth (admin)
- DELETE /api/forms/:id — auth (admin)

News / Events / Locations
- GET /api/news, POST /api/news (admin), GET /api/news/:id
- GET /api/events, POST /api/events (admin), POST /api/events/:id/register
- GET /api/locations, POST /api/locations (admin/business)

Feedback
- POST /api/feedback — auth — submit feedback
- GET /api/feedback — auth/admin — list feedbacks
- DELETE /api/feedback/:id — auth/admin

Uploads / ImageHash
- POST /api/uploads — auth — multipart upload
- GET /api/imagehashes — admin — inspect hash entries

Leaderboard / Stats
- GET /api/leaderboard — public — top users by points
- GET /api/admin/stats — admin — aggregated stats

Notifications
- GET /api/notifications — auth — list user notifications
- POST /api/notifications/mark-read — auth — mark read

Chat
- POST /api/chat/message — auth
- GET /api/chat/threads — auth

- Users:
  - `GET /api/users/me` — thông tin người dùng (cần token)

- Collections:
  - `POST /api/collections` — tạo thu gom (method: `manual|scan|auto`)
  - `GET /api/collections` — danh sách (hỗ trợ `page`, `limit`, `method`)
  - `POST /api/collections/:id/business-approve` — doanh nghiệp duyệt
  - `POST /api/admin/collections/:id/admin-approve` — admin duyệt

- Forms:
  - `POST /api/forms` — gửi public form (location/voucher/news)
  - `GET /api/forms` — admin list (paginated)
  - `PATCH /api/forms/:id` — admin cập nhật (status/contact/data)
  - `DELETE /api/forms/:id` — admin xóa

- Admin (vài route tiêu biểu):
  - `GET /api/admin/stats` — thống kê chung
  - `GET /api/admin/users` — list users (paginated)
  - `GET /api/admin/businesses` — list businesses (filter pending)
  - `POST /api/admin/businesses/:id/approve` — phê duyệt doanh nghiệp
  - `GET /api/admin/vouchers` — list vouchers (paginated)

## Các model dữ liệu chính (tóm tắt)
- `User` — thông tin user, role, points, status (active/locked)
- `Business` — liên kết tới `userId`, companyName, taxCode, verified
- `Collection` — record thu gom: userId, method, items, totalPoints, photos, businessId, status, businessApproved, adminApproved
- `Voucher` — voucher item: title, description, businessId, images, quantity, pointsRequired
- `FormRequest` — public forms: type, data, contact, status, createdAt
- `Notification` — thông báo trong app (và email nếu có cấu hình)

## Ghi chú vận hành & testing
- Khi backend không có SMTP cấu hình, email sẽ không gửi nhưng hệ thống vẫn lưu Notification trong DB.
- Một số chức năng như image-hash (phát hiện duplicate hình) và các scripts `runs/detect/*` đã có trong repo; xem folder `node-mongo-backend/runs` và `scripts/`.

Troubleshooting tips
- Frontend → Backend connection problems:
  - If frontend is served from a container but browser is on host, set `REACT_APP_API_URL=http://localhost:5000` (host-published backend) before starting frontend. For create-react-app env is baked at build time.
  - Check browser DevTools Network tab and backend logs for failing requests.
- Backend → Mongo:
  - Use `MONGO_URI=mongodb://mongo:27017/PinSwap` when running via docker-compose so the backend container resolves the `mongo` service.


## Hướng phát triển tiếp theo (gợi ý)
- Thêm quyền doanh nghiệp để xem forms liên quan đến doanh nghiệp
- Gửi email/notification khi admin cập nhật trạng thái form
- Nâng cấp validation form (server + client) theo từng `type` cụ thể
- Thêm chi tiết modal/chi tiết trong Admin Forms (xem full payload, file ảnh)
- Thêm tests E2E cho flows duyệt thủ công và forms

---

Nếu bạn muốn mình mở rộng README (thêm API reference chi tiết cho từng endpoint, mô tả body/responses, hoặc tạo swagger spec / Postman collection), hãy cho biết phạm vi (ví dụ: chỉ endpoints admin, hay toàn bộ API). Tôi có thể tạo file swagger.json hoặc Postman collection tiếp theo.
