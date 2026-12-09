# Sổ Quán 007 (quán Cà Phê 007) — Đặc tả (Spec) v1.10

> Trạng thái: **đã duyệt v1.4; v1.5 thêm Sổ nợ; v1.6 màn hình chính "nói để ghi" cho mẹ; v1.7 màn hình chính là xe cà phê 3D (05/12/2026); v1.8 xe đen–vàng có logo quán, ghi sổ ngay trong bảng trên xe; v1.9 bỏ thanh tab, Tổng quan là màn biểu đồ tuần/tháng, Kho mở theo danh mục; v1.10 chỉ ba màu trắng – đen – vàng gold (06/12/2026)** · Ngày: 05/12/2026 · Chủ dự án: Vector · Repo: `VectorNguyen/coffee-shop-ledger` (public)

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
| **Firebase**: React/Vite + Tailwind; Firestore, Hosting, Anonymous Auth chạy ngầm; Firebase AI Logic (Gemini) gọi từ trình duyệt, có App Check bảo vệ | Miễn phí, không cần tự viết server, đủ cho một quán. Key Gemini do project Firebase quản lý. Phụ thuộc hạn mức miễn phí của Gemini | **Đã chọn** |
| Cloudflare Pages + Workers + D1 + R2 | Miễn phí, được dùng cho mục đích thương mại, nhưng phải tự viết API | Bỏ: thừa khi đã không lưu ảnh |
| Vercel + Neon + Blob | Quen tay từ dự án Tagalong, nhưng gói Hobby của Vercel chỉ cho dùng phi thương mại | Bỏ |
| Lưu trong trình duyệt (localStorage) | Không cần backend, nhưng Safari xoá dữ liệu sau 7 ngày không mở trang, dữ liệu chỉ nằm trên một máy | Bỏ |
| Chatbot | Không cần cho các thao tác cố định, dễ trả lời sai số liệu | Bỏ |

## 6. Điều hướng

Có **5 tab** ở thanh dưới cùng (v1.5 thêm tab Sổ nợ, chủ dự án chọn tab riêng thay vì đặt trong tab Tiền). Mỗi tab làm một việc, không gộp chức năng:

| Tab | Nội dung |
|---|---|
| 📊 **Tổng quan** | Chỉ có dashboard |
| 💵 **Tiền** | Nhập tiền theo ngày, xem sổ thu chi |
| 📦 **Kho** | Danh sách tồn kho, đếm kho, quản lý món |
| 📷 **Nhập hàng** | Chụp hoá đơn → soát lại → xác nhận; lịch sử các lần nhập |
| 📒 **Sổ nợ** | Khách mua thiếu: ai nợ bao nhiêu, mua gì, trả lúc nào (mục 8.6) |

Mở link là vào thẳng tab **Tổng quan**, không có mật khẩu hay PIN (mục 10). Biểu tượng ⚙️ ở góc trên bên phải của mọi tab mở màn **Cài đặt** (mục 8.5).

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
- **Thu** = tiền mặt + chuyển khoản **+ bán thiếu trong ngày − tiền khách trả nợ nhận trong ngày** (v1.5, mục 8.6). **Chi** = tổng các khoản chi. **Lời** = Thu − Chi.
- Tiền mặt và chuyển khoản là số mẹ đếm thực tế trong két / xem trong tài khoản, đã gồm cả tiền khách trả nợ. App tự trừ phần trả nợ để một khoản bán không bị tính hai lần.

### 7.6 Sổ nợ (`debtor`, `debt`) — v1.5
- **Người nợ** (`debtor`): tên (ví dụ "Chú Ba xe ôm"), số điện thoại (tuỳ chọn), ghi chú, **số đang nợ** (tự tính), ẩn.
- **Dòng nợ** (`debt`): người nợ, ngày, loại **bán thiếu** hoặc **trả tiền**, số tiền (số nguyên VND > 0), mua gì (chữ tự do, tuỳ chọn), cách trả (tiền mặt / chuyển khoản, chỉ với dòng trả tiền).
- Một người có nhiều dòng qua nhiều ngày. Số đang nợ = tổng bán thiếu − tổng đã trả. Trả một phần được.
- Không trừ kho: bán thiếu chỉ là ghi tiền, số đã bán vẫn tính từ đếm kho.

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
- Bấm vào thì mở màn **"Nhập hàng không hoá đơn"**. Màn này chỉ hỏi những gì người mua biết:
  - Ngày (mặc định là hôm nay), nơi mua (không bắt buộc).
  - Các dòng, mỗi dòng có **món** (chọn từ kho, có ô tìm nhanh, hoặc "＋ Món mới"), **số lượng** và **đơn vị**. **Không hỏi đơn giá từng món.**
  - Nút "＋ Thêm dòng".
  - Một ô **Tổng tiền cả đơn**, ô lớn, bàn phím số.
