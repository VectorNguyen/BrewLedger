# Sổ Quán 007 — Nghiệm thu (Task 12)

Trạng thái theo từng tiêu chí ở `docs/spec.md` §12 (v1.10). "CI" = chạy tự động ở mỗi PR (GitHub Actions: `check` = lint + typecheck + unit/component tests + build, `rules` = Firestore Rules + data layer trên emulator, `e2e` = Playwright 390 × 844 trên Firebase emulators, Chromium **và WebKit**).

| AC | Nội dung ngắn | Trạng thái | Bằng chứng |
|---|---|---|---|
| AC-01 | Mở link vào thẳng app (từ v1.7: xe cà phê 3D), không mật khẩu/PIN | ✅ CI · ⏳ iPhone | e2e `AC-01 / AC-32` (không có ô mật khẩu, có noindex) |
| AC-02 | 5 tab, mỗi tab một chức năng | ✅ CI | `tests/app.test.tsx` |
| AC-03 | 390 px không cuộn ngang, chữ ≥ 16 px, nút ≥ 44 px | ✅ CI | e2e `scrollWidth ≤ 390` trên mọi màn; ngoại lệ có chủ đích: nhãn thanh 5 tab 13 px |
| AC-04 | Thêm/sửa/ẩn món, nhóm mới | ✅ CI | `tests/stock.test.tsx`, e2e Kho |
| AC-05 | Chụp hoá đơn → màn soát trong ≤ 20 s | 🟡 CI (AI giả lập) · ⏳ iPhone + Gemini thật | `tests/receipt.test.tsx`, e2e "photo → Gemini (giả) → review" |
| AC-06 | 5 bịch × 4 = +20 cái | ✅ CI | `tests/lib/units.test.ts`, `tests/receipt.test.tsx` |
| AC-07 | Món mới được đánh dấu và tạo khi xác nhận | ✅ CI | `tests/data/repo.test.ts` (AC-07), e2e (Sữa đặc Ông Thọ) |
| AC-08 | Chưa xác nhận / Huỷ thì không ghi | ✅ CI | `tests/receipt.test.tsx`, `tests/data/repo.test.ts` |
| AC-09 | Xác nhận: kho tăng, giá nhập, khoản chi Nhập hàng | ✅ CI | `tests/data/repo.test.ts`, e2e Kho 7 → 27 |
| AC-10 | Không lưu ảnh hoá đơn | ✅ CI | `tests/no-image-storage.test.ts` |
| AC-11 | AI lỗi → thông báo + Nhập tay | ✅ CI | `tests/receipt.test.tsx` |
| AC-12 | Thu/Chi/Lời theo ngày, sửa ngày cũ | ✅ CI | `tests/money.test.tsx` (1.970.000 đ), e2e Tiền + reload |
| AC-13 | Đếm kho ghi số mới và độ lệch | ✅ CI | `tests/count.test.tsx`, `tests/data/repo.test.ts`, e2e 3 → 1 |
| AC-14 | Đã bán = tồn trước + nhập − tồn sau | ✅ CI | `tests/lib/stock.test.ts` (27 / 40 / 0), `tests/lib/dashboard.test.ts` |
| AC-15 | Món đỏ lên đầu, huy hiệu tab Kho | ✅ CI | `tests/stock.test.tsx`, e2e badge |
| AC-16 | Dashboard Hôm nay/Tuần/Tháng | ✅ CI | `tests/overview.test.tsx`, e2e 3 ảnh |
| AC-17 | Kỳ trống: hướng dẫn, không NaN | ✅ CI | `tests/overview.test.tsx`, e2e "Tổng quan empty" |
| AC-18 | Rules chặn dữ liệu sai; không App Check token thì bị chặn | ✅ Rules (CI) · ⏳ App Check sau khi bật enforcement | `tests/rules/firestore.rules.test.ts`; `node scripts/check-prod.mjs --expect-enforced` |
| AC-19 | Xoá lịch sử Safari / máy khác vẫn thấy dữ liệu | ✅ emulator · ⏳ iPhone | `tests/data/repo.test.ts` (máy khác), e2e reload |
| AC-20 | Firebase Spark, link công khai | ⏳ sau deploy | Firebase console → Usage and billing = Spark |
| AC-21 | Đổi ngưỡng → màu cập nhật ngay; theo nhóm | ✅ CI | `tests/settings.test.tsx`, e2e Cài đặt → Kho |
| AC-23 | Nhập tay Dừa 10 + Cam 20 = 320.000 đ | ✅ CI | `tests/manual.test.tsx`, e2e AC-23 |
| AC-24 | Bán thiếu nhiều ngày cộng dồn | ✅ CI | `tests/data/repo.test.ts`, e2e Sổ nợ |
| AC-25 | Trả nợ trừ khỏi Thu ngày nhận | ✅ CI | `tests/lib/stock.test.ts`, `tests/debts.test.tsx` |
| AC-26 | Bấm 2 lần chỉ ghi 1 dòng; xoá trả lại như cũ | ✅ CI | `tests/data/repo.test.ts` |

