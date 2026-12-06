# Sổ Quán 007: Kế hoạch triển khai (Phase 3)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Mỗi task tương ứng một GitHub Issue và được làm trong một phiên chat mới (quy trình SDLC).

**Goal:** Xây web app mobile (iPhone 12) cho quán Cà Phê 007, gồm 4 chức năng: nhập hàng bằng ảnh hoá đơn hoặc nhập tay, tồn kho kèm cảnh báo, sổ tiền theo ngày, và dashboard. Dữ liệu lưu trên Firebase, gói miễn phí.

**Architecture:** SPA React/Vite chạy hoàn toàn ở trình duyệt, deploy lên Firebase Hosting. Dữ liệu lưu trong Firestore (một quán, không tách theo user). Firebase Anonymous Auth chạy ngầm, không có UI. App Check (reCAPTCHA Enterprise) chặn request không đến từ app. Đọc hoá đơn bằng Firebase AI Logic: gọi Gemini từ trình duyệt với structured output (JSON schema). Toàn bộ phép tính (quy đổi đơn vị, đã bán, cảnh báo, tổng hợp dashboard) nằm trong các hàm thuần ở `src/lib/`, có unit test. Component chỉ hiển thị và gọi repo.

**Tech Stack:** Vite 7, React 19, TypeScript strict, Tailwind CSS v4 (`@theme` tokens từ `docs/design-system.md`), React Router 7 (library mode), Firebase JS SDK v12 (`firebase/app`, `firebase/auth`, `firebase/firestore`, `firebase/app-check`, `firebase/ai`), Recharts, lucide-react, Vitest, `@firebase/rules-unit-testing` + Firebase Emulator Suite, Playwright (Phase 6), GitHub Actions.

**Spec:** `docs/spec.md` (v1.4). Design: `docs/design-system.md`, Stitch project 17992297258238530645 (dùng các màn v2).

## Global Constraints

- Chi phí 0đ: Firebase **Spark plan**, không gắn billing. Gemini Developer API **free tier**.
- **Không dùng Supabase. Không dùng `localStorage` hay mock data để thay cho Firestore.** `localStorage` chỉ được dùng cho UI state, ví dụ tab đang chọn của dashboard.
- **Không có màn đăng nhập, PIN hay mật khẩu** (spec mục 10, phương án C).
- **Không lưu ảnh hoá đơn** ở bất kỳ đâu. Ảnh chỉ nằm trong bộ nhớ, gửi cho Gemini xong thì bỏ.
- Tiền là **số nguyên VND**, hiển thị `1.650.000 đ` (`Intl.NumberFormat('vi-VN')` + ` đ`).
- Ngày tính theo **Asia/Ho_Chi_Minh**. Khoá ngày có dạng `YYYY-MM-DD` theo giờ Việt Nam, **không** dùng `toISOString().slice(0,10)` vì đó là giờ UTC.
- Viewport chuẩn 390 × 844. Cột nội dung rộng tối đa 480 px. Chữ nội dung ≥ 16 px, vùng chạm ≥ 44 px.
- Giao diện tiếng Việt có dấu. Font Be Vietnam Pro. Icon Lucide, không dùng emoji trong UI.
- Mỗi màn có đủ 5 trạng thái: default, loading (skeleton), empty, error, focus/pressed.
- Repo **public**: không commit secret. Firebase web config công khai theo thiết kế; App Check site key cũng công khai. Không có service account trong repo.

## Review Focus

1. **Ranh giới ngày theo giờ Việt Nam.** Ghi tiền lúc 23:30 hoặc 00:15 phải rơi đúng ngày VN, không lệch sang ngày UTC. → test trong Task 3 (`dayKey`).
2. **Bấm Xác nhận hai lần** (mạng chậm trên iPhone): không được cộng kho hai lần hay tạo hai khoản chi. → nút bị khoá khi đang gửi, cộng thêm idempotency key cho mỗi lần nhập (Task 4 và Task 9).
3. **AI trả số lượng dạng chuỗi hoặc có dấu phẩy** ("1,5 kg", "10", "2 bịch"), hoặc trả tên món khác dấu ("banh bao trung muoi"). → chuẩn hoá trong Task 3 (`parseQty`, `normalizeName`), ghép mờ trong Task 9.
4. **Nhập số tiền trên bàn phím iOS:** người dùng gõ "1650000" hoặc dán "1.650.000 đ". Cả hai phải ra `1650000`, và không được nhận số âm hay số lẻ. → `parseMoney` (Task 3).
5. **Đếm kho ra số nhỏ hơn số đang có, hoặc nhập 0:** số đã bán không được âm khi có nhập hàng xen giữa, và tồn kho không bao giờ âm. → `estimateSold` và `applyCount` (Task 3, Task 4).

---

## Cấu trúc file