- Bấm **Xác nhận** thì:
  - kho cộng số lượng từng món (có quy đổi nếu chọn đơn vị theo quy cách nhập);
  - lưu lần nhập với nguồn = "nhập tay", gồm các dòng và tổng tiền;
  - tạo một khoản chi "Nhập hàng" bằng tổng tiền;
  - **không** cập nhật "giá nhập gần nhất" của từng món, vì đơn không có giá từng món.
- Trong lịch sử, lần nhập tay có nhãn "Nhập tay".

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

### 8.6 Sổ nợ (tab Sổ nợ) — v1.5
- Đầu màn: **Tổng khách đang nợ**. Danh sách người đang nợ, nợ nhiều nhất lên trước, mỗi dòng có tên, số nợ, lần mua thiếu gần nhất. Người đã trả hết gom vào mục "Đã trả hết".
- Nút **Ghi bán thiếu**: chọn người (hoặc gõ tên mới để tạo luôn), mua gì, bao nhiêu tiền, ngày (mặc định hôm nay). Lưu xong số nợ của người đó tăng ngay.
- Bấm vào một người: số đang nợ thật to, lịch sử theo ngày (mua gì, bao nhiêu; trả bao nhiêu), hai nút **Ghi bán thiếu** và **Trả tiền** (mặc định điền số đang nợ, sửa được để trả một phần, chọn tiền mặt / chuyển khoản).
- Ghi nhầm thì xoá được dòng đó (có hỏi lại); số nợ và Thu của ngày đó tự cập nhật.
- Tab Tiền: dưới Thu hiện thêm dòng "gồm bán thiếu +… · trừ trả nợ −…" khi ngày đó có.

### 8.7 Màn hình chính cho mẹ: nói để ghi — v1.6
**Lý do:** mẹ dùng thử bản v1.5 và thấy nhiều thao tác, ngại nhập liệu. Chủ dự án chọn: **màn hình mẹ thấy khi mở app là một nút micro lớn**; các tab hiện có thành khu "Quản lý" cho người con.

- Mở link → màn hình **Nói để ghi**: ngày hôm nay, một nút micro tròn rất lớn, các số của hôm nay (Thu, Chi, Lời, khách đang nợ, số món sắp hết), vài câu nói mẫu. Không có thanh tab. Dưới cùng có liên kết nhỏ **Quản lý ›** mở khu quản lý (5 tab như v1.5, tab Tổng quan chuyển sang `/tong-quan`).
- **Bấm một lần để nói, bấm lần nữa để dừng** (dễ hơn giữ nút với người lớn tuổi); tự dừng sau 30 giây; có đồng hồ đếm.
- Đoạn ghi âm được gửi cho Gemini qua Firebase AI Logic kèm danh sách món, loại chi, tên người nợ. **Không lưu ghi âm** ở đâu cả (giống ảnh hoá đơn).
- Một câu nói có thể gồm nhiều việc. Các việc hiểu được:
  - **Tiền hôm nay**: "tiền mặt một triệu sáu, chuyển khoản tám trăm" → **thay** số tiền mặt / chuyển khoản của hôm nay (thẻ xác nhận hiện số cũ → số mới).
  - **Khoản chi**: "mua đá ba chục nghìn" → thêm một khoản chi.
  - **Nhập hàng**: "nhập 5 bịch bánh bao trứng muối, 20 trái dừa, hết 320 nghìn" → như nhập không hoá đơn (số lượng + tổng tiền, quy đổi bịch → cái).
  - **Đếm kho**: "còn 3 bánh bao trứng muối, 10 trái cam" → ghi số đếm cho đúng những món được nói.
  - **Bán thiếu / trả nợ**: "chú Ba nợ 25 nghìn, 2 cà phê" · "cô Tư trả 50 nghìn".
