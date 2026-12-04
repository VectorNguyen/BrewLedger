# Cà Phê 007 — Đặc tả (Spec) v1.3

> Trạng thái: **chờ duyệt** · Ngày: 04/12/2026 · Chủ dự án: Vector · Repo: `VectorNguyen/Local-cafe-007` (public)

## 1. Mục đích và lý do

Quán nhà Vector bán cà phê pha, nước trái cây (cam, chanh dây…) và nhiều loại bánh bao (trứng cút, trứng muối…). Hiện việc ghi chép tiền và hàng còn thủ công. App giúp chủ quán (mẹ Vector, dùng iPhone 12):

1. **Nhập hàng bằng ảnh:** chụp hoá đơn nhận hàng, AI đọc và điền vào kho, không phải gõ từng món.
2. **Biết kho còn bao nhiêu** và được **báo đỏ khi sắp hết**.
3. **Ghi tiền mỗi ngày** (tiền mặt, chuyển khoản, chi) và **xem lời/lỗ** theo ngày, tuần, tháng.

Bối cảnh thêm: từ 01/01/2026 hộ kinh doanh bỏ thuế khoán, chuyển sang tự kê khai và phải ghi sổ. Sổ thu chi của app là nền để làm việc này về sau (không nằm trong v1).

## 2. Người dùng

- **Một người dùng** là chủ quán. Không phân quyền, không nhiều cửa hàng.
- Dùng chủ yếu trên **Safari của iPhone 12** (khung nhìn 390 × 844). Vẫn mở được trên máy tính, khi đó nội dung căn giữa với độ rộng tối đa khoảng 480 px.
- Người dùng không rành công nghệ: chữ to, nút to, ít bước, tiếng Việt có dấu.

## 3. Mục tiêu, ngoài phạm vi, điều phải tránh

**Mục tiêu v1:** nhập hàng bằng ảnh, tồn kho kèm cảnh báo, sổ tiền theo ngày, dashboard theo ngày/tuần/tháng.

**Ngoài phạm vi v1:**
- Bấm từng món khi bán (kiểu máy tính tiền / POS)
- Chatbot
- Xuất hoá đơn điện tử, kê khai thuế
- Nhiều tài khoản, nhân viên
- Tài khoản, đăng ký, nhiều người dùng
- Công nợ nhà cung cấp
- Cài app (PWA), dùng khi không có mạng
- Lưu ảnh hoá đơn

**Điều phải tránh (anti-goals)** — những thứ khiến app thất bại dù vẫn chạy:
- AI tự ghi vào kho khi người dùng chưa xác nhận.
- Dữ liệu chỉ nằm trong trình duyệt (localStorage), dễ mất.
- Một màn hình gộp nhiều chức năng.
- Phải gõ nhiều mới ghi được một ngày.

## 4. Ràng buộc

- **Chi phí 0đ:** dùng gói miễn phí Spark của Firebase, không gắn thẻ thanh toán.
- **Không dùng Supabase.**
- Là web chạy trên trình duyệt điện thoại, không cần cài đặt.
- Ảnh hoá đơn chỉ gửi cho AI đọc một lần rồi bỏ, **không lưu** ở đâu cả.
- Tiền tính bằng **đồng (VND), số nguyên**, hiển thị dạng `1.650.000 đ`.
- Múi giờ **Asia/Ho_Chi_Minh**. Một "ngày" tính từ 00:00 đến 23:59 giờ Việt Nam.

## 5. Cách xây (Approaches)

| Cách | Đánh đổi | Kết quả |
|---|---|---|
| **Firebase**: React/Vite + Tailwind; Firestore, Auth (PIN 4 số), Hosting; Firebase AI Logic (Gemini) gọi từ trình duyệt, có App Check bảo vệ | Miễn phí, không cần tự viết server, đủ cho một quán. Key Gemini do project Firebase quản lý. Phụ thuộc hạn mức miễn phí của Gemini | **Đã chọn** |
| Cloudflare Pages + Workers + D1 + R2 | Miễn phí, được dùng cho mục đích thương mại, nhưng phải tự viết API | Bỏ: thừa khi đã không lưu ảnh |
| Vercel + Neon + Blob | Quen tay từ dự án Tagalong, nhưng gói Hobby của Vercel chỉ cho dùng phi thương mại | Bỏ |
| Lưu trong trình duyệt (localStorage) | Không cần backend, nhưng Safari xoá dữ liệu sau 7 ngày không mở trang, dữ liệu chỉ nằm trên một máy | Bỏ |
| Chatbot | Không cần cho các thao tác cố định, dễ trả lời sai số liệu | Bỏ |