```
index.html                      # lang="vi", meta viewport, noindex
public/robots.txt               # Disallow: /
firebase.json · .firebaserc · firestore.rules · firestore.indexes.json
.env.example                    # VITE_FIREBASE_* , VITE_RECAPTCHA_SITE_KEY, VITE_GEMINI_MODEL
.github/workflows/ci.yml        # lint · typecheck · vitest · rules tests (emulator) · build
src/
  main.tsx · App.tsx            # router + layout
  styles.css                    # Tailwind v4 @theme tokens (design-system.md)
  lib/                          # pure logic, no Firebase imports
    money.ts  dates.ts  units.ts  stock.ts  dashboard.ts  match.ts  types.ts
  data/                         # Firebase-only code
    firebase.ts                 # init app, anon auth, app check, firestore, ai
    repo.ts                     # read/subscribe + transactions
    receiptAi.ts                # image → Gemini → ReceiptDraft
  ui/                           # shared components
    TabBar.tsx TopBar.tsx MoneyInput.tsx Stepper.tsx StatusChip.tsx Sheet.tsx
    Skeleton.tsx EmptyState.tsx ErrorBox.tsx
  screens/
    Overview.tsx  Money.tsx  Stock.tsx  StockCount.tsx  ItemSheet.tsx
    Purchase.tsx  ReceiptReview.tsx  ManualPurchase.tsx  Settings.tsx
tests/
  lib/*.test.ts                 # Vitest, pure
  rules/firestore.rules.test.ts # emulator
  data/repo.test.ts             # emulator integration
```

## Dữ liệu Firestore

Một quán, nên không có `uid` trong đường dẫn.

| Collection / doc | Trường |
|---|---|
| `items/{id}` | `name` string ≤ 60 · `group` string · `unit` string · `pack?: {unit: string, size: number}` · `stock: number ≥ 0` · `red: number ≥ 0` · `orange?: number ≥ 0` · `price?: int ≥ 0` · `lastCost?: int ≥ 0` · `countMode: 'daily'\|'weekly'` · `hidden: bool` · `updatedAt` |
| `moves/{id}` | `itemId` · `type: 'in'\|'count'\|'adjust'` · `delta: number` · `after: number ≥ 0` · `day: 'YYYY-MM-DD'` · `at: Timestamp` · `purchaseId?` · `note?` |
| `purchases/{id}` (id = idempotency key do client tạo) | `day` · `source: 'photo'\|'manual'` · `supplier?` · `lines: {itemId, read?, qty, unit, qtyBase, unitPrice?}[]` · `total: int ≥ 0` · `createdAt` |
| `days/{YYYY-MM-DD}` | `cash: int ≥ 0` · `transfer: int ≥ 0` · `note?` · `expenses: {id, amount: int ≥ 0, type, note?, purchaseId?}[]` · `updatedAt` |
| `settings/main` | `orangeFactor: 1.5` · `daysLeftOn: true` · `daysLeft: 2` · `avgWindow: 14` · `deviationOn: true` · `deviationPct: 15` · `groups: string[]` · `expenseTypes: string[]` |

Index: `moves` theo (`itemId`, `at`) và (`day`). `purchases` theo `createdAt desc`.

## Cấu hình chủ dự án cần chuẩn bị (blocker của Task 2)

1. Tạo Firebase project **Spark**. Đặt tên có hậu tố ngẫu nhiên, ví dụ `cafe007-x7k2`, để link khó đoán.
2. **Firestore** ở region `asia-southeast1`, production mode.
3. **Authentication**: bật nhà cung cấp **Anonymous**.
4. **AI Logic**: bật **Gemini Developer API**. Project phải giữ ở Spark, không gắn billing.
5. **App Check**: đăng ký web app với **reCAPTCHA Enterprise**, lấy site key. Bật enforcement cho Firestore và AI Logic **sau khi** Task 9 chạy được.
6. Thêm web app và gửi cho Claude **web config** (apiKey, projectId…). Đây là dữ liệu công khai, dán vào chat được.
7. Quyết định còn mở: model Gemini. Đề xuất `gemini-flash-latest`, đặt trong `VITE_GEMINI_MODEL` để đổi không cần sửa code.

---