- Trước khi lưu luôn có **thẻ xác nhận**: câu AI nghe được, từng việc bằng chữ dễ đọc, các chỗ chưa chắc. Nút **Đúng rồi, lưu** · **Nói lại** · **Huỷ**. Một lần bấm lưu tất cả; bấm hai lần không ghi trùng.
- Tên món không khớp kho → dòng đó được báo "chưa có trong kho" và **không lưu** (người con thêm món ở khu Quản lý). Không hiểu gì → "Chưa nghe rõ, mẹ nói lại nhé".
- Micro bị chặn → hướng dẫn bật lại quyền micro cho Safari.
- (v1.7) Màn hình này chuyển sang `/noi`. Nút micro và thẻ xác nhận giữ nguyên, và được dùng lại trong các bảng của xe cà phê (mục 8.8).

### 8.8 Màn hình chính: xe cà phê 3D — v1.7
**Lý do:** chủ dự án thấy màn nút bấm nhàm, muốn mở app là thấy chiếc xe cà phê của quán và **bấm thẳng vào đồ vật** để làm việc, trực quan và hấp dẫn hơn cho mẹ. Bản xem thử đã được chủ dự án duyệt (05/12/2026).

- Mở link (`/`) → cảnh 3D chiếc xe cà phê "Cà Phê 007": mái sọc nâu–kem, bảng hiệu, máy pha, ly cà phê bốc khói, **hũ tiền** trên bàn, **thùng gỗ trái cây** (cam, chanh dây, chanh) và **chùm dừa** dưới đất. Không có thanh tab, không có lưới nút.
- Ba vùng chạm, mỗi vùng có nhãn chữ nổi cạnh đồ vật (lần đầu hiện chữ, sau lần chạm đầu thu lại thành chấm nhấp nháy). Nhãn cũng là nút bấm thật (≥ 44 px) để dùng được bằng bàn phím và trình đọc màn hình:
  - **Chiếc xe / bảng hiệu → Tổng quan**: Lời hôm nay, Thu, Chi, khách đang nợ, các món sắp hết; nút "Xem tổng quan đầy đủ" mở `/tong-quan`.
  - **Thùng trái cây / chùm dừa → Kho**: nút tròn lớn hình **bàn tay "Nhập bằng tay"** mở màn nhập không hoá đơn (mục 8.1b: các dòng món + số lượng, nút ＋ Thêm dòng, tổng tiền); dưới đó hai nút tròn nhỏ **Chụp hoá đơn** (mở camera → AI đọc → màn soát lại, mục 8.1) và **Nói** (luồng nói để ghi, mục 8.7); danh sách tồn kho (đỏ trước); nút "Mở kho đầy đủ".
  - **Hũ tiền trên bàn → Tiền & Sổ nợ**: nút **Nói để ghi**; tiền mặt và chuyển khoản hôm nay, nút "Ghi tiền hôm nay" mở `/tien`; tổng khách nợ, vài người nợ nhiều nhất, nút "Mở sổ nợ" mở `/no`.
- Chạm vào một vùng: camera lia lại gần đồ vật đó, bảng trượt từ dưới lên (cao tối đa khoảng 2/3 màn hình) và đồ vật vẫn thấy ở phía trên. Hũ tiền mở nắp, thùng trái cây nảy nhẹ. Chạm chỗ trống hoặc nút X để đóng.
- Số trái cây trong thùng và số trái trong chùm dừa **đi theo tồn kho thật** của món có tên tương ứng (cam, chanh dây, chanh, dừa); không có món đó thì thùng hiện đầy.
- Kéo ngang để xoay xe một chút, thả ra xe tự quay về. Tắt chuyển động khi máy bật "Giảm chuyển động".
- Máy không chạy được 3D (không có WebGL, hoặc tải mô hình lỗi) → vẫn hiện ba nút lớn Tổng quan / Kho / Tiền & Sổ nợ mở đúng các bảng trên. Mô hình 3D tải riêng (tách gói), không làm chậm các màn khác.

### 8.9 Xe đen–vàng, logo quán, ghi sổ ngay trên xe — v1.8
**Lý do:** chủ dự án muốn xe mang logo thật của quán (huy hiệu tròn vàng trên nền đen "Café La Pavoni 007") và tông **đen – vàng gold**; việc hằng ngày làm luôn trong bảng bật lên trên xe, không nhảy sang màn cũ.

