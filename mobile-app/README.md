# PinSwap Mobile App

Ứng dụng React Native cho hệ thống PinSwap - Thu gom pin thân thiện môi trường.

## Tính năng

- ✅ Đăng ký / Đăng nhập người dùng
- ✅ Thu gom pin (thủ công, quét QR)
- ✅ Đổi voucher bằng điểm
- ✅ Xem lịch sử thu gom
- ✅ Bảng xếp hạng
- ✅ Tin tức và sự kiện
- ✅ Bản đồ địa điểm thu gom
- ✅ Quản lý profile
- ✅ Dashboard cho Admin và Doanh nghiệp

## Yêu cầu hệ thống

- Node.js >= 16.x
- npm hoặc yarn
- Expo CLI
- Android Studio (cho Android) hoặc Xcode (cho iOS)
- Backend Node.js đang chạy (xem thư mục `node-mongo-backend`)

## Cài đặt

### 1. Cài đặt dependencies

```bash
cd mobile-app
npm install
```

hoặc

```bash
yarn install
```

### 2. Cấu hình API URL

Mở file `src/config/api.js` và cập nhật `API_BASE_URL`:

```javascript
const API_BASE_URL = __DEV__ 
  ? 'http://localhost:5000'  // Development - thay đổi IP nếu test trên thiết bị thật
  : 'https://your-production-api.com';  // Production
```

**Lưu ý**: Nếu test trên thiết bị thật (không phải emulator), thay `localhost` bằng IP máy tính của bạn (ví dụ: `http://192.168.1.100:5000`).

### 3. Chạy ứng dụng

#### Development mode

```bash
npm start
```

hoặc

```bash
yarn start
```

Sau đó:
- Nhấn `a` để mở trên Android emulator
- Nhấn `i` để mở trên iOS simulator
- Quét QR code bằng Expo Go app trên điện thoại thật

#### Android

```bash
npm run android
```

#### iOS

```bash
npm run ios
```

## Cấu trúc dự án

```
mobile-app/
├── App.js                 # Entry point
├── src/
│   ├── config/
│   │   └── api.js         # API configuration
│   ├── contexts/
│   │   ├── AuthContext.js
│   │   ├── PinContext.js
│   │   └── VoucherContext.js
│   ├── navigation/
│   │   └── AppNavigator.js
│   └── screens/
│       ├── auth/          # Login, Register, etc.
│       ├── admin/         # Admin screens
│       ├── business/      # Business screens
│       └── ...            # Other screens
├── package.json
└── README.md
```

## Kết nối với Backend

Ứng dụng mobile sử dụng cùng backend API như web app. Đảm bảo:

1. Backend đang chạy (xem `node-mongo-backend/README.md`)
2. CORS đã được cấu hình để cho phép requests từ mobile app
3. API URL trong `src/config/api.js` trỏ đúng đến backend

## Các màn hình chính

### Người dùng
- **Home**: Trang chủ với thông tin điểm và thao tác nhanh
- **Collection**: Thu gom pin (thủ công/quét QR)
- **Vouchers**: Xem và đổi voucher
- **Profile**: Quản lý thông tin cá nhân

### Admin
- **Admin Dashboard**: Quản lý người dùng, voucher, doanh nghiệp

### Doanh nghiệp
- **Business Dashboard**: Quản lý voucher, duyệt thu gom

## API Endpoints sử dụng

Ứng dụng sử dụng các endpoints sau từ backend:

- `POST /api/auth/login` - Đăng nhập
- `POST /api/auth/register` - Đăng ký
- `GET /api/users/me` - Thông tin người dùng
- `POST /api/collections` - Tạo thu gom
- `GET /api/collections` - Lịch sử thu gom
- `GET /api/vouchers` - Danh sách voucher
- `POST /api/vouchers/exchange` - Đổi voucher
- `GET /api/leaderboard` - Bảng xếp hạng
- `GET /api/news` - Tin tức
- `GET /api/events` - Sự kiện
- `GET /api/locations` - Địa điểm

## Quyền truy cập

Ứng dụng yêu cầu các quyền sau:

- **Camera**: Để chụp ảnh pin
- **Location**: Để lấy vị trí khi thu gom
- **Storage**: Để lưu ảnh

## Troubleshooting

### Lỗi kết nối API

1. Kiểm tra backend đang chạy
2. Kiểm tra API URL trong `src/config/api.js`
3. Nếu test trên thiết bị thật, đảm bảo điện thoại và máy tính cùng mạng WiFi
4. Kiểm tra firewall không chặn port 5000

### Lỗi build

```bash
# Xóa cache và cài đặt lại
rm -rf node_modules
npm install
expo start -c
```

### Lỗi permissions

Đảm bảo đã cấu hình permissions trong `app.json`:

```json
"permissions": [
  "CAMERA",
  "READ_EXTERNAL_STORAGE",
  "WRITE_EXTERNAL_STORAGE",
  "ACCESS_FINE_LOCATION",
  "ACCESS_COARSE_LOCATION"
]
```

## Phát triển tiếp

### Thêm màn hình mới

1. Tạo file trong `src/screens/`
2. Thêm route trong `src/navigation/AppNavigator.js`
3. Thêm navigation trong các màn hình liên quan

### Thêm API endpoint

1. Thêm function trong `src/config/api.js` hoặc tạo service file riêng
2. Sử dụng `axiosInstance` để gọi API
3. Xử lý response và error

## Build cho Production

### Android APK

```bash
expo build:android
```

### iOS IPA

```bash
expo build:ios
```

## Tài liệu tham khảo

- [Expo Documentation](https://docs.expo.dev/)
- [React Navigation](https://reactnavigation.org/)
- [React Native](https://reactnative.dev/)

## License

MIT