### Task 1: Khung app, tokens, điều hướng 4 tab, CI
**AC:** AC-02, AC-03
**Files:** Create `package.json`, `vite.config.ts`, `tsconfig.json`, `eslint.config.js`, `index.html`, `public/robots.txt`, `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `src/ui/TabBar.tsx`, `src/ui/TopBar.tsx`, `src/screens/*.tsx` (placeholder), `.github/workflows/ci.yml`, `tests/app.test.tsx`
**Interfaces:**
- Produces: routes `/` (Tổng quan), `/tien`, `/kho`, `/kho/dem`, `/nhap`, `/nhap/soat`, `/nhap/tay`, `/cai-dat`; `<TopBar title showBack? />`; `<TabBar />` with `badge?: number` on Kho
- [ ] Viết test: render `/kho`, có đúng 4 link tab với nhãn tiếng Việt, tab Kho có `aria-current="page"`, và trên `/cai-dat` không hiện nội dung của tab khác.
- [ ] Dựng Vite + React + TS strict + Tailwind v4. Copy tokens từ `docs/design-system.md` vào `@theme`. Load font Be Vietnam Pro qua `@fontsource`. `index.html` có `<meta name="robots" content="noindex">`.
- [ ] Layout: cột `max-w-[480px] mx-auto`, thanh tab cố định có `pb-[env(safe-area-inset-bottom)]`.
- [ ] CI: `npm ci && npm run lint && npm run typecheck && npm test && npm run build`.
- [ ] **Bằng chứng:** log CI xanh, ảnh chụp Playwright ở 390 × 844 không có thanh cuộn ngang (`document.documentElement.scrollWidth <= 390`).

### Task 2: Firebase (Anonymous Auth ngầm, App Check, Rules) và kiểm thử Rules
**AC:** AC-01, AC-18, AC-19 · **Blocked by:** cấu hình của chủ dự án (mục trên)
**Files:** Create `src/data/firebase.ts`, `firebase.json`, `.firebaserc`, `firestore.rules`, `firestore.indexes.json`, `.env.example`, `tests/rules/firestore.rules.test.ts`
**Interfaces:**
- Produces: `db: Firestore`, `ai: AI`, `ready: Promise<void>` (resolve sau khi `signInAnonymously` xong). Ở chế độ dev, kết nối emulator khi `import.meta.env.VITE_USE_EMULATOR==='1'`.
- [ ] Viết rules tests (emulator):
  - `unauthenticated read items → denied`
  - `anon write days/2026-12-04 {cash:-1} → denied`
  - `anon write days {cash:1650000, transfer:800000, expenses:[]} → allowed`
  - `anon write items {stock:'abc'} → denied`
  - `write to unknown collection → denied`
  - `purchases total non-int → denied`
- [ ] Viết `firestore.rules`: `allow read: if request.auth != null`. Mỗi collection có hàm validate kiểu dữ liệu, số ≥ 0, tiền là số nguyên, chuỗi ≤ 200 ký tự. Mọi đường dẫn khác bị deny.
- [ ] `firebase.ts`: `initializeAppCheck(ReCaptchaEnterpriseProvider, isTokenAutoRefreshEnabled:true)` chạy **trước** `getFirestore` và `getAI`. Gọi `signInAnonymously` không có UI. Firestore dùng `persistentLocalCache` để đọc nhanh.
- [ ] **Bằng chứng:** log `npm run test:rules` xanh. Mở app trên emulator → vào thẳng Tổng quan, không có màn đăng nhập.

### Task 3: Logic thuần trong `src/lib` (có test trước)
**AC:** AC-06, AC-12, AC-14, AC-15, AC-21 (phần tính toán)
**Files:** Create `src/lib/{types,money,dates,units,stock,match}.ts`, `tests/lib/*.test.ts`
**Interfaces (Produces):**
- `formatMoney(n: number): string` → `"1.650.000 đ"`; `parseMoney(s: string): number | null` (bỏ dấu chấm, khoảng trắng, "đ"; trả null nếu âm hoặc không phải số nguyên)
- `parseQty(s: string|number): number | null` (nhận "1,5" → 1.5)
- `dayKey(d: Date): string` theo giờ VN; `periodRange(kind: 'day'|'week'|'month', anchor: string): {from: string, to: string, days: string[]}` (tuần bắt đầu từ thứ Hai)
- `toBase(qty: number, unit: string, item: Item): {qtyBase: number, label: string}` → `toBase(5,'bịch',{unit:'cái',pack:{unit:'bịch',size:4}})` = `{qtyBase:20,label:'5 bịch × 4 = +20 cái'}`
- `itemStatus(item: Item, s: Settings, avgPerDay: number|null): 'red'|'orange'|'ok'`
- `avgPerDay(moves: Move[], purchasesIn: Move[], window: number, today: string): number|null` (cần ít nhất 2 lần đếm, nếu không thì trả null)
- `estimateSold(prevCount: number, inBetween: number, nowCount: number): number` (không âm)
- `dayTotals(day: Day): {thu: number, chi: number, loi: number}`
- `normalizeName(s: string): string` (bỏ dấu, chữ thường, gộp khoảng trắng; "BB" → "banh bao"); `matchItem(read: string, items: Item[]): {item: Item|null, score: number}`
- [ ] Tests với số cụ thể:
  - `estimateSold(30,0,3)===27`; `estimateSold(30,20,10)===40`; `estimateSold(5,0,8)===0`
  - `itemStatus({stock:5,red:5})==='red'`; `{stock:7,red:5}` với factor 1.5 → `'orange'`; `{stock:7,red:5,orange:6}` → `'ok'`; khi có `avgPerDay:4`, `stock:8`, `daysLeft:2` → `'orange'`
  - `dayKey(new Date('2026-12-04T17:30:00Z'))==='2026-12-05'`
  - `parseMoney('1.650.000 đ')===1650000`; `parseMoney('-5')===null`
  - `matchItem('BB trứng muối',[Bánh bao trứng muối, Bánh bao trứng cút]).item.name==='Bánh bao trứng muối'`
  - `periodRange('week','2026-12-04').from==='2026-11-30'`
- [ ] Implement cho tới khi xanh. Không import Firebase trong `src/lib`.
- [ ] **Bằng chứng:** log `vitest run tests/lib` hiển thị số test pass.

### Task 4: Data layer (repo + transaction), test bằng emulator
**AC:** AC-08, AC-09, AC-13, AC-23 (phần dữ liệu), AC-19
**Files:** Create `src/data/repo.ts`, `tests/data/repo.test.ts`
**Interfaces:**
- Consumes: `db`, `ready` (Task 2); `toBase`, `dayKey` (Task 3)
- Produces:
  - `useItems(): {items: Item[], loading, error}`; `useSettings()`; `useDay(day)`; `useDays(from, to)`; `useMoves(from, to)`; `usePurchases(limit)` (dùng `onSnapshot`)
  - `saveItem(item: ItemInput, id?: string)`; `bulkScaleGroup(group: string, factor: number)`
  - `saveDay(day: string, patch: {cash?, transfer?, note?, expenses?})`
  - `applyPurchase(p: PurchaseInput & {id: string}): Promise<void>`. Chạy trong một `runTransaction`: nếu `purchases/{id}` đã tồn tại thì không làm gì (idempotent). Tạo món mới nếu có, cộng `stock`, ghi `moves`. Chỉ cập nhật `lastCost` khi `source==='photo'` và dòng có `unitPrice`. Thêm expense `Nhập hàng` vào `days/{day}`.
  - `applyCount(day: string, counts: {itemId: string, value: number}[])`: mỗi món ghi move `count` với `delta = value - stock`, và gán `stock = value`.
  - `saveSettings(patch)`
- [ ] Viết test (emulator):
  - `applyPurchase` hai lần cùng id → kho chỉ +20 một lần và chỉ có 1 expense
  - nhập tay → `lastCost` không đổi
  - `applyCount` → `stock === value` và delta đúng
  - `saveDay` âm → bị Rules từ chối
- [ ] **Bằng chứng:** log test emulator xanh.

### Task 5: Tab Kho và sheet sửa món
**AC:** AC-04, AC-15, AC-21 (sửa ngưỡng ngay trong Kho)
**Files:** Create `src/screens/Stock.tsx`, `src/screens/ItemSheet.tsx`, `src/ui/{StatusChip,Sheet,Stepper,EmptyState,Skeleton}.tsx`; Modify `src/ui/TabBar.tsx` (badge)
**Interfaces:** Consumes `useItems`, `useSettings`, `useMoves`, `itemStatus`, `avgPerDay`, `saveItem`
- [ ] Danh sách có chip lọc theo nhóm và ô tìm kiếm (dùng `normalizeName`). Sắp xếp: đỏ → cam → ok, sau đó theo tên. Mỗi dòng hiện "còn 3 cái", chip trạng thái và "Đỏ ≤ 5 · Cam ≤ 10".
- [ ] Sheet: các trường của spec mục 7.1, stepper −/+ cho mức đỏ và cam. Nút "Ẩn món" (không xoá). "+ Thêm món" và "+ Nhóm mới".
- [ ] Badge trên tab Kho = số món đỏ.
- [ ] Viết test component: 3 món (đỏ, ok, cam) hiển thị theo thứ tự đỏ, cam, ok; badge = 1; đổi mức đỏ trong sheet thì chip đổi ngay.
- [ ] **Bằng chứng:** test xanh, ảnh chụp 390 px các trạng thái default, empty ("Chưa có món nào → Thêm món đầu tiên") và loading.

### Task 6: Màn Đếm kho
**AC:** AC-13
**Files:** Create `src/screens/StockCount.tsx`
**Interfaces:** Consumes `useItems`, `applyCount`, `estimateSold`
- [ ] Mặc định liệt kê các món `countMode==='daily'`. Có công tắc "Đếm cả món theo tuần". Mỗi món có stepper 48 px và dòng nhỏ "hệ thống: 30 → bán ~27".
- [ ] Nút "Lưu số đếm" sticky ở đáy, bị khoá khi đang gửi. Lưu xong thì quay về Kho và hiện toast.
- [ ] Viết test component: đổi 30 → 3, bấm lưu → `applyCount` được gọi với `[{itemId, value:3}]`.
- [ ] **Bằng chứng:** test xanh, và ảnh emulator trước/sau khi lưu.

### Task 7: Tab Tiền
**AC:** AC-12
**Files:** Create `src/screens/Money.tsx`, `src/ui/MoneyInput.tsx`
**Interfaces:** Consumes `useDay`, `useDays`, `saveDay`, `dayTotals`, `formatMoney`, `parseMoney`, `periodRange`
- [ ] Chọn ngày bằng nút ‹ ›, mặc định là `dayKey(new Date())`. `MoneyInput` dùng `inputMode="numeric"` và định dạng hàng nghìn khi đang gõ. Tự lưu sau 600 ms ngừng gõ, có trạng thái "Đã lưu".
- [ ] Khoản chi: thêm, sửa, xoá; loại chi lấy từ `settings.expenseTypes`. Khoản "Nhập hàng" sinh từ hoá đơn chỉ đọc, kèm link tới lần nhập đó.
- [ ] Thanh tóm tắt Thu/Chi/Lời luôn hiện. Bên dưới là "Sổ theo ngày" của tháng đang xem.
- [ ] Viết test: nhập 1.650.000 + 800.000, chi 30.000 + 450.000 → Lời `1.970.000 đ`.
- [ ] **Bằng chứng:** test xanh, ảnh 390 px.

### Task 8: Màn Cài đặt
**AC:** AC-21
**Files:** Create `src/screens/Settings.tsx`
**Interfaces:** Consumes `useSettings`, `saveSettings`, `bulkScaleGroup`
- [ ] Các mục theo spec 8.5 (bản v2: không có phần bảo mật). Các nhóm "Nhóm món" và "Loại chi": thêm, đổi tên, ẩn.
- [ ] "Ngưỡng theo nhóm": chọn nhóm và hệ số (×0,5 … ×3). Áp dụng thì gọi `bulkScaleGroup`, làm tròn lên.
- [ ] Viết test: đổi `orangeFactor` từ 1.5 lên 2 thì món `{stock:9, red:5}` đổi từ ok sang cam (dùng `itemStatus`). `bulkScaleGroup('Trái cây',2)` thì mọi món trong nhóm có `red` gấp đôi.
- [ ] **Bằng chứng:** test xanh, ảnh màn.

### Task 9: Đọc hoá đơn bằng AI và màn soát lại
**AC:** AC-05, AC-06, AC-07, AC-08, AC-09, AC-10, AC-11
**Files:** Create `src/data/receiptAi.ts`, `src/screens/Purchase.tsx`, `src/screens/ReceiptReview.tsx`, `tests/lib/receipt.test.ts`
**Interfaces:**
- Consumes `ai` (Task 2), `matchItem`, `toBase`, `parseQty`, `applyPurchase`
- Produces:
  - `downscale(file: File, maxEdge=1600): Promise<{base64: string, mime: 'image/jpeg'}>` (dùng canvas, không lưu)
  - `readReceipt(img, items: Item[]): Promise<ReceiptDraft>`, trong đó `ReceiptDraft = {supplier?, date?, total?, lines: {read, qty, unit, unitPrice?, lineTotal?, suggest: {itemId?|newItem?: {name, group, unit, pack?}}, unsure: boolean}[]}`
- [ ] Gọi `getGenerativeModel(ai, {model: VITE_GEMINI_MODEL, generationConfig: {responseMimeType: 'application/json', responseSchema}})`. Prompt tiếng Việt gửi kèm danh sách món hiện có (tên, đơn vị, quy cách) để AI gợi ý ghép.
- [ ] Hậu xử lý trên client: `parseQty`; ghép bằng `matchItem` nếu AI không ghép được; đánh dấu `unsure` khi score < 0.6 hoặc thiếu số lượng.
- [ ] Màn soát lại: hiển thị dòng như spec 8.1 bước 4; dòng `unsure` có nền vàng; cảnh báo khi tổng các dòng khác `total`. Mọi ô đều sửa được. Bấm Xác nhận thì `applyPurchase({id: crypto.randomUUID(), source: 'photo', ...})` và khoá nút khi đang gửi. Bấm Huỷ thì quay lại, không ghi gì.
- [ ] Khi lỗi (timeout 25 s, JSON hỏng, App Check từ chối): hiện "Chưa đọc được hoá đơn" kèm nút "Thử lại" và "Nhập tay". Nút Nhập tay mở `/nhap/tay`.
- [ ] Viết test (mock `ai`): draft có dòng "5 bịch BB trứng muối" → hiện `5 bịch × 4 = +20 cái`; dòng lạ → chip "Món mới"; chưa bấm Xác nhận → `applyPurchase` không được gọi; trong code không có lệnh upload hay `setDoc` nào nhận ảnh (kiểm bằng grep trong CI, AC-10).
- [ ] **Bằng chứng:** test xanh; video hoặc ảnh chụp hoá đơn thật trên iPhone, đọc xong trong ≤ 20 s (AC-05); Firestore không có trường ảnh.

### Task 10: Nhập hàng không hoá đơn (nút ＋)
**AC:** AC-23
**Files:** Create `src/screens/ManualPurchase.tsx`; Modify `src/screens/Purchase.tsx` (FAB, nhãn "Nhập tay" / "Từ ảnh" trong lịch sử)
**Interfaces:** Consumes `useItems`, `toBase`, `parseMoney`, `applyPurchase`
- [ ] FAB tròn 56 px ở góc dưới phải, nằm trên thanh tab, có `aria-label="Nhập hàng không hoá đơn"`.
- [ ] Form theo spec 8.1b: mỗi dòng gồm món (tìm nhanh, hoặc "＋ Món mới"), stepper số lượng, chip đơn vị (đơn vị đếm hoặc đơn vị quy cách nhập). Một ô "Tổng tiền cả đơn". **Không có ô đơn giá.**
- [ ] Xác nhận thì gọi `applyPurchase({source: 'manual', total, lines (không unitPrice)})`.
- [ ] Viết test: Dừa 10 trái + Cam 20 trái, tổng 320.000 → payload đúng; không render input đơn giá.
- [ ] **Bằng chứng:** test xanh, ảnh màn, ảnh lịch sử có nhãn "Nhập tay".

### Task 11: Dashboard (tab Tổng quan)
**AC:** AC-14, AC-16, AC-17
**Files:** Create `src/lib/dashboard.ts`, `src/screens/Overview.tsx`, `tests/lib/dashboard.test.ts`
**Interfaces:**
- Consumes `useDays`, `useMoves`, `useItems`, `useSettings`, `periodRange`, `dayTotals`, `estimateSold`, `itemStatus`
- Produces:
  - `kpis(days, prevDays): {thu, chi, loi, deltaPct: number|null}`
  - `dailyStack(days, range): {day, cash, transfer}[]`
  - `cumulative(thisMonth, lastMonth): {dom, thisMonth, lastMonth}[]`
  - `monthly(days, n=6)`
  - `byExpenseType(days)`
  - `soldEstimate(moves, items, range): {perItem: {itemId, sold}[], revenueEst: number}`
  - `deviationPct(revenueEst, thu): number|null`
- [ ] Viết test: `kpis` với hôm qua thu 0 thì `deltaPct===null` (không ra Infinity hay NaN); `cumulative` của tháng 30 ngày so với tháng 31 ngày; `deviationPct(2_980_000, 2_450_000)` ≈ 21.6.
- [ ] UI dùng Recharts theo spec mục 9: cột chồng hai màu brown/teal, đường cộng dồn, cột ngang cho chi. Không dùng biểu đồ tròn. Cảnh báo lệch hiện khi `deviationOn` và lệch vượt `deviationPct`. Card "Sắp hết hàng" bấm vào thì sang `/kho`.
- [ ] Empty: chưa có `days/{hôm nay}` thì hiện "Chưa ghi tiền hôm nay → Ghi ngay". Không render biểu đồ rỗng.
- [ ] **Bằng chứng:** test xanh; ảnh 390 px ở chế độ Hôm nay, Tuần, Tháng (dữ liệu emulator seed) và trạng thái empty.

### Task 12: Deploy, kiểm thử E2E và nghiệm thu trên iPhone
**AC:** AC-01, AC-03, AC-19, AC-20 (và chạy lại toàn bộ AC)
**Files:** Create `tests/e2e/*.spec.ts` (Playwright, viewport 390 × 844, WebKit), `scripts/seed-emulator.ts`; Modify `.github/workflows/ci.yml` (job e2e chạy trên emulator), `README.md`
- [ ] Viết E2E theo từng luồng:
  - mở app → Tổng quan (AC-01)
  - ghi tiền (AC-12)
  - nhập tay Dừa, Cam (AC-23)
  - đếm kho (AC-13)
  - đổi ngưỡng (AC-21)
  - đọc hoá đơn với AI mock (AC-05 đến AC-09)
- [ ] `firebase deploy --only hosting,firestore:rules,firestore:indexes` lên Spark. Bật enforcement App Check.
- [ ] Nghiệm thu thủ công trên iPhone 12 của mẹ:
  - mở link, chụp một hoá đơn thật
  - xoá lịch sử Safari rồi mở lại, dữ liệu vẫn còn (AC-19)
  - Firebase console vẫn ở Spark, không có billing (AC-20)
- [ ] **Bằng chứng:** bảng AC-01…AC-26 (Pass/Fail) trong `docs/verification.md`, kèm log CI, ảnh chụp và link production.

### Task 13: Sổ nợ (spec v1.5)
**AC:** AC-02 (5 tab), AC-24, AC-25, AC-26
**Files:** Create `src/screens/Debts.tsx`, `src/screens/DebtorDetail.tsx`, `src/screens/DebtSheet.tsx`, `tests/debts.test.tsx`; Modify `src/lib/{types,stock}.ts`, `src/data/{ops,repo}.ts`, `firestore.rules`, `src/ui/TabBar.tsx`, `src/App.tsx`, `src/screens/Money.tsx`, tests rules/data
**Firestore:** `debtors/{id}`: `name` ≤ 60 · `phone?` · `note?` · `balance: int` · `hidden: bool` · `lastAt?` · `updatedAt`. `debts/{id}` (id = idempotency key): `debtorId` · `kind: 'sale'|'pay'` · `amount: int > 0` · `day` · `items?` ≤ 200 · `method?: 'cash'|'transfer'` · `at`. `days/{day}` thêm `creditSold?: int ≥ 0`, `creditPaid?: int ≥ 0`.
**Interfaces:**
- `dayTotals(day)` → Thu = cash + transfer + creditSold − creditPaid
- `addDebt({id, debtorId? | newDebtor, kind, amount, day, items?, method?})`: một transaction, idempotent theo id; cập nhật `balance` và `days/{day}.creditSold|creditPaid`
- `deleteDebt(id)`: transaction đảo ngược đúng các số trên
- `useDebtors()`, `useDebts(debtorId)`, `saveDebtor()`
- [ ] Test lib: `dayTotals({cash:1_000_000, transfer:0, creditSold:25_000, creditPaid:50_000, expenses:[]}).thu === 975_000`
- [ ] Test emulator: 25.000 + 40.000 ở 2 ngày → balance 65.000, `creditSold` đúng từng ngày; trả 50.000 → balance 15.000, `creditPaid` 50.000; cùng id hai lần → một dòng; xoá → về như cũ; Rules chặn số tiền ≤ 0 hoặc lẻ
- [ ] Test component: danh sách xếp nợ nhiều trước, tổng nợ; ghi bán thiếu cho người mới; trả tiền mặc định = số nợ; tab Tiền hiện dòng "gồm bán thiếu"
- [ ] **Bằng chứng:** CI xanh, ảnh 390 px tab Sổ nợ, chi tiết một người, sheet ghi bán thiếu

### Task 14: Màn hình chính "Nói để ghi" (spec v1.6)
**AC:** AC-27 … AC-31
**Files:** Create `src/lib/voice.ts`, `src/data/voiceAi.ts`, `src/data/voiceApply.ts`, `src/ui/useRecorder.ts`, `src/screens/Home.tsx`, `tests/lib/voice.test.ts`, `tests/home.test.tsx`; Modify `src/App.tsx` (`/` = Home ngoài layout tab, `/tong-quan` = Overview), `src/ui/TabBar.tsx`, `src/data/ops.ts` (`addExpense`, purchase `source: 'voice'`), `firestore.rules`, tests và e2e liên quan
**Interfaces:**
- `buildVoicePrompt(items, expenseTypes, debtorNames): string`
- `parseVoice(text, items, debtors, today): VoiceDraft` với `VoiceDraft = { heard, actions: VoiceAction[], problems: string[] }`; `VoiceAction` = `money{cash?, transfer?}` · `expense{amount, type, note?}` · `stockIn{lines[{itemId, qty, unit, qtyBase, label}], total}` · `count{counts[{itemId, value}]}` · `debt{kind: sale|pay, debtorId? | newName, amount, items?, method?}`
- `readVoice(audio: {base64, mime}, items, settings, debtors): Promise<VoiceDraft>`; `applyVoice(draft, day)` dùng `saveDay`, `addExpense`, `applyPurchase({source:'voice'})`, `applyCount`, `addDebt` với id ổn định theo thẻ
- [ ] Test lib: "một triệu sáu" do AI chuẩn hoá thành 1600000 được giữ đúng; món khớp mờ + quy đổi bịch; món không khớp → problem, không có action; người nợ khớp không dấu; JSON hỏng → lỗi
- [ ] Test component: Home hiện micro + số hôm nay, không có tab bar; nghe → thẻ xác nhận đúng chữ; Đúng rồi gọi đúng hàm; Nói lại không lưu; micro bị chặn → hướng dẫn
- [ ] Test emulator: `addExpense` nối thêm không đè; purchase `source: 'voice'` qua Rules
- [ ] **Bằng chứng:** e2e Chromium với micro giả + câu trả lời Gemini giả lập: nói → xác nhận → tab Tiền / Kho / Sổ nợ đúng; ảnh 390 px màn Home và thẻ xác nhận

### Task 15: Màn hình chính "Xe cà phê 3D" (spec v1.7)
**AC:** AC-32 … AC-37 (AC-27 chuyển sang `/noi`)
**Files:** Create `src/screens/CartHome.tsx`, `src/screens/cart/CartScene.ts`, `src/lib/cart.ts`, `src/ui/useVoiceCapture.tsx`, `tests/cart.test.tsx`, `tests/lib/cart.test.ts`; Modify `src/App.tsx` (`/` = CartHome, `/noi` = Home), `src/screens/Home.tsx` (dùng `useVoiceCapture`), `src/screens/Purchase.tsx` (tách `useReceiptCapture`), `src/ui/Sheet.tsx` (prop `overlay`), `tests/home.test.tsx`, `e2e/viewport.spec.ts`, `package.json` (`three`)
**Interfaces:**
- `fruitLevels(items: Item[]): Record<'cam'|'chanhDay'|'chanh'|'dua', number>` (0,1…1; không có món → 1)
- `mountCartScene(canvas, { onPick(zone), tags: Record<Zone, HTMLElement>, sheetOffset(): number, reducedMotion }) → { setZone(zone|null), setFruit(levels), dispose() }`; tải bằng `import()` động
- `useVoiceCapture()` → `{ mic, status, overlay }` dùng chung cho Home và các bảng của xe; `useReceiptCapture()` → `{ onFile, busy, error }` dùng chung cho tab Nhập hàng và bảng Kho
- [ ] Test lib: cam tồn 2/đỏ 15 → mức thấp; không có món → 1; "Chanh dây" không bị tính là "Chanh"
- [ ] Test component (jsdom, không WebGL → nút dự phòng): `/` không có tab bar, 3 nút; bảng Tổng quan đúng số; bảng Kho có link `/nhap/tay`, ô ảnh "Chụp hoá đơn", nút Nói; bảng Tiền có link `/tien`, `/no` và tổng nợ; Home ở `/noi` vẫn qua hết test cũ
- [ ] **Bằng chứng:** CI xanh; e2e Chromium 390 px: ảnh cảnh xe, bảng Kho, bảng Tiền; `npm run build` cho thấy three nằm ở chunk riêng

### Task 16: Xe đen–vàng có logo, ghi sổ ngay trên xe (spec v1.8)
**AC:** AC-38 … AC-41
**Files:** Create `src/assets/logo-007.webp`; Modify `src/screens/cart/CartScene.ts` (màu, logo), `src/screens/CartHome.tsx` (bảng nhập), `src/screens/ManualPurchase.tsx` (tách `ManualPurchaseForm`), `src/screens/ReceiptReview.tsx` (tách `ReceiptReviewForm`), `src/screens/Money.tsx` (xuất `DayEditor` có chế độ nhúng), `src/ui/useReceiptCapture.ts` (`onDraft`), `tests/cart.test.tsx`, `e2e/viewport.spec.ts`
**Interfaces:**
- `ManualPurchaseForm({ onDone(message), onCancel, embedded })`, `ReceiptReviewForm({ draft, onDone(message), onCancel, embedded })`: màn đầy đủ và bảng trên xe dùng chung; màn đầy đủ vẫn điều hướng về `/nhap` như cũ
- `DayEditor({ day, embedded })` từ `Money.tsx`
- `useReceiptCapture({ onDraft? })`: có `onDraft` thì trao bản đọc cho bảng thay vì mở `/nhap/soat`
- [ ] Test component: Nhập bằng tay trong bảng → `applyPurchase` đúng dòng, không đổi route; ảnh → soát trong bảng → Xác nhận; sửa tiền mặt trong bảng → `saveDay`; Ghi bán thiếu / Trả tiền trong bảng → `addDebt`; bảng không có link `/nhap/tay`, `/nhap/soat`, `/tien`
- [ ] **Bằng chứng:** CI xanh; ảnh e2e xe đen–vàng có logo, bảng Kho đang nhập tay, bảng Tiền

### Task 17: Màn riêng — Tổng quan biểu đồ tuần/tháng, Kho theo danh mục (spec v1.9)
**AC:** AC-42 … AC-44
**Files:** Modify `src/App.tsx` (bỏ Layout + TabBar), `src/ui/TopBar.tsx` (nút ‹ luôn có; `backTo`), `src/screens/Overview.tsx`, `src/screens/Stock.tsx`, `src/screens/CartHome.tsx` (mở bảng từ `location.state.zone`, bánh răng Cài đặt), `src/lib/dashboard.ts` (`dailyTotals`); Delete `src/ui/TabBar.tsx`; tests `app`, `overview`, `stock`, `cart`, `debts`, `home`, `settings`, `lib/dashboard`; `e2e/viewport.spec.ts`
- [ ] Test: không màn nào có thanh tab; ‹ về xe / lùi một bước; Tổng quan Tuần/Tháng + biểu đồ thu–chi–lời; Kho lưới danh mục → món trong danh mục
- [ ] **Bằng chứng:** CI xanh; ảnh e2e danh mục kho, Tổng quan tuần/tháng

---

## Thứ tự và phụ thuộc
`1 → 2 → 3 → 4 → (5 → 6) · 7 · 8 · (9 → 10) → 11 → 12`. Task 13 (Sổ nợ, thêm ở spec v1.5) cần 4 và 7, làm trước Task 11 để dashboard dùng Thu đã gồm bán thiếu. Task 3 làm song song được với Task 2. Các Task 5, 7, 8, 9 chỉ cần 3 và 4.

## Ghi chú Ponytail
- Không thêm state library: `onSnapshot` + hook là đủ.
- Không có form library.
- Không có backend riêng: AI Logic thay cho server.
- Không i18n: chỉ có tiếng Việt.
- Không có PWA hay offline (ngoài phạm vi).
- Chỉ dùng một package biểu đồ (Recharts) và một package icon (lucide-react).
- 3D (v1.7): chỉ thêm `three`, không thêm React Three Fiber/drei; mô hình dựng bằng code, không có file model.
