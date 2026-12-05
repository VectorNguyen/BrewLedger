<div align="center">

<img src="public/icon.svg" width="96" height="96" alt="Biểu tượng Sổ Quán 007" />

# Sổ Quán 007

**Sổ ghi chép trên điện thoại cho quán Cà Phê 007: nhập hàng bằng ảnh hoá đơn, kho, sổ tiền, sổ nợ và tổng quan doanh thu.**

*A mobile-first web app that runs a small Vietnamese family café: AI receipt scanning, inventory with low-stock alerts, daily cash book, credit ledger and revenue dashboard.*

[![CI](https://github.com/VectorNguyen/so-quan-007/actions/workflows/ci.yml/badge.svg)](https://github.com/VectorNguyen/so-quan-007/actions/workflows/ci.yml)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Firebase Spark](https://img.shields.io/badge/Firebase-Spark%20(free)-FFCA28?logo=firebase&logoColor=black)
![Tests](https://img.shields.io/badge/tests-176%20unit%20·%2059%20emulator%20·%2034%20e2e-15803D)

[Ứng dụng](https://cafe-007-46b30.web.app) · [Đặc tả](docs/spec.md) · [Kế hoạch](docs/plan.md) · [Thiết kế](docs/design-system.md) · [Nghiệm thu](docs/verification.md)

</div>

---

## Giới thiệu

Quán Cà Phê 007 bán cà phê, nước ép (cam, chanh dây, dừa) và bánh bao. Trước đây mọi thứ ghi tay: nhập hàng bao nhiêu, cuối ngày thu được bao nhiêu, ai còn nợ tiền, món nào sắp hết. **Sổ Quán 007** đưa cuốn sổ đó lên chiếc iPhone 12 của chủ quán, với ba nguyên tắc:

- **Nhanh hơn ghi tay.** Chụp hoá đơn là AI đọc ra từng dòng hàng; người dùng chỉ soát lại rồi bấm xác nhận.
- **Không cần học.** Mở link là dùng: không đăng nhập, không mật khẩu, chữ to, nút to, toàn bộ tiếng Việt.
- **Miễn phí khi vận hành.** Chạy trọn trên gói Firebase Spark, không máy chủ riêng, không thẻ thanh toán.

## Ảnh màn hình

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/tong-quan.png" width="200" alt="Tổng quan hôm nay" /><br /><sub><b>Tổng quan</b>: Thu, Chi, Lời, chi theo loại</sub></td>
    <td align="center"><img src="docs/screenshots/tong-quan-thang.png" width="200" alt="Tổng quan theo tháng" /><br /><sub><b>Theo tháng</b>: tiền mặt / chuyển khoản, cộng dồn</sub></td>
    <td align="center"><img src="docs/screenshots/tien.png" width="200" alt="Sổ tiền" /><br /><sub><b>Tiền</b>: tự lưu, tóm tắt luôn hiện</sub></td>
    <td align="center"><img src="docs/screenshots/kho.png" width="200" alt="Kho" /><br /><sub><b>Kho</b>: món sắp hết lên đầu</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/soat-hoa-don.png" width="200" alt="Soát hoá đơn" /><br /><sub><b>Soát hoá đơn</b>: AI đọc, người dùng duyệt</sub></td>
    <td align="center"><img src="docs/screenshots/nhap-tay.png" width="200" alt="Nhập không hoá đơn" /><br /><sub><b>Nhập không hoá đơn</b>: số lượng + tổng</sub></td>
    <td align="center"><img src="docs/screenshots/dem-kho.png" width="200" alt="Đếm kho" /><br /><sub><b>Đếm kho</b>: ước tính số đã bán</sub></td>
    <td align="center"><img src="docs/screenshots/sua-mon.png" width="200" alt="Sửa món" /><br /><sub><b>Sửa món</b>: ngưỡng đỏ / cam</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/so-no.png" width="200" alt="Sổ nợ" /><br /><sub><b>Sổ nợ</b>: ai nợ bao nhiêu</sub></td>
    <td align="center"><img src="docs/screenshots/so-no-chi-tiet.png" width="200" alt="Chi tiết một người nợ" /><br /><sub><b>Một người nợ</b>: lịch sử, trả một phần</sub></td>
    <td align="center"><img src="docs/screenshots/cai-dat.png" width="200" alt="Cài đặt" /><br /><sub><b>Cài đặt</b>: ngưỡng, nhóm, loại chi</sub></td>
  </tr>
</table>

## Tính năng

| Tab | Làm được gì |
|---|---|
| 📊 **Tổng quan** | Thu / Chi / Lời theo **Hôm nay · Tuần · Tháng**, so với kỳ trước. Cột chồng tiền mặt và chuyển khoản theo ngày, đường thu cộng dồn tháng này so với tháng trước, 6 tháng gần nhất, chi theo loại. **Ước tính bán ra** từ số đếm kho, cảnh báo khi lệch với tiền thu thực tế. Danh sách sắp hết hàng. |
| 💵 **Tiền** | Ghi tiền mặt, chuyển khoản, các khoản chi cho từng ngày; sửa được ngày cũ. Ô tiền mở bàn phím số, tự thêm dấu chấm, hiểu cả `50k` hay `1.650.000 đ`. **Tự lưu** sau khi ngừng gõ. Sổ theo ngày của cả tháng. |
| 📦 **Kho** | Tồn kho theo nhóm, tìm kiếm không dấu. Cảnh báo **đỏ (sắp hết) / cam (nên nhập)** theo ngưỡng riêng từng món, theo hệ số chung, hoặc theo "chỉ còn đủ bán N ngày". **Đếm kho** cuối ngày bằng nút −/+ lớn; app tự tính số đã bán. Quy cách nhập: *1 bịch = 4 cái*. |
| 📷 **Nhập hàng** | **Chụp hoá đơn** → Gemini đọc từng dòng → màn **soát lại** (sửa mọi ô, dòng AI chưa chắc tô vàng, món mới được đánh dấu, cảnh báo lệch tổng) → xác nhận một lần là cộng kho và ghi khoản chi. Nút **＋** để **nhập không hoá đơn**: chỉ món, số lượng và tổng tiền. |
| 📒 **Sổ nợ** | Ghi **bán thiếu** cho khách quen, theo dõi một người nợ qua nhiều ngày, **trả một phần** bằng tiền mặt hoặc chuyển khoản. Bán thiếu được tính vào doanh thu ngày bán; tiền trả nợ được tự trừ khỏi Thu ngày nhận nên không bị tính hai lần. |
| ⚙️ **Cài đặt** | Hệ số mức cam, cảnh báo số ngày còn bán được, mức lệch doanh thu, **nhân ngưỡng cả nhóm** (ví dụ mùa nắng: Trái cây ×2), quản lý nhóm món và loại chi. |

## Điểm kỹ thuật đáng chú ý

- **Đọc hoá đơn bằng AI mà không lưu ảnh.** Ảnh được thu nhỏ ngay trên máy (canvas, ≤ 1600 px), gửi thẳng tới Gemini qua Firebase AI Logic với **response schema** JSON, rồi bỏ đi. Prompt kèm danh sách món hiện có để AI ghép đúng món. Kết quả qua một bước hậu xử lý thuần (khớp mờ tên không dấu, `BB` → *bánh bao*, quy đổi đơn vị, cờ "chưa chắc"). Có test tĩnh quét toàn bộ mã nguồn để chắc không có API upload hay lưu ảnh nào.
- **Ghi dữ liệu an toàn khi mạng chập chờn.** Mỗi lần nhập hàng là **một transaction Firestore**, khoá idempotency do client sinh ra: bấm Xác nhận hai lần (kể cả cùng lúc) thì kho chỉ cộng một lần. Lịch sử kho là sổ cái **chỉ thêm, không sửa**.
- **Không đăng nhập nhưng vẫn có lớp bảo vệ.** Anonymous Auth chạy ngầm, **App Check (reCAPTCHA Enterprise)** chặn request không đến từ app, **Firestore Rules** kiểm kiểu và miền giá trị từng trường (tiền là số nguyên không âm, ngày đúng định dạng, không xoá dữ liệu). Rules có 32 test trên emulator.
- **Đúng giờ Việt Nam.** Mọi khoá ngày tính theo `Asia/Ho_Chi_Minh`: ghi lúc 00:30 vẫn vào đúng ngày mới. Tuần bắt đầu từ thứ Hai.
- **Logic thuần, dễ kiểm chứng.** Mọi phép tính (tiền, quy đổi, đã bán, cảnh báo, dashboard) là hàm thuần trong `src/lib/`, không phụ thuộc Firebase.
- **Thiết kế cho người lớn tuổi.** Chữ ≥ 16 px, nút ≥ 44 px, trạng thái luôn có biểu tượng kèm chữ (không chỉ dựa vào màu). Bảng màu biểu đồ đã chạy qua bộ kiểm tra cho người mù màu.

## Kiến trúc

```mermaid
flowchart LR
  subgraph Phone["iPhone · Safari"]
    UI["React 19 UI<br/>5 tab + Cài đặt"]
    LIB["src/lib<br/>logic thuần"]
    DATA["src/data<br/>ops (transaction) · hooks"]
    UI --> LIB
    UI --> DATA
  end
  subgraph Firebase["Firebase (Spark)"]
    HOST["Hosting"]
    AUTH["Anonymous Auth"]
    AC["App Check<br/>reCAPTCHA Enterprise"]
    FS[("Firestore<br/>+ Rules")]
    AI["AI Logic<br/>Gemini"]
  end
  HOST -. tải app .-> UI
  DATA --> AUTH
  DATA -- token --> AC
  DATA <--> FS
  DATA -- ảnh thu nhỏ, không lưu --> AI
```

### Dữ liệu (Firestore)

| Collection | Nội dung |
|---|---|
| `items` | Món: tên, nhóm, đơn vị đếm, quy cách nhập, tồn, ngưỡng đỏ/cam, giá bán, giá nhập gần nhất, đếm hằng ngày/tuần, ẩn |
| `moves` | Biến động kho (nhập / đếm / điều chỉnh), chỉ thêm |
| `purchases` | Lần nhập hàng (id = khoá idempotency), từ ảnh hoặc nhập tay |
| `days/{YYYY-MM-DD}` | Tiền mặt, chuyển khoản, khoản chi, ghi chú, bán thiếu / trả nợ trong ngày |
| `debtors`, `debts` | Người nợ (số đang nợ) và từng dòng bán thiếu / trả nợ |
| `settings/main` | Hệ số, ngưỡng cảnh báo, nhóm món, loại chi |

## Công nghệ

| Lớp | Lựa chọn |
|---|---|
| Giao diện | React 19, React Router 7, Tailwind CSS v4 (design tokens), lucide-react, Be Vietnam Pro |
| Biểu đồ | Recharts |
| Backend | Firebase: Firestore (cache cục bộ), Anonymous Auth, App Check, AI Logic (Gemini), Hosting |
| Ngôn ngữ / build | TypeScript strict, Vite |
| Kiểm thử | Vitest + Testing Library, `@firebase/rules-unit-testing`, Playwright (Chromium + WebKit) trên Firebase Emulator Suite |
| CI/CD | GitHub Actions: lint, typecheck, test, build, Rules, e2e; deploy tự động khi có secret |

## Cấu trúc thư mục

```text
src/
  lib/        logic thuần: money, dates (giờ VN), units, stock, match, receipt, dashboard
  data/       Firebase: config, firebase (App Check, Auth, Firestore, AI), ops (transaction), repo (hooks), receiptAi
  screens/    Tổng quan, Tiền, Kho, Đếm kho, Nhập hàng, Soát hoá đơn, Nhập tay, Sổ nợ, Cài đặt
  ui/         TopBar, TabBar, Sheet, Stepper, MoneyInput, StatusChip, Toast, trạng thái trống/tải/lỗi
tests/        unit + component (Vitest), rules/ và data/ (Firestore emulator)
e2e/          Playwright 390 × 844 trên emulator, có dữ liệu mẫu
docs/         spec, plan, design system, prompt Stitch, nghiệm thu, ảnh màn hình
firestore.rules · firebase.json · .github/workflows/
```

## Chất lượng và kiểm thử

| Bộ test | Số lượng | Chạy ở đâu |
|---|---|---|
| Unit + component | 176 | `npm test` (jsdom) |
| Firestore Rules | 32 | `npm run test:rules` (emulator) |
| Lớp dữ liệu (transaction, idempotency, sổ nợ) | 27 | `npm run test:rules` (emulator) |
| E2E 390 × 844 | 17 luồng × 2 trình duyệt | `npm run test:e2e` trên emulator, Chromium + WebKit |

Mỗi PR phải xanh cả ba job CI (`check`, `rules`, `e2e`). Bảng đối chiếu 26 tiêu chí nghiệm thu nằm ở [`docs/verification.md`](docs/verification.md).

## Bắt đầu

Yêu cầu: **Node 24**, **Java 21** (cho Firebase Emulator).

```bash
git clone https://github.com/VectorNguyen/so-quan-007.git
cd so-quan-007
npm ci

# Chạy với dữ liệu giả lập (không đụng dự án thật)
npx firebase emulators:start --only auth,firestore --project demo-cafe007
VITE_USE_EMULATOR=1 npm run dev        # terminal khác

# Kiểm tra
npm run lint && npm run typecheck && npm test
npm run test:rules
npm run build && npx firebase emulators:exec --only auth,firestore --project demo-cafe007 "npm run test:e2e"
```

Cấu hình web Firebase trong `.env.production` là công khai theo thiết kế (luôn nằm trong bundle). Dữ liệu được bảo vệ bằng App Check và Firestore Rules.

## Triển khai

**Từ máy cá nhân**

```bash
npx firebase login
npm run deploy     # build + Hosting + Firestore rules/indexes (gói Spark)
```

**Tự động sau mỗi lần merge vào `main`:** thêm secret `FIREBASE_SERVICE_ACCOUNT` (khoá JSON của service account `firebase-adminsdk`) vào GitHub Actions. Workflow `Deploy` chạy sau khi CI xanh, rồi kiểm tra trang production bằng `scripts/check-prod.mjs`.

Sau khi đọc hoá đơn thật chạy ổn trên production, bật **Enforce** App Check cho Cloud Firestore và Firebase AI Logic, rồi chạy `node scripts/check-prod.mjs --expect-enforced`.

## Bảo mật và quyền riêng tư

- Không có tài khoản hay mật khẩu. Đây là lựa chọn có chủ đích cho một người dùng duy nhất; rủi ro *"ai có link đều xem/sửa được"* đã được chủ dự án chấp nhận và giảm bằng App Check, Firestore Rules, `noindex` và `robots.txt`.
- Ảnh hoá đơn không bao giờ được lưu (không Storage, không localStorage, không Firestore).
- Không có secret nào trong repo. Khoá service account chỉ nằm trong GitHub Secrets.

## Quy trình phát triển

Dự án theo quy trình 7 bước có kỷ luật: **đặc tả** ([spec v1.5](docs/spec.md), 26 tiêu chí nghiệm thu) → **thiết kế** ([design system](docs/design-system.md), màn hình dựng bằng Google Stitch) → **kế hoạch** ([13 task](docs/plan.md)) → mỗi task một nhánh và một PR, test viết trước, CI xanh mới merge → **nghiệm thu** trên thiết bị thật.

## Lộ trình

- [ ] Deploy production và nghiệm thu trên iPhone 12 (đọc hoá đơn thật trong ≤ 20 giây, xoá lịch sử Safari vẫn còn dữ liệu)
- [ ] Bật enforcement App Check
- [ ] Xuất báo cáo tháng (PDF / Excel)

## Tác giả

**Vector Nguyen** ([@VectorNguyen](https://github.com/VectorNguyen)) · làm cho mẹ và quán Cà Phê 007.