| AC-27 | `/noi` → màn hình nói để ghi, không thanh tab, "Quản lý ›" | ✅ CI | `tests/home.test.tsx`, e2e "Nói để ghi" |
| AC-28 | Nói tiền mặt / chuyển khoản / khoản chi → xác nhận → tab Tiền đúng | ✅ CI (AI giả lập) · ⏳ iPhone + Gemini thật | `tests/lib/voice.test.ts`, `tests/home.test.tsx`, e2e "Nói để ghi" |
| AC-29 | Nói nhập hàng → +20 cái, chi Nhập hàng, lịch sử "Bằng giọng nói" | ✅ CI (AI giả lập) | `tests/data/repo.test.ts` (voice), e2e |
| AC-30 | Nói "còn 3 …" → tồn = 3, chỉ món được nói | ✅ CI (AI giả lập) | `tests/lib/voice.test.ts`, e2e Kho "còn 3 cái" |
| AC-31 | Nói ghi nợ; không hiểu thì không lưu; ghi âm không được lưu | ✅ CI | `tests/home.test.tsx`, `tests/no-image-storage.test.ts` |
| AC-32 | `/` → xe cà phê 3D với 3 nhãn, không thanh tab, không mật khẩu | ✅ CI · ⏳ iPhone | `tests/cart.test.tsx`, e2e AC-01 / AC-32 (ảnh `xe-cafe.png`) |
| AC-33 | Chạm xe → Tổng quan đúng số hôm nay, khách nợ, món sắp hết | ✅ CI | `tests/cart.test.tsx`, e2e AC-33…35 |
| AC-34 | Chạm thùng trái cây → Kho: Nhập bằng tay (＋ Thêm dòng), Chụp hoá đơn → Soát, Nói | ✅ CI | `tests/cart.test.tsx`, e2e AC-33…35 (ảnh `xe-cafe-kho.png`) |
| AC-35 | Chạm hũ tiền → Tiền & Sổ nợ, lối vào `/tien`, `/no` | ✅ CI | `tests/cart.test.tsx`, e2e (ảnh `xe-cafe-tien.png`) |
| AC-36 | Số trái trong thùng cam đi theo tồn kho | ✅ CI | `tests/lib/cart.test.ts` |
| AC-37 | Không WebGL → 3 nút lớn; three.js ở chunk riêng | ✅ CI | `tests/cart.test.tsx` (jsdom không có WebGL), `npm run build` (`three-*.js` chỉ nạp qua dynamic import) |
| AC-38 | Xe đen – vàng gold, logo quán ở biển tròn trên nóc và mặt trước | ✅ CI (ảnh) · ⏳ iPhone | e2e ảnh `xe-cafe.png` |
| AC-39 | Nhập bằng tay và soát hoá đơn nằm trong bảng Kho, không rời màn xe | ✅ CI | `tests/cart.test.tsx`, e2e (ảnh `xe-cafe-nhap-tay.png`) |
| AC-40 | Sửa tiền hôm nay, ghi bán thiếu / trả tiền ngay trong bảng Tiền & Sổ nợ | ✅ CI | `tests/cart.test.tsx`, e2e (ảnh `xe-cafe-so-no.png`) |
| AC-41 | Bảng trên xe không dẫn sang màn nhập cũ | ✅ CI | `tests/cart.test.tsx` |
| AC-42 | Tổng quan, Kho là màn riêng, không thanh tab, ‹ về xe | ✅ CI | `tests/app.test.tsx`, e2e "no horizontal scroll" |
| AC-43 | Tổng quan Tuần / Tháng với biểu đồ thu – chi – lời | ✅ CI | `tests/overview.test.tsx`, `tests/lib/dashboard.test.ts`, e2e (ảnh `tong-quan-tuan.png`, `tong-quan-thang.png`) |
| AC-44 | Kho mở theo danh mục, chạm vào mới thấy món | ✅ CI | `tests/stock.test.tsx`, e2e (ảnh `kho-danh-muc.png`) |
| AC-45 | Chỉ trắng – đen – vàng gold, màu trạng thái chỉ cho trạng thái | ✅ CI (ảnh) · ⏳ iPhone | token `src/styles.css`, ảnh e2e các màn |

## Việc nghiệm thu thủ công (chủ dự án làm trên iPhone 12 của mẹ)

1. Mở `https://cafe-007-46b30.web.app` trên Safari → thấy ngay xe cà phê 3D (AC-01, AC-32). Chạm xe, thùng trái cây, hũ tiền: mỗi chỗ mở đúng bảng (AC-33…35). Bấm Chia sẻ → "Thêm vào MH chính" để có biểu tượng.
2. Tab Nhập hàng → chụp một hoá đơn thật → bấm giờ tới khi hiện màn Soát hoá đơn (AC-05, ≤ 20 s). Kiểm các dòng, Xác nhận → Kho tăng (AC-09).
3. Mở `/noi` (hoặc chạm hũ tiền → Nói để ghi), bấm nút micro, nói *"tiền mặt một triệu sáu, chuyển khoản tám trăm"* → thẻ xác nhận đúng số → Đúng rồi, lưu (AC-28). Lần đầu Safari hỏi quyền micro: chọn Cho phép.
4. Cài đặt iPhone → Safari → Xoá lịch sử và dữ liệu trang web → mở lại link: dữ liệu vẫn còn (AC-19).
5. Firebase console → ⚙️ Usage and billing: gói **Spark**, không gắn thẻ (AC-20).
6. Sau khi bước 2 chạy được: App Check → bật **Enforce** cho Cloud Firestore và Firebase AI Logic → chạy workflow **Deploy → Run workflow** (job `verify` kiểm AC-18).

Ghi kết quả (Pass/Fail, ngày, ghi chú) vào bảng trên.