- **Màu và logo:** thân xe, mái sọc, bảng hiệu đen bóng viền vàng gold; cột, vành bánh, nắp hũ tiền vàng gold. Logo quán là **biển tròn trên nóc** và in trên **mặt trước thân xe**. Nền màn hình chính tối, ánh vàng; các bảng bật lên vẫn nền sáng, chữ đen để dễ đọc (AC-03 giữ nguyên).
- **Bảng Kho** làm hết việc nhập ngay trong bảng:
  - Nút bàn tay **Nhập bằng tay** mở phiếu nhập trong bảng (các dòng món + số lượng, nút **＋ Thêm dòng**, chọn món hoặc tạo món mới, tổng tiền cả đơn) — đúng luật mục 8.1b.
  - **Chụp hoá đơn** → AI đọc → phần **soát lại hiện trong bảng** (đúng luật mục 8.1) → Xác nhận → kho cộng, có thông báo, quay về bảng Kho.
  - **Nói**: luồng mục 8.7.
- **Bảng Tiền & Sổ nợ** có hai thẻ:
  - **Tiền hôm nay**: ô tiền mặt, chuyển khoản, danh sách khoản chi (thêm / sửa / xoá), Thu–Chi–Lời cập nhật ngay; tự lưu như tab Tiền (mục 8.3).
  - **Sổ nợ**: tổng khách nợ, danh sách người đang nợ; chạm một người → **Bán thiếu thêm** / **Trả tiền**; nút **Ghi bán thiếu** cho người mới (đúng luật mục 8.6).
  - Nút **Nói để ghi** ở đầu bảng.
- **Màn đầy đủ chỉ còn cho chi tiết và quản lý:** "Mở kho đầy đủ" (thêm/sửa món, đếm kho) và khu **Quản lý** 5 tab ở góc trên. Các bảng không còn nút dẫn sang màn nhập không hoá đơn, màn soát hoá đơn hay tab Tiền.

### 8.10 Màn riêng, không còn thanh tab — v1.9
**Lý do:** chủ dự án muốn từ xe bấm vào Tổng quan hay chi tiết kho thì chỉ mở đúng màn đó, không dùng chung khung cũ có thanh 5 tab ở dưới.

- **Bỏ thanh 5 tab.** Mọi màn đầy đủ đứng riêng, góc trên trái có nút **‹** về xe (màn con như Đếm kho thì lùi một bước; mở thẳng bằng link thì về xe). Bánh răng **Cài đặt** ở góc trên phải của Tổng quan, Kho và màn xe.
- **Tổng quan = màn biểu đồ**, mở từ bảng Tổng quan trên xe ("Xem biểu đồ tuần, tháng"):
  - Chỉ hai chế độ **Tuần** (mặc định) và **Tháng**, nút ‹ › để lùi / tới kỳ.
  - Thẻ Thu, Chi, Lời so với kỳ trước; biểu đồ **Thu – Chi – Lời theo ngày** (cột thu, cột chi, đường lời); **tiền mặt / chuyển khoản theo ngày**; tháng thêm **thu cộng dồn so với tháng trước**; **chi vào đâu** (thanh ngang); **thu – chi – lời 6 tháng**; **ước tính bán ra** (thanh ngang).
  - Không còn ô "Sắp hết hàng" (thuộc Kho). Chưa ghi tiền hôm nay → "Ghi ngay" mở thẳng bảng Tiền trên xe.
- **Kho = các danh mục**, mở từ bảng Kho trên xe ("Xem kho theo danh mục"):
  - Màn đầu chỉ là lưới danh mục: tên, số món, số món sắp hết / nên nhập (hoặc "Đủ hàng"); nút Đếm kho, Thêm món.
  - Chạm một danh mục → danh sách món của danh mục đó (đỏ trước), sửa món, thêm món vào danh mục; ‹ quay về các danh mục.
- Các màn cũ (Tiền, Nhập hàng, Sổ nợ, Nói để ghi) không còn lối vào từ giao diện; việc hằng ngày làm trên xe (mục 8.9).

### 8.11 Ba màu trắng – đen – vàng gold — v1.10
**Lý do:** chủ dự án muốn cả giao diện theo đúng màu logo, không còn khung nâu, kem, xanh.