## 6. Điều hướng

Có **4 tab** ở thanh dưới cùng. Mỗi tab làm một việc, không gộp chức năng:

| Tab | Nội dung |
|---|---|
| 📊 **Tổng quan** | Chỉ có dashboard |
| 💵 **Tiền** | Nhập tiền theo ngày, xem sổ thu chi |
| 📦 **Kho** | Danh sách tồn kho, đếm kho, quản lý món |
| 📷 **Nhập hàng** | Chụp hoá đơn → soát lại → xác nhận; lịch sử các lần nhập |

Lần đầu mở link trên một máy: nhập **mã PIN 4 số** (mục 10). Sau đó, mỗi lần mở, app vào thẳng tab **Tổng quan**. Biểu tượng ⚙️ ở góc trên bên phải của mọi tab mở màn **Cài đặt** (mục 8.5).

## 7. Dữ liệu

### 7.1 Món hàng (`item`)
| Trường | Ví dụ | Ghi chú |
|---|---|---|
| tên | Bánh bao trứng muối | không trùng trong cùng một nhóm |
| nhóm | Bánh bao | do người dùng tự tạo; AI có thể đề xuất |
| đơn vị đếm | cái / trái / kg / gói | đơn vị dùng khi đếm kho |
| quy cách nhập (tuỳ chọn) | 1 bịch = 4 cái | dùng để quy đổi đơn vị trên hoá đơn |
| tồn hiện tại | 23 | số, cho phép số lẻ với đơn vị kg |
| mức báo đỏ | 5 | còn bằng hoặc ít hơn thì báo đỏ. Người dùng tự đặt và đổi bất cứ lúc nào (ví dụ mùa nắng cam bán nhiều hơn) |
| mức báo cam (tuỳ chọn) | 20 | nếu đặt thì dùng số này thay cho công thức chung ở 8.4 |
| giá bán (tuỳ chọn) | 15.000 | dùng để ước tính doanh thu |
| giá nhập gần nhất | 9.000 / cái | tự cập nhật từ hoá đơn |
| đếm theo | ngày / tuần | quyết định món có xuất hiện trong danh sách đếm hằng ngày hay không |
| ẩn | có / không | món ngừng bán thì ẩn đi, không xoá lịch sử |

### 7.2 Biến động kho (`stockMove`)
Mọi thay đổi số tồn đều ghi thành một dòng, không sửa thẳng con số:
- **nhập**: từ hoá đơn, cộng thêm.
- **đếm**: số đếm thực tế, ghi đè tồn kho. Ghi kèm độ lệch so với tồn trên hệ thống.
- **điều chỉnh**: sửa tay, kèm lý do (hư, đổ bỏ…).

### 7.3 Lần nhập hàng (`purchase`)
Ngày, nhà cung cấp (nếu đọc được), các dòng hàng (tên đọc được → món đã khớp, số lượng theo đơn vị hoá đơn, số lượng đã quy đổi, đơn giá, thành tiền), tổng tiền. Mỗi lần nhập tự tạo một **khoản chi "Nhập hàng"** bằng tổng tiền.

### 7.4 Ngày tiền (`day`)
Gồm ngày, **tiền mặt**, **chuyển khoản**, ghi chú, và danh sách **khoản chi** (số tiền, loại, ghi chú).
- Các loại chi: **Nhập hàng** (tự tạo từ hoá đơn), Mặt bằng, Điện nước, Lương, Nguyên liệu lặt vặt (đá, ly…), Khác.
- **Thu** = tiền mặt + chuyển khoản. **Chi** = tổng các khoản chi. **Lời** = Thu − Chi.

### 7.5 Lưu giữ
Giữ toàn bộ dữ liệu, không tự xoá (dữ liệu rất nhỏ so với 1 GiB miễn phí). Dashboard mặc định chỉ hiển thị 12 tháng gần nhất.

