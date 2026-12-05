# Cà Phê 007

Web app trên điện thoại (iPhone 12, Safari) cho quán cà phê của gia đình: **nhập hàng bằng ảnh hoá đơn** (AI đọc, người dùng soát lại), **nhập hàng không hoá đơn**, **tồn kho** có cảnh báo đỏ/cam, **sổ tiền** theo ngày, **sổ nợ** (bán thiếu), và **tổng quan** theo ngày/tuần/tháng. Giao diện tiếng Việt, không cần đăng nhập.

- Đặc tả: [`docs/spec.md`](docs/spec.md) · Kế hoạch: [`docs/plan.md`](docs/plan.md) · Thiết kế: [`docs/design-system.md`](docs/design-system.md) · Nghiệm thu: [`docs/verification.md`](docs/verification.md)
- Production: https://cafe-007-46b30.web.app (sau khi deploy)

## Công nghệ

React 19 + Vite + TypeScript strict + Tailwind v4 · Firebase (Spark, miễn phí): Firestore, Anonymous Auth chạy ngầm, App Check (reCAPTCHA Enterprise), AI Logic (Gemini) · Recharts · Vitest + Testing Library · Playwright + Firebase Emulator Suite · GitHub Actions.

Toàn bộ phép tính (quy đổi đơn vị, đã bán, cảnh báo, Thu/Chi/Lời, dashboard) là hàm thuần trong `src/lib/`. Ghi dữ liệu nằm trong `src/data/ops.ts` (transaction, idempotent). Ảnh hoá đơn không bao giờ được lưu.

## Chạy ở máy

Cần Node 24 và Java 21 (cho emulator).

```bash
npm ci
npm test              # unit + component
npm run test:rules    # Firestore Rules + data layer trên emulator
VITE_USE_EMULATOR=1 npm run dev   # app nối vào emulator (chạy kèm: npx firebase emulators:start --only auth,firestore --project demo-cafe007)
npm run dev           # app nối vào project thật (cần App Check debug token cho localhost)
```

## Deploy

Cấu hình web Firebase trong `.env.production` là công khai theo thiết kế (không phải secret).

**Cách 1 — một lần từ máy của bạn**
```bash
npx firebase login
npm run deploy        # build + hosting + firestore rules/indexes lên cafe-007-46b30
```

**Cách 2 — tự deploy mỗi lần merge vào main**
Firebase console → ⚙️ Project settings → Service accounts → *Generate new private key*. Mở GitHub repo → Settings → Secrets and variables → Actions → *New repository secret*, tên `FIREBASE_SERVICE_ACCOUNT`, dán nội dung file JSON. Xoá file JSON khỏi máy sau đó. Workflow `Deploy` sẽ chạy sau mỗi lần CI xanh trên `main`.

Sau khi đọc hoá đơn thật chạy được: Firebase console → App Check → **Enforce** cho Cloud Firestore và Firebase AI Logic, rồi chạy `node scripts/check-prod.mjs --expect-enforced` (hoặc *Deploy → Run workflow*).