- **Nền và khung:** nền trắng xám rất nhạt, thẻ và bảng trắng, viền xám nhạt. Điểm nhấn, chữ liên kết, biểu tượng: đen. Nền nhấn nhẹ (dải "Chưa ghi tiền", ô "Nói để ghi", ô đang chọn): vàng nhạt.
- **Nút:** nút chính đen chữ vàng; nút phụ trắng viền vàng; ô đang chọn (thẻ, tab) đen chữ vàng.
- **Con số chính:** "Lời" là thẻ đen, số vàng (âm thì đỏ nhạt).
- **Biểu đồ:** Thu vàng, Chi xám tro, Lời đường đen; Tiền mặt đen, Chuyển khoản vàng; tháng này vàng, tháng trước xám đứt nét.
- **Màn xe:** nền đen trung tính; tiền trong hũ tông vàng – kem.
- **Ngoại lệ — trạng thái:** đỏ / cam / xanh lá chỉ dùng cho trạng thái: Sắp hết, Nên nhập, Đủ, lỗi, cảnh báo AI chưa chắc, "Đã lưu", số âm.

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

## 10. Truy cập và bảo mật: không mật khẩu (phương án C, chủ dự án đã chốt)

- **Không có PIN, mật khẩu hay đăng nhập.** Mở link là dùng được ngay, trên bất kỳ máy nào.
- Ở chế độ ngầm, app dùng **Firebase Anonymous Auth**. Người dùng không thấy bước này. Mục đích là để Rules chỉ chấp nhận request có `request.auth != null`.
- **App Check** (reCAPTCHA Enterprise) được bật cho Firestore và Firebase AI Logic. Chỉ trang web của app mới đọc, ghi dữ liệu và gọi được Gemini. Script hay công cụ bên ngoài bị chặn, nên không ai dùng ké được hạn mức Gemini.
- **Firestore Rules:** chỉ cho phép ghi đúng collection của app, đúng kiểu dữ liệu (số tiền là số nguyên ≥ 0, số lượng ≥ 0), và có giới hạn độ dài chuỗi.
- **Rủi ro đã chấp nhận:** ai có link đều xem và sửa được doanh thu và kho của quán. Cách giảm rủi ro:
  - dùng link khó đoán (tên project Firebase có hậu tố ngẫu nhiên);
  - không đăng link lên mạng;
  - chặn công cụ tìm kiếm bằng `noindex` và `robots.txt`.
- **Có thể thêm sau** (ngoài phạm vi v1): PIN 4 số nhập một lần trên mỗi máy, hoặc Face ID bằng passkey.

## 11. Giao diện

- Thiết kế bằng **Google Stitch** rồi đưa sang **Figma** ở Phase 2. Khung chuẩn 390 × 844. đã chốt giao diện **sáng**.
- Chữ nội dung ≥ 16 px. Vùng chạm ≥ 44 × 44 px. Độ tương phản chữ ≥ 4.5:1.
- Mỗi màn có đủ 5 trạng thái: mặc định, đang tải (skeleton), trống, lỗi, hover/focus.
- Bàn phím số tự bật khi nhập tiền và số lượng. Số tiền được tự thêm dấu chấm phân cách hàng nghìn khi đang gõ.

## 12. Tiêu chí nghiệm thu