## 8. Các luồng chính

### 8.1 Nhập hàng bằng ảnh
1. Bấm **Chụp hoá đơn**. Mở camera sau của điện thoại, hoặc chọn ảnh có sẵn trong máy.
2. Ảnh được thu nhỏ ngay trên máy (cạnh dài khoảng 1600 px) rồi gửi cho Gemini, kèm danh sách món hiện có để AI ghép.
3. AI trả về dữ liệu có cấu trúc (JSON): các dòng gồm tên, số lượng, đơn vị, đơn giá, thành tiền; tổng tiền; nhà cung cấp; ngày. Mỗi dòng có gợi ý món khớp hoặc "món mới", và với món mới thì gợi ý thêm nhóm, đơn vị, quy cách.
4. **Màn soát lại.** Mỗi dòng hiện rõ:
   - Món đã có: `BB trứng muối → Bánh bao trứng muối · 5 bịch × 4 = +20 cái · 9.000 đ/cái`
   - Món mới: `Sữa đặc Ông Thọ · món mới · nhóm [Cà phê ▾] · đơn vị [lon ▾]`
   - Dòng AI không chắc chắn được tô vàng.
   - Sửa được mọi ô, đổi được món khớp, bỏ được từng dòng.
   - Nếu tổng các dòng khác tổng tiền trên hoá đơn thì hiện cảnh báo.
5. Bấm **Xác nhận** thì trong cùng một lần ghi (transaction): tạo các món mới, cộng kho, cập nhật giá nhập, lưu lần nhập và tạo khoản chi. Bấm **Huỷ** thì không ghi gì cả.
6. Ảnh không được lưu lại. Nếu AI lỗi hoặc không đọc được, hiện lời nhắn và nút **Nhập tay** (cùng màn soát lại nhưng các dòng để trống).

### 8.1b Nhập hàng không có hoá đơn (nút ＋)
Dùng cho hàng mua lẻ ngoài chợ không có hoá đơn, ví dụ dừa, đá, trái cây.
- Tab Nhập hàng có một **nút tròn nhỏ ＋** (56 px, màu nâu chính), nổi ở góc dưới bên phải, nằm trên thanh tab.
- Bấm vào thì mở màn **"Nhập hàng không hoá đơn"**, cùng dạng với màn soát lại ở 8.1 nhưng bắt đầu trống:
  - Ngày (mặc định là hôm nay), nơi mua (không bắt buộc, ví dụ "Chợ Bến Thành").
  - Các dòng gồm: **món** (chọn từ kho, có ô tìm nhanh, hoặc "＋ Món mới"), **số lượng**, **đơn vị** (đơn vị đếm hoặc đơn vị theo quy cách nhập), **đơn giá** hoặc **thành tiền**. Nhập một trong hai, ô còn lại tự tính.
  - Nút "＋ Thêm dòng". Tổng tiền cập nhật ngay.
- Bấm **Xác nhận** thì hệ thống làm đúng như 8.1 bước 5: cộng kho, cập nhật giá nhập, lưu lần nhập với nguồn = "nhập tay", và tạo khoản chi "Nhập hàng".
- Trong lịch sử "Lần nhập gần đây", lần nhập tay có nhãn "Nhập tay" để phân biệt với lần nhập từ ảnh.

### 8.2 Ghi tiền cuối ngày (tab Tiền)
- Chọn ngày (mặc định là hôm nay). Nhập **tiền mặt**, **chuyển khoản**, thêm hoặc bớt **khoản chi**.
- Thu, chi và lời cập nhật ngay khi nhập.
- Sửa được ngày cũ.
- Bên dưới là sổ theo ngày: mỗi dòng gồm ngày, thu, chi, lời.

### 8.3 Đếm kho (tab Kho)
- Bấm **Đếm kho**. Danh sách các món đếm hằng ngày (bật thêm được "đếm cả món theo tuần"). Mỗi món có ô số với nút −/+ to.
- Lưu lại thì mỗi món ghi một biến động loại "đếm".
- **Số đã bán ước tính** của một món giữa hai lần đếm = tồn lần đếm trước + nhập trong khoảng đó − tồn lần đếm này (hiển thị ở Tổng quan).
- **Doanh thu ước tính** = tổng (số đã bán × giá bán), chỉ tính các món có giá bán. Đem so với Thu thực tế của cùng khoảng thời gian.

