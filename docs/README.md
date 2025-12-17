PinSwap — Project Overview

Short description
- PinSwap is a web + mobile application for scanning "pins" (images), collecting points, issuing vouchers, and admin/business moderation.

Web (frontend) structure
- Pages (src/pages): Home, Login, Register, ForgotPassword, ResetPassword, Dashboard, Profile, PinCollection, CollectionHistory, VoucherExchange, Events, EventRegistrations, News, NewsDetail, Map, Leaderboard, ImageStats, Feedback, Admin (AdminDashboard, EventsAdmin, LocationsAdmin, NewsAdmin, VoucherManagement), Business (BusinessDashboard).
- Admin tabs (src/pages/admin/tabs): UsersTab, BusinessesTab, CollectionsTab, ManualApprovalTab, VouchersTab, FormsTab, FeedbackTab, DashboardOverview.
- Key components (src/components): PinScanner, LocationQRScanner, Header, Footer, ChatWidget, GoogleLoginButton, FacebookLoginButton, DuplicateWarning, SubscribeForm, LockedAccountModal.
- Contexts: AuthContext, PinContext, VoucherContext.

Mobile app (mobile-app/src)
- Screens mirror core flows: HomeScreen, Login/Register/Forgot/Reset, ProfileScreen, PinCollectionScreen, CollectionHistoryScreen, VoucherExchangeScreen, NewsScreen/NewsDetailScreen, MapScreen, LeaderboardScreen, FeedbackScreen, EventsScreen, Business/Admin mobile screens.

Backend (node-mongo-backend)
- Routes (src/routes): authRoutes, userRoutes, businessRoutes, adminRoutes, collectionRoutes, scanRoutes, uploadRoutes, newsRoutes, eventRoutes, locationRoutes, feedbackRoutes, formRoutes, voucherRoutes, leaderboardRoutes, imageHashRoutes, chatRoutes, subscribeRoutes, publicRoutes.
- Models (src/models): User, Business, Collection, ImageHash, Notification, Voucher, VoucherHistory, News, Location, Feedback, FormRequest, Event, EventRegistration, CheckIn, Subscriber, etc.
- Core features: image hash/deduplication, OCR integration, manual approval workflow (admin/business), notifications, voucher issuance, leaderboard, uploads.

Important files
- Frontend API base: uses `REACT_APP_API_URL` (injected at build time or via env when running dev). Check this if frontend can't reach backend.
- Backend DB config: `node-mongo-backend/.env` (MONGO_URI). In Docker Compose the backend should use `mongodb://mongo:27017/PinSwap` so the container can resolve the `mongo` service.
- Docker: `docker-compose.yml` runs frontend (dev), backend, and mongo. Frontend dev server runs in container but the browser on host must call the host-published backend port (usually http://localhost:5000).

Run locally (dev)
- Using docker-compose (recommended for parity):

```bash
# from project root
docker-compose up --build
```

- Frontend dev (host):
  - Ensure `REACT_APP_API_URL` points to `http://localhost:5000` when using docker-compose that publishes backend to host.
- Backend (locally or in container):
  - Ensure `node-mongo-backend/.env` contains `MONGO_URI=mongodb://mongo:27017/PinSwap` when using compose, or `mongodb://localhost:27017/PinSwap` for local dev.

Test endpoints (curl examples)
```bash
# register
curl -i -X POST http://localhost:5000/api/auth/register -H "Content-Type: application/json" -d '{"name":"Test","email":"test@example.com","password":"Abc12345"}'
# login
curl -i -X POST http://localhost:5000/api/auth/login -H "Content-Type: application/json" -d '{"email":"test@example.com","password":"Abc12345"}'
```

Common troubleshooting
- Frontend → Backend connection issues:
  - If frontend served in container but browser shows network errors to `/api/*`, confirm `REACT_APP_API_URL` used by the running frontend. For create-react-app this env is baked at build time; when using `npm start` in container, set the env in `docker-compose.yml` and restart.
  - On Docker Desktop for Windows, prefer `http://localhost:5000` (backend published to host) rather than `http://mongo` (service names are internal to the network).
- Backend → Mongo issues:
  - If backend cannot connect to Mongo in compose, set `MONGO_URI=mongodb://mongo:27017/PinSwap` in `node-mongo-backend/.env` and ensure `mongo` service name matches compose service.
- React runtime errors (e.g., undefined functions): check browser console stack trace to locate component file and fix missing function or incorrect import.

Next steps / Notes
- For a full API reference (HTTP method + path + controller), tell me and I will generate `docs/API.md` listing each route and brief description.
- If you want this README merged into the root `README.md`, say so and I will patch the existing file.

File created: [docs/README.md](docs/README.md)