| ID | Tiêu chí |
|---|---|
| AC-01 (v1.5) | Mở link trên iPhone 12 thì vào thẳng tab Tổng quan. Không có màn mật khẩu, PIN hay đăng nhập. |
| AC-02 | Có thanh 5 tab Tổng quan / Tiền / Kho / Nhập hàng / Sổ nợ. Mỗi tab chỉ hiện chức năng của tab đó. _(v1.9: thay bằng AC-42, không còn thanh tab)_ |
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
| AC-18 | Gọi Firestore hoặc Gemini mà không có App Check token hợp lệ (script ngoài) thì bị từ chối. Ghi dữ liệu sai kiểu (số tiền âm, số lượng không phải số) thì bị Rules từ chối (có test bằng Emulator). |
| AC-19 | Xoá lịch sử Safari rồi mở lại link, hoặc mở link từ một máy khác: vẫn thấy đúng dữ liệu đó. |
| AC-23 | Bấm nút tròn ＋ ở tab Nhập hàng, thêm hai dòng "Dừa 10 trái" và "Cam 20 trái", nhập tổng tiền 320.000 đ rồi Xác nhận. Kết quả: kho Dừa +10, Cam +20; có lần nhập nhãn "Nhập tay" và khoản chi "Nhập hàng" 320.000 đ trong ngày; giá nhập gần nhất của Dừa và Cam không đổi. Màn này không có ô đơn giá. |
| AC-21 | Đổi mức đỏ hoặc cam của một món, hệ số cam, số ngày N, ngưỡng lệch doanh thu trong Cài đặt thì màu cảnh báo và cảnh báo lệch cập nhật ngay theo giá trị mới. Sửa ngưỡng hàng loạt theo nhóm thì áp dụng cho mọi món trong nhóm. |
| AC-24 | Ghi bán thiếu cho "Chú Ba" 25.000 đ (2 cà phê) hôm nay và 40.000 đ hôm sau → Sổ nợ hiện Chú Ba nợ 65.000 đ với 2 dòng ở 2 ngày; Thu của mỗi ngày tăng đúng số bán thiếu ngày đó. |
| AC-25 | Chú Ba trả 50.000 đ tiền mặt → còn nợ 15.000 đ. Thu của ngày nhận tiền bị trừ 50.000 đ (vì mẹ đã ghi số tiền mặt đếm trong két, gồm cả 50.000 đ đó), nên khoản bán không bị tính hai lần. |
| AC-26 | Bấm Lưu hai lần khi mạng chậm chỉ ghi một dòng nợ. Xoá một dòng ghi nhầm thì số nợ và Thu của ngày đó trở lại như trước. |
| AC-27 (v1.7) | Mở `/noi` → màn hình **Nói để ghi** với nút micro lớn (≥ 120 px) và số hôm nay; không có thanh tab; "Quản lý ›" mở khu 5 tab, tab đầu ở `/tong-quan`. |
| AC-28 | Nói "tiền mặt một triệu sáu, chuyển khoản tám trăm, mua đá ba chục nghìn" → thẻ xác nhận: tiền mặt 1.600.000 đ, chuyển khoản 800.000 đ, chi 30.000 đ → Đúng rồi → tab Tiền hôm nay đúng các số đó. |
| AC-29 | Nói "nhập 5 bịch bánh bao trứng muối, hết 180 nghìn" → thẻ hiện "5 bịch × 4 = +20 cái", tổng 180.000 đ → lưu → kho +20, có khoản chi Nhập hàng 180.000 đ, lịch sử ghi "Bằng giọng nói". |
| AC-30 | Nói "còn 3 bánh bao trứng muối" → lưu → tồn = 3, có một lần đếm; món không được nói không đổi. |
| AC-31 | Nói "chú Ba nợ 25 nghìn" → Sổ nợ của Chú Ba +25.000 đ (tạo người mới nếu chưa có). Món hoặc câu không hiểu → không lưu gì, có lời nhắc nói lại. Ghi âm không được lưu. |
| AC-32 | Mở link (`/`) trên iPhone 12 → thấy cảnh xe cà phê 3D và ba nhãn Tổng quan / Kho / Tiền & Sổ nợ; không có thanh tab, không có màn mật khẩu. |
| AC-33 | Chạm xe (hoặc nhãn Tổng quan) → bảng Tổng quan hiện Lời, Thu, Chi hôm nay khớp tab Tiền, tổng khách nợ khớp Sổ nợ, các món sắp hết; "Xem tổng quan đầy đủ" mở `/tong-quan`. |
| AC-34 | Chạm thùng trái cây (hoặc nhãn Kho) → bảng Kho có nút bàn tay "Nhập bằng tay" mở màn nhập không hoá đơn (có nút ＋ Thêm dòng), nút "Chụp hoá đơn" mở camera/chọn ảnh rồi đi tới màn soát lại, nút "Nói" chạy luồng nói để ghi; danh sách tồn kho đỏ trước. |
| AC-35 | Chạm hũ tiền (hoặc nhãn Tiền & Sổ nợ) → bảng có Nói để ghi, tiền mặt / chuyển khoản hôm nay và nút mở `/tien`, tổng khách nợ và nút mở `/no`. |
| AC-36 | Số trái trong thùng cam đi theo tồn kho món "Cam": tồn thấp thì thùng gần trống, nhập thêm thì đầy lên. |
| AC-37 | Không có WebGL → vẫn có ba nút lớn mở đúng ba bảng. Mã 3D nằm ở gói tải riêng, không có trong gói chính. |
| AC-38 | Xe tông đen – vàng gold; logo quán ở biển tròn trên nóc và mặt trước thân xe; bảng bật lên vẫn nền sáng, chữ ≥ 16 px. |
| AC-39 | Bảng Kho: Nhập bằng tay (＋ Thêm dòng, tổng tiền) và soát hoá đơn sau khi chụp đều nằm trong bảng; Xác nhận → kho cộng và khoản chi "Nhập hàng" như mục 8.1/8.1b, không rời màn xe. |
| AC-40 | Bảng Tiền & Sổ nợ: sửa tiền mặt / chuyển khoản / khoản chi hôm nay ngay trong bảng và được lưu; ghi bán thiếu, trả tiền ngay trong bảng; số khớp tab Tiền và Sổ nợ. |
| AC-41 | Các bảng trên xe không có nút dẫn sang màn nhập không hoá đơn, soát hoá đơn hay tab Tiền; chỉ còn "Mở kho đầy đủ" và "Quản lý". |
| AC-42 | Tổng quan và Kho mở thành màn riêng, không có thanh tab; nút ‹ về xe; màn con lùi một bước, mở thẳng bằng link thì về xe. |
| AC-43 | Tổng quan chỉ có Tuần / Tháng (mặc định Tuần); có biểu đồ Thu – Chi – Lời theo ngày, tiền mặt / chuyển khoản theo ngày, chi theo loại, 6 tháng; tháng có thu cộng dồn; không có NaN. |
| AC-44 | Kho mở ra lưới danh mục (số món, số sắp hết / nên nhập); chạm danh mục mới thấy các món, đỏ trước; ‹ về lại danh mục. |
| AC-45 | Giao diện chỉ dùng trắng, đen, vàng gold; đỏ / cam / xanh lá chỉ xuất hiện ở trạng thái (Sắp hết, Nên nhập, Đủ, lỗi, cảnh báo, Đã lưu, số âm). |
| AC-20 | Chạy trên Firebase gói Spark, không gắn thẻ. Có link web công khai, mở được trên iPhone 12. |