### 8.4 Cảnh báo hết hàng
- 🔴 **Đỏ:** tồn ≤ mức báo đỏ của món.
- 🔴 Mức đỏ và 🟠 mức cam đều **do người dùng tự đặt** (mục 8.5). Các số dưới đây chỉ là mặc định.
- 🟠 **Cam:** tồn ≤ mức cam riêng của món nếu có; nếu không thì tồn ≤ mức đỏ × **hệ số cam** (mặc định 1,5). **Hoặc** ước tính còn đủ ≤ **N ngày** (mặc định 2). Mức bán trung bình mỗi ngày lấy từ các lần đếm trong **M ngày** gần nhất (mặc định 14); chưa có ít nhất 2 lần đếm thì bỏ qua cách tính này.
- Tab Kho xếp món đỏ lên trước, rồi đến cam. Tab Kho trên thanh dưới có chấm đỏ kèm số món đang đỏ.

### 8.5 Cài đặt (⚙️)
Ngưỡng bán thay đổi theo mùa (hôm nay 15 trái cam là đủ, hôm nắng 50 trái vẫn thiếu), nên **mọi ngưỡng do người dùng tự đặt**:
- **Theo từng món:** mức đỏ, mức cam (tuỳ chọn). Sửa ngay trong tab Kho: bấm vào một món sẽ hiện ô mức đỏ / mức cam với nút −/+ to. Hoặc sửa hàng loạt cho cả một nhóm trong Cài đặt → "Ngưỡng theo nhóm" (ví dụ cả nhóm Trái cây tăng gấp đôi cho mùa nắng).
- **Chung:** hệ số cam (1,5), cảnh báo "còn đủ ≤ N ngày" (2, bật/tắt được), số ngày dùng để tính trung bình bán (14), mức lệch doanh thu ước tính so với thực thu để cảnh báo (15%, bật/tắt được).
- **Danh mục:** thêm, đổi tên, ẩn các **nhóm món** và **loại chi**.
- Đổi ngưỡng thì màu cảnh báo ở tab Kho và Tổng quan cập nhật ngay, không cần tải lại trang.

## 9. Dashboard (tab Tổng quan)

Có bộ chọn khoảng thời gian: **Hôm nay / Tuần / Tháng**, và mũi tên để lùi hoặc tới kỳ trước, kỳ sau.

1. **Thẻ số:** Thu, Chi, Lời của kỳ đang chọn, kèm mũi tên % so với kỳ trước.
2. **Cột chồng theo ngày:** tiền mặt và chuyển khoản (chế độ Tuần và Tháng).
3. **Đường cộng dồn:** tháng này so với tháng trước, xếp theo ngày trong tháng (chế độ Tháng).
4. **Thu – Chi – Lời theo tháng:** cột đôi cho thu và chi, thêm đường lời, 6 tháng gần nhất.
5. **Chi vào đâu:** cột ngang theo loại chi, không dùng biểu đồ tròn.
6. **Ước tính bán ra:** số đã bán ước tính của từng món, và doanh thu ước tính so với thu thực tế. Hiện cảnh báo khi lệch quá ngưỡng đặt trong Cài đặt (mặc định 15%).
7. **Sắp hết hàng:** tối đa 5 món đỏ hoặc cam, bấm vào thì chuyển sang tab Kho.

Kỳ chưa có dữ liệu thì hiện trạng thái trống kèm gợi ý việc cần làm (ví dụ "Chưa ghi tiền hôm nay → Ghi ngay").

## 10. Truy cập và bảo mật: mã PIN 4 số

Repo để **public**, nên không có bí mật nào nằm trong code. Cấu hình web của Firebase vốn được thiết kế để công khai. Dữ liệu được bảo vệ bằng PIN, Firebase Auth và Rules.

