# Stitch prompt: Cà Phê 007 (mobile, light)

**Stitch project:** https://stitch.google.com/projects/17992297258238530645 · design system `Cà Phê 007` (generated from the first screen, Tổng quan). The screens were generated through the Stitch MCP (`generate_screen_from_text`, MOBILE, Gemini 3.8 Flash).

Paste into Google Stitch (mobile, 390 px), or send it through the Stitch MCP `generate_screen_from_text` tool, one screen block at a time.

---

**Global brief**

Mobile web app "Cà Phê 007" for a small Vietnamese family café that sells coffee, fruit juice (cam, chanh dây) and bánh bao. The single user is a middle-aged shop owner on an iPhone 12 (390 × 844). Vietnamese UI text with full diacritics. Light theme, flat minimal style, warm and calm, big numbers, big touch targets.
- Colours: background cream #FFFBF5, cards white, primary coffee brown #92400E, soft brown #FDE7CF, text #1C1917, secondary text #57534E, border #E7E0D6. Status: red #DC2626 on #FEE2E2, orange #B45309 on #FEF3C7, green #15803D. Chart series: tiền mặt brown #92400E, chuyển khoản teal #0E7490.
- Font: Be Vietnam Pro. Body 16 px, big numbers 32 px bold, tabular numbers. Money formatted like "1.650.000 đ".
- Icons: Lucide line icons, no emoji.
- Layout: top bar with the screen title on the left and a gear icon on the right. Bottom tab bar with 4 tabs: Tổng quan, Tiền, Kho, Nhập hàng. Cards with 16 px radius, buttons 48 px high with 12 px radius.
- No purple, no gradients, no dark mode.

**Screens**

1. ~~**Nhập mã PIN**~~ (removed in spec v1.4: no password, option C)
2. **Tổng quan** (dashboard): segmented control "Hôm nay | Tuần | Tháng" with ‹ › period arrows. Three KPI cards: Thu 2.450.000 đ, Chi 600.000 đ, Lời 1.850.000 đ ▲12% so với hôm qua. Stacked bar chart by day (tiền mặt / chuyển khoản). Cumulative line "Tháng này vs tháng trước". Horizontal bars "Chi vào đâu" (Nhập hàng, Mặt bằng, Điện nước). Card "Ước tính bán ra" with a warning "Lệch 18% so với tiền thu". Card "Sắp hết hàng" listing 3 red/orange items with a link "Xem kho".
3. **Tiền**: date selector "Hôm nay, 04/12" with ‹ ›. Big inputs: Tiền mặt, Chuyển khoản. Section "Khoản chi" with rows (Đá viên 30.000 đ · Nguyên liệu lặt vặt, Nhập hàng 450.000 đ · từ hoá đơn) and a "+ Thêm khoản chi" button. A sticky summary: Thu / Chi / Lời. Below that, "Sổ theo ngày": a list of days with thu, chi, lời.
4. **Kho**: search bar, category chips (Tất cả, Bánh bao, Trái cây, Cà phê, Khác). A list of items sorted red first. Each row: name, "còn 3 cái", status chip (Sắp hết / Nên nhập / Đủ), and the thresholds "Đỏ ≤ 5 · Cam ≤ 10". Primary button "Đếm kho". Secondary "+ Thêm món".
5. **Sửa món** (bottom sheet over Kho): item "Cam", unit "trái", steppers for "Mức báo đỏ" 15 and "Mức báo cam" 30, field "Quy cách nhập: 1 thùng = 40 trái", "Giá bán 25.000 đ", toggle "Đếm hằng ngày", buttons "Lưu" and "Ẩn món".
6. **Đếm kho**: the title "Đếm kho · 04/12", items with large −/+ steppers and the current number, the difference vs the system shown in small text ("hệ thống: 30 → bán ~27"), sticky button "Lưu số đếm".
7. **Nhập hàng**: a large camera card "Chụp hoá đơn" with a secondary "Chọn ảnh có sẵn", a hint "Ảnh chỉ dùng để đọc, không lưu lại". Below: "Lần nhập gần đây" (date, supplier, total, number of lines).
8. **Soát hoá đơn**: an AI result header "Đã đọc 5 dòng · Tổng 1.240.000 đ". Lines: "BB trứng muối → Bánh bao trứng muối · 5 bịch × 4 = +20 cái · 9.000 đ/cái"; a new item line with a "Món mới" chip and dropdowns for nhóm/đơn vị; one line highlighted yellow "AI chưa chắc, kiểm tra lại". A warning if the line totals differ from the receipt total. Sticky buttons "Huỷ" and "Xác nhận nhập kho".
9. **Cài đặt**: sections "Ngưỡng cảnh báo" (Hệ số mức cam 1,5; Báo khi còn đủ ≤ 2 ngày [toggle]; Tính trung bình trên 14 ngày; Cảnh báo lệch doanh thu 15% [toggle]); "Ngưỡng theo nhóm" (Trái cây ×2 for the hot season); "Danh mục" (Nhóm món, Loại chi).

10. **Nhập hàng không hoá đơn** (opened from the round ＋ button on the Nhập hàng tab): Ngày, Nơi mua (optional), line cards with only item picker + Số lượng + Đơn vị (no unit price), "＋ Thêm dòng", one big field "Tổng tiền cả đơn", buttons "Huỷ" / "Xác nhận nhập kho".

Also show the empty states: "Chưa ghi tiền hôm nay → Ghi ngay" on Tổng quan, and "Chưa có món nào → Thêm món đầu tiên" on Kho.