## 13. Những phần để người xây tự quyết

Thư viện biểu đồ, cấu trúc thư mục, tên collection trên Firestore, câu lệnh gửi cho Gemini (prompt), model Gemini cụ thể (ưu tiên bản Flash rẻ, đọc ảnh tốt), và cách ghép tên đọc được với món trong kho (khớp mờ, có kết hợp gợi ý của AI). Mọi lựa chọn đều phải giữ đúng các tiêu chí nghiệm thu ở trên.

## 14. Các quyết định do Claude đề xuất (chủ dự án kiểm tra lại)

- Thu gồm tiền mặt + chuyển khoản (+ bán thiếu − tiền trả nợ, từ v1.5). Không có mục "tiền tại quầy" riêng, vì tiền tại quầy đã nằm trong tiền mặt.
- Màn hình nói để ghi (v1.6): thay giao diện mẹ thấy (chủ dự án chọn); luôn có thẻ xác nhận trước khi lưu.
- Xe cà phê 3D (v1.7): thay màn hình chính (chủ dự án chọn sau khi xem bản thử). v1.8: việc nhập hằng ngày chuyển hẳn vào các bảng trên xe; form nhập tay, soát hoá đơn và sổ tiền một ngày được tách thành component dùng chung giữa bảng và màn đầy đủ, không viết lại logic. Các bảng trên xe là lối tắt: việc nhập chi tiết vẫn dùng các màn đã có (Nhập không hoá đơn, Soát hoá đơn, Tiền, Sổ nợ) để không viết lại logic đã có test. Dựng mô hình bằng Three.js thuần bằng code (không dùng file .glb), tách gói tải riêng.
- Sổ nợ (v1.5): app tự trừ tiền trả nợ khỏi Thu ngày nhận (chủ dự án chọn); đặt ở tab thứ 5 (chủ dự án chọn).
- Danh sách loại chi ở mục 7.4.
- Các giá trị mặc định của ngưỡng (người dùng đổi được): hệ số cam 1,5; còn đủ ≤ 2 ngày; tính trung bình bán trên 14 ngày; cảnh báo lệch doanh thu 15%.
- Giữ toàn bộ dữ liệu, dashboard hiển thị 12 tháng.
- Không có mật khẩu (phương án C, chủ dự án chốt). Bảo vệ ngầm bằng Anonymous Auth, App Check và Rules kiểm tra kiểu dữ liệu, chấp nhận rủi ro ai có link đều dùng được.
- Giao diện sáng: chủ dự án đã đồng ý.