- **Màn nhập PIN:** tiêu đề "Cà Phê 007", 4 ô số to, bàn phím số tự bật. Nhập đúng thì vào tab Tổng quan. Nhập sai thì 4 ô rung lên, hiện "Sai mã, thử lại" và xoá trắng các ô.
- **Nhập một lần trên mỗi máy:** máy nhớ phiên đăng nhập lâu dài. Nếu Safari xoá dữ liệu, hoặc mở trên máy khác, thì nhập lại PIN; dữ liệu vẫn còn nguyên.
- **Cài đặt** có thêm "Khoá máy này" (đăng xuất, lần mở sau phải nhập PIN) và "Đổi PIN" (phải nhập PIN cũ trước).
- **Cách làm:** dùng một tài khoản Firebase Auth email/mật khẩu duy nhất, tạo sẵn. App ghép PIN với một chuỗi cố định để tạo mật khẩu, vì Firebase yêu cầu mật khẩu ≥ 6 ký tự. Người dùng chỉ thấy 4 số. Có thể khoá màn PIN 30 giây sau 5 lần sai liên tiếp, bên cạnh cơ chế chặn đoán mật khẩu sẵn có của Firebase.
- **Firestore Rules:** chỉ `request.auth.uid` của tài khoản quán mới được đọc và ghi. Dữ liệu ghi vào phải đúng kiểu (ví dụ số tiền là số nguyên ≥ 0). Mọi truy cập khác bị từ chối.
- **App Check** (reCAPTCHA Enterprise) bật cho Firestore và Firebase AI Logic, để không ai dùng ké hạn mức Gemini.
- **Giới hạn đã chấp nhận:** PIN 4 số chỉ có 10.000 tổ hợp. Mức này đủ để chặn người lạ tình cờ mở được link, nhưng không đủ cho dữ liệu nhạy cảm cao. Trang được chặn không cho công cụ tìm kiếm lập chỉ mục (`noindex`).

## 11. Giao diện

- Thiết kế bằng **Google Stitch** rồi đưa sang **Figma** ở Phase 2. Khung chuẩn 390 × 844. đã chốt giao diện **sáng**.
- Chữ nội dung ≥ 16 px. Vùng chạm ≥ 44 × 44 px. Độ tương phản chữ ≥ 4.5:1.
- Mỗi màn có đủ 5 trạng thái: mặc định, đang tải (skeleton), trống, lỗi, hover/focus.
- Bàn phím số tự bật khi nhập tiền và số lượng. Số tiền được tự thêm dấu chấm phân cách hàng nghìn khi đang gõ.

## 12. Tiêu chí nghiệm thu

