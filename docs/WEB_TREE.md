PinSwap — Web (frontend) detailed site tree

Root: src/

- src/
  - index.js
  - App.js
  - App.css
  - index.css
  - components/
    - Header.js
    - Footer.js
    - PinScanner.js
    - LocationQRScanner.js
    - ChatWidget.js
    - DuplicateWarning.js
    - GoogleLoginButton.js
    - FacebookLoginButton.js
    - SubscribeForm.js
    - LockedAccountModal.js
    - (other small shared UI components)
  - contexts/
    - AuthContext.js        # auth/token, fetchMe(), login/logout helpers
    - PinContext.js         # pin scan / submission shared state
    - VoucherContext.js     # voucher list / redeem state
  - pages/
    - Home.js               # landing / feed / quick actions
    - Login.js              # login form
    - Register.js           # registration
    - ForgotPassword.js
    - ResetPassword.js
    - Dashboard.js          # user dashboard (points, quick links)
    - Profile.js            # user profile, edit
    - PinCollection.js      # scanner UI, previews, submit collection
    - CollectionHistory.js  # list of past collections
    - VoucherExchange.js    # redeem vouchers
    - Events.js             # events list
    - EventRegistrations.js # user's registrations
    - News.js               # news list
    - NewsDetail.js         # single news item
    - Map.js                # map of locations
    - Leaderboard.js        # ranking by points
    - ImageStats.js         # image/pin stats
    - Feedback.js           # submit feedback (user)
    - Collection subpages/components (embedded in pages)
    - business/
      - BusinessDashboard.js  # business view: pending approvals, stats
    - admin/
      - AdminDashboard.js     # admin landing
      - EventsAdmin.js
      - LocationsAdmin.js
      - NewsAdmin.js
      - VoucherManagement.js
      - tabs/
        - DashboardOverview.js
        - UsersTab.js
        - BusinessesTab.js
        - CollectionsTab.js
        - ManualApprovalTab.js   # manual review UI, shows photos, pin types
        - VouchersTab.js
        - FormsTab.js
        - FeedbackTab.js        # admin feedback management
  - utils/
    - axiosConfig.js         # axios base URL + interceptors
    - helpers.js / other util files
  - styles/
    - (global or per-page CSS files)
  - public/
    - index.html
    - manifest.json
    - images/

Key page-to-component mappings (high-level)
- `PinCollection.js`
  - uses `PinScanner` component (camera capture, previews)
  - shows preview gallery before submit
  - calls `/api/scan` and `/api/collections` endpoints

- `ManualApprovalTab.js` (admin)
  - lists collections awaiting review
  - shows all photos for a collection (photos + photoUrl)
  - displays all detected pin types (collection.items)
  - actions: approve (business/admin), reject, add note

- `BusinessDashboard.js` (business)
  - shows pending collections for that business
  - approve/return items; on approve triggers backend to mark completed if business-only approval policy

- Auth-related pages
  - `Login.js`, `Register.js` use `AuthContext` to store token and call `fetchMe()`

Contexts and flow
- `AuthContext` exposes: `token`, `user`, `fetchMe()`, `login()`, `logout()`
- Pages call `fetchMe()` after actions that affect points/profile (e.g., approval)

Routing
- App-level routing maps URLs to pages (web routes mirror APIs: `/collections`, `/admin`, `/business`, `/news`, `/map`, `/profile`)

Build & env
- Frontend reads `process.env.REACT_APP_API_URL` at runtime/build to know backend base URL; set in `docker-compose.yml` or during `npm run build`.

Notes / next steps you can ask for
- I can export this tree to a visual SVG/PNG (graphviz or draw.io) if you want a graphical diagram.
- I can expand to include every component file and full method/prop lists.
- I can also generate `docs/WEB_TREE.md` as a mermaid diagram for easy viewing in Markdown renderers.

File: [docs/WEB_TREE.md](docs/WEB_TREE.md)