| ID | Tiêu chí |
|---|---|
| AC-01 | Lần đầu mở link: hiện màn PIN 4 số. Nhập đúng thì vào tab Tổng quan; nhập sai thì báo lỗi và không thấy dữ liệu. Đóng rồi mở lại Safari: vào thẳng, không hỏi PIN. Dùng "Khoá máy này" thì lần sau phải nhập PIN lại. |
| AC-02 | Có thanh 4 tab Tổng quan / Tiền / Kho / Nhập hàng. Mỗi tab chỉ hiện chức năng của tab đó. |
| AC-03 | Trên iPhone 12 (390 px): không có thanh cuộn ngang, chữ nội dung ≥ 16 px, nút ≥ 44 px. |
| AC-04 | Thêm, sửa, ẩn được món (tên, nhóm, đơn vị, quy cách, mức tối thiểu, giá bán, đếm theo ngày/tuần). Tạo được nhóm mới. |
| AC-05 | Chụp hoặc chọn ảnh hoá đơn → trong ≤ 20 giây hiện màn soát lại, gồm các dòng đọc được và món gợi ý khớp. |
| AC-06 | Hoá đơn ghi theo bịch: dòng "5 bịch" của món có quy cách 1 bịch = 4 cái hiện ra `+20 cái`. |
| AC-07 | Dòng chứa món chưa có trong kho được đánh dấu "món mới", kèm gợi ý nhóm và đơn vị. Xác nhận xong thì món được tạo. |
| AC-08 | Chưa bấm Xác nhận thì kho không đổi. Bấm Huỷ thì không có gì được ghi. |
| AC-09 | Bấm Xác nhận thì tồn kho tăng đúng số đã quy đổi, giá nhập gần nhất được cập nhật, và có một khoản chi "Nhập hàng" bằng tổng hoá đơn ở đúng ngày đó. |
| AC-10 | Ảnh hoá đơn không được lưu ở Firestore hay bất kỳ dịch vụ lưu trữ nào. |
| AC-11 | AI lỗi hoặc không đọc được thì hiện thông báo dễ hiểu và nút "Nhập tay". |
| AC-12 | Nhập tiền mặt, chuyển khoản và các khoản chi cho một ngày → Thu, Chi, Lời tính đúng. Sửa được ngày cũ. |
| AC-13 | Đếm kho ghi đúng số mới và độ lệch. Tồn kho hiển thị bằng số vừa đếm. |
| AC-14 | Số đã bán ước tính = tồn lần đếm trước + nhập − tồn lần đếm sau (có unit test với số cụ thể). |
| AC-15 | Món có tồn ≤ mức tối thiểu hiện đỏ và nằm đầu danh sách. Tab Kho có huy hiệu số món đỏ. |
| AC-16 | Dashboard Hôm nay / Tuần / Tháng hiện đúng các thẻ số và biểu đồ ở mục 9. Số liệu khớp với sổ Tiền. |
| AC-17 | Kỳ không có dữ liệu hiện trạng thái trống có hướng dẫn, không hiện biểu đồ rỗng hay số NaN. |
| AC-18 | Chưa nhập PIN, hoặc gọi Firestore / Gemini mà không có App Check token hợp lệ (script ngoài), thì bị từ chối. Ghi dữ liệu sai kiểu (số tiền âm, tồn không phải số) thì bị Rules từ chối (có test bằng Emulator). |
| AC-19 | Xoá lịch sử Safari, hoặc mở link từ một máy khác, rồi nhập đúng PIN: vẫn thấy đúng dữ liệu đó. |
| AC-23 | Tab Nhập hàng có nút tròn ＋. Bấm vào, chọn món "Dừa", nhập số lượng 10 trái, đơn giá 12.000 đ, rồi Xác nhận. Kết quả: kho Dừa tăng 10, có lần nhập mang nhãn "Nhập tay", và có khoản chi "Nhập hàng" 120.000 đ trong ngày. |
| AC-22 | Đổi PIN trong Cài đặt: phải nhập PIN cũ đúng mới đổi được. Sau khi đổi, PIN cũ không vào được nữa. Sai 5 lần liên tiếp thì màn PIN bị khoá 30 giây. |
| AC-21 | Đổi mức đỏ hoặc cam của một món, hệ số cam, số ngày N, ngưỡng lệch doanh thu trong Cài đặt thì màu cảnh báo và cảnh báo lệch cập nhật ngay theo giá trị mới. Sửa ngưỡng hàng loạt theo nhóm thì áp dụng cho mọi món trong nhóm. |
| AC-20 | Chạy trên Firebase gói Spark, không gắn thẻ. Có link web công khai, mở được trên iPhone 12. |

## 13. Những phần để người xây tự quyết

Thư viện biểu đồ, cấu trúc thư mục, tên collection trên Firestore, câu lệnh gửi cho Gemini (prompt), model Gemini cụ thể (ưu tiên bản Flash rẻ, đọc ảnh tốt), và cách ghép tên đọc được với món trong kho (khớp mờ, có kết hợp gợi ý của AI). Mọi lựa chọn đều phải giữ đúng các tiêu chí nghiệm thu ở trên.

## 14. Các quyết định do Claude đề xuất (chủ dự án kiểm tra lại)

- Thu chỉ gồm tiền mặt + chuyển khoản. Không có mục "tiền tại quầy" riêng, vì tiền tại quầy đã nằm trong tiền mặt.
- Danh sách loại chi ở mục 7.4.
- Các giá trị mặc định của ngưỡng (người dùng đổi được): hệ số cam 1,5; còn đủ ≤ 2 ngày; tính trung bình bán trên 14 ngày; cảnh báo lệch doanh thu 15%.
- Giữ toàn bộ dữ liệu, dashboard hiển thị 12 tháng.
- PIN 4 số nhập một lần trên mỗi máy (chủ dự án yêu cầu PIN 4 số). Claude đề xuất: nhớ phiên lâu dài, khoá màn PIN 30 giây sau 5 lần sai, có "Khoá máy này" và "Đổi PIN".
- Giao diện sáng: chủ dự án đã đồng ý.
