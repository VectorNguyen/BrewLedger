<div align="center">

<img src="public/logo.png" width="140" height="140" alt="Logo Sổ Quán 007" />

# Sổ Quán 007

**Một sản phẩm thật được xây theo Spec-Driven Development (SDD): người đóng vai Orchestrator, AI thực thi từng Issue trong một phiên sạch.**

*Spec và plan là bản đồ tổng. Skill là luật cho từng bước. Bằng chứng là điều kiện để đi tiếp.*

[![CI](https://github.com/VectorNguyen/Local-cafe-007/actions/workflows/ci.yml/badge.svg)](https://github.com/VectorNguyen/Local-cafe-007/actions/workflows/ci.yml)

[Ứng dụng thực tế](https://cafe-007-46b30.web.app) · [Quy trình](docs/sdlc-workflow.md) · [Spec (v1.10)](docs/spec.md) · [Plan](docs/plan.md) · [Design system](docs/design-system.md) · [Nghiệm thu](docs/verification.md)

</div>

---

## Ý tưởng chính

Khi để AI viết code trong một cuộc chat dài, có ba thứ sớm muộn sẽ hỏng: AI **quên quyết định cũ**, **tự lấp chỗ trống bằng phỏng đoán**, và **báo xong khi chưa chạy thử**. Viết prompt hay hơn không chữa được ba bệnh này. Cách chữa là đổi vai.

Trong dự án này mình không "chat với AI để làm app". Mình đóng vai **Orchestrator**:

1. Giữ **bản đồ tổng** trên ổ cứng: [`docs/spec.md`](docs/spec.md) (làm *gì*, *vì sao*, nghiệm thu bằng gì) và [`docs/plan.md`](docs/plan.md) (làm *thế nào*, chia thành task có giao diện rõ ràng).
2. Cắt bản đồ thành **Issue tự đủ ngữ cảnh**, mỗi Issue trỏ về đúng mục spec, mục plan và mã nghiệm thu `AC-xx` của nó.
3. Mở **một phiên chat sạch cho mỗi Issue**, giao kèm đúng skill cho loại việc đó. AI không cần nhớ gì ngoài những gì nằm trong file.
4. Chỉ cho đi tiếp khi có **bằng chứng**: CI xanh, test cụ thể cho từng AC, ảnh chụp màn hình thật ở kích thước iPhone (`390 × 844`).

Thứ repo này muốn cho thấy không chỉ là một ứng dụng chạy được, mà là **cách điều phối để AI tạo ra và tiến hoá sản phẩm một cách có kiểm soát** qua 10 phiên bản spec (`v1.2 → v1.10`).

---

## Sản phẩm hiện tại (v1.10)

**Sổ Quán 007** là sổ ghi chép chạy trên Safari của iPhone 12 cho quán cà phê của mẹ mình. Bản hiện tại (`v1.10`) thống nhất đúng **ba màu thương hiệu trắng – đen – vàng gold** (`AC-45`), màu trạng thái đỏ / cam / xanh lá chỉ dùng riêng cho nhãn tồn kho (*Sắp hết / Nên nhập / Đủ*).

Mở app là thấy **chiếc xe cà phê 3D tông đen – vàng gold mang logo quán** (`CAFÉ LA PAVONI 007`), không mật khẩu, không thanh tab 5 nút rối mắt. Mẹ chạm trực tiếp vào đồ vật trên xe để ghi sổ ngay trong bảng bật lên:

| Chạm vào | Mở ra ngay trên xe |
|---|---|
| **Chiếc xe** | **Tổng quan hôm nay**: thẻ đen chữ vàng gold *Lời hôm nay*, tổng Thu · Chi · Khách nợ, danh sách món sắp hết |
| **Thùng trái cây / chùm dừa** | **Kho**: 3 nút tròn đen – vàng gồm *Nhập bằng tay* (phiếu nhập `＋ Thêm dòng` ngay trong bảng), *Chụp hoá đơn* (AI đọc → soát lại ngay trong bảng), *Nói*; danh sách tồn kho xếp món đỏ lên đầu. Số trái cây trong thùng 3D thay đổi theo tồn kho thật |
| **Hũ tiền trên bàn** | **Tiền & Sổ nợ**: nút *Nói để ghi*; chuyển nhanh giữa *Tiền hôm nay* (sửa tiền mặt, chuyển khoản, thêm khoản chi tại chỗ, tự lưu) và *Sổ nợ* (ghi bán thiếu, trả tiền ngay trong bảng) |

Ngoài xe 3D là ba màn riêng gọn gàng (không thanh tab, chạm `‹` để quay lại xe):

- **Tổng quan (`/tong-quan`)**: chuyển `Tuần / Tháng`, biểu đồ cột Thu (vàng) – Chi (xám) – đường Lời (đen, bỏ trống ngày chưa ghi thay vì tụt về 0), so sánh 6 tháng và ước tính bán ra.
- **Kho theo danh mục (`/kho`)**: lưới danh mục (*Cà phê, Nước ép, Trái cây, Bánh bao, Khác*) kèm số món sắp hết; chạm danh mục mới hiện danh sách món và nút **Đếm kho** (`/kho/dem`).
- **Nói để ghi (`/noi`)**: một câu nói tự nhiên như *"tiền mặt một triệu sáu, nhập 5 bịch bánh bao, chú Ba nợ 25 nghìn"* được AI tách thành từng dòng việc và luôn hiện thẻ **"Mẹ xem lại giúp con"** để xác nhận trước khi lưu.

<div align="center">
<table>
  <tr>
    <td align="center"><img src="docs/screenshots/xe-cafe.png" width="190" alt="Màn hình chính: xe cà phê 3D đen - vàng gold" /><br/><sub><b>Xe cà phê 3D (/)</b></sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-tong-quan.png" width="190" alt="Chạm xe: bảng Tổng quan hôm nay" /><br/><sub><b>Chạm xe → Tổng quan</b></sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-kho.png" width="190" alt="Chạm thùng trái cây: bảng Kho" /><br/><sub><b>Chạm thùng → Kho</b></sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-tien.png" width="190" alt="Chạm hũ tiền: bảng Tiền và Sổ nợ" /><br/><sub><b>Chạm hũ tiền → Tiền & Sổ nợ</b></sub></td>
  </tr>
</table>
</div>

---

## Mô hình vận hành

```mermaid
flowchart TB
  subgraph O["👤 Orchestrator (người)"]
    MAP[("Bản đồ tổng<br/>spec.md · plan.md<br/>design-system.md")]
    GATE{"Cổng duyệt<br/>đủ bằng chứng?"}
  end
  MAP -- "cắt thành Issue<br/>(AC + mục plan + file)" --> ISSUE["Issue #N<br/>tự đủ ngữ cảnh"]
  ISSUE -- "mở phiên chat sạch<br/>+ prompt chuẩn + skill" --> S["🤖 Phiên AI cho Issue #N<br/>ponytail · TDD · verification"]
  S -- "nhánh + PR<br/>test, CI, ảnh chụp" --> GATE
  GATE -- "đạt → merge,<br/>đóng Issue" --> MAP
  GATE -- "chưa đạt" --> S
  NEW["Yêu cầu mới /<br/>phản hồi từ mẹ"] -- "brainstorming<br/>→ spec v+1" --> MAP
```

Ba luật giữ cho mô hình này chạy ổn định qua mọi vòng thay đổi:

| Luật | Vì sao |
|---|---|
| **Bản đồ đổi trước, code đổi sau.** Mọi thay đổi đều đi vào `spec.md` thành phiên bản mới, rồi `plan.md` thêm task, rồi mới có Issue và code. | Phiên AI sau đọc file, không đọc lịch sử chat. Quyết định nào không nằm trong file thì coi như chưa tồn tại. |
| **Một Issue, một phiên sạch, một PR.** | Ngữ cảnh luôn gọn; AI không mang theo giả định cũ của việc trước; mỗi PR review và kiểm thử độc lập. |
| **Không bằng chứng, không đi tiếp.** | "Chắc là chạy" không phải trạng thái. Chỉ có *xanh* hoặc *đỏ* kèm test và ảnh chụp thật. |

### Phân định quyền quyết định

| Orchestrator (người) quyết | AI (trong phiên của Issue) quyết |
|---|---|
| Sản phẩm phục vụ ai, giải bài toán gì, thế nào là thất bại | Cách hiện thực nhỏ nhất thoả mãn test |
| Chọn giữa các phương án AI đề xuất (kèm đánh đổi rõ ràng) | Tên biến, cấu trúc hàm bên trong phạm vi task |
| Duyệt spec, design, plan; quyết định merge hay trả lại | Sửa lỗi mà test hoặc ảnh chụp chỉ ra |
| Mọi thứ đụng tới bí mật: khoá, đăng nhập, quyền repo, deploy | Đề xuất bước tiếp theo kèm rủi ro |

---

## Bảy giai đoạn, mỗi giai đoạn một bộ skill có chủ đích

Quy trình đầy đủ cùng prompt chuẩn cho từng bước nằm tại [`docs/sdlc-workflow.md`](docs/sdlc-workflow.md).

| Giai đoạn | Skill | Vì sao chọn skill này | Đầu ra | Cổng duyệt |
|---|---|---|---|---|
| **1. Discovery & Spec** | `brainstorming` | Có **hard gate**: cấm viết code trước khi spec được duyệt. Buộc AI hỏi **từng câu một** và đưa 2–3 phương án có đánh đổi thay vì tự đoán. | [`spec.md`](docs/spec.md) (`v1.10`) với 44 tiêu chí `AC-01 → AC-45` | Duyệt từng lựa chọn, duyệt spec |
| **2. UI/UX Design** | `ui-ux-pro-max` + Stitch | Ưu tiên cố định: **khả năng tiếp cận → vùng chạm → hiệu năng**, đúng thứ người lớn tuổi cần. Design system trước, màn hình sau. | [`design-system.md`](docs/design-system.md), 13 màn mẫu; bản xem thử xe 3D | Duyệt bảng màu, chữ, bố cục, 5 trạng thái UI |
| **3. Technical Plan** | `writing-plans` + `ponytail` | Viết plan **cho người chưa từng thấy dự án**, nên mỗi task là một gói giao việc tự đủ. `ponytail` cắt bỏ mọi thứ thừa. | [`plan.md`](docs/plan.md): 17 task | Duyệt kiến trúc, dữ liệu, ranh giới giao tiếp |
| **4. Backlog** | `gh` CLI | Biến mỗi task thành Issue / PR có mã AC, phụ thuộc và checklist bằng chứng rõ ràng. | Issue / PR theo mẫu thống nhất | Duyệt phạm vi trước khi chạy |
| **5. Execution** | `ponytail` + TDD | **Thay đổi nhỏ nhất mà đủ**, nhưng **không bao giờ cắt** validation, bảo mật, khả năng tiếp cận. Test viết cùng code. | 1 nhánh + 1 PR cho mỗi thay đổi | Test xanh mới commit |
| **6. Verification** | `verification-before-completion`, Playwright, emulator | **Cấm báo xong bằng lời.** Chạy trình duyệt thật (`390 × 844`, Chromium & WebKit) trên Firebase emulator. | CI 3 job (`check`, `rules`, `e2e`), ảnh chụp tự động, [`verification.md`](docs/verification.md) | Đối chiếu đủ bảng AC |
| **7. Review & Ship** | review + deploy | Rà trùng lặp, bảo mật, bí mật; đối chiếu AC lần cuối trước khi phát hành. | Workflow deploy, script kiểm tra production | Nghiệm thu trên iPhone 12 thật |

---

## Áp dụng skill có tính toán

Skill không phải để "AI thông minh hơn". Mỗi skill là **một bộ ràng buộc cụ thể** áp lên AI ở đúng một loại việc:

- **`brainstorming` — tìm điều người dùng thật sự cần:** Hỏi từng câu kèm phương án và đánh đổi. Ví dụ khi quyết định **bỏ mật khẩu** (mẹ không nhớ PIN), rủi ro "ai có link đều vào được" được ghi thẳng vào spec cùng các lớp bảo vệ (App Check, Firestore Rules, `noindex`). Qua 9 lần tiến hoá (`v1.2 → v1.10`), lần nào spec cũng được cập nhật và duyệt trước khi viết dòng code mới.
- **`ui-ux-pro-max` — thiết kế theo thứ tự ưu tiên:** Chữ ≥ 16 px, vùng chạm ≥ 44 px, mọi trạng thái đều có biểu tượng đi kèm chữ (không chỉ dựa vào màu), không cuộn ngang ở 390 px (được ép bằng test E2E tự động). Khi siết lại hệ màu `v1.10` chỉ còn trắng – đen – vàng gold (`AC-45`), toàn bộ màu nằm trong token CSS nên đổi một chỗ ăn đồng bộ mọi màn.
- **`writing-plans` — gói giao việc cho phiên sạch:** Mỗi task trong [`plan.md`](docs/plan.md) ghi rõ mã AC, danh sách file tạo/sửa, khối **Interfaces** (nhận gì từ task trước, cung cấp gì cho task sau), ca test với số liệu lấy trực tiếp từ spec (`estimateSold(30, 20, 10) === 40`), mục **Review Focus** (dán `1.650.000 đ`, ghi lúc 00:30, bấm Xác nhận hai lần…), và bằng chứng bắt buộc.
- **`ponytail` — nhỏ nhất mà đủ:** Tái sử dụng trước khi viết mới. Luồng đọc hoá đơn và luồng nói dùng chung hàm khớp tên món, quy đổi đơn vị và transaction nhập kho; các bảng bật lên trên xe 3D tái dùng cùng form và hook đã có test thay vì viết bản sao; xe 3D chỉ dùng trực tiếp `three` (tách chunk riêng, không kéo thêm React Three Fiber).

### Ví dụ gói giao việc cho một phiên sạch

```text
Dùng skill executing-plans, ponytail và test-driven-development.
Triển khai Issue #9 (Task 9: đọc hoá đơn bằng AI) bám sát docs/plan.md và docs/spec.md.
AC: AC-05 … AC-11. Interfaces: dùng toBase, matchItem (Task 3), applyPurchase (Task 4).
1. Audit trước khi tạo: tái dùng file, hook, service có sẵn; không tạo file trùng.
2. Viết test cùng code, gồm các trường hợp trong Review Focus.
3. Không dùng dữ liệu giả thay cho database thật.
Chạy toàn bộ test và build trước khi báo cáo; báo cáo kèm bảng AC và bằng chứng.
```

---

## Bằng chứng đã bắt được gì

Cổng "không bằng chứng, không đi tiếp" liên tục bắt được các lỗi mà đọc code bằng mắt thường dễ bỏ sót:

| Bằng chứng | Lỗi bắt được | Cách sửa |
|---|---|---|
| E2E trên Firebase emulator | Chụp hoá đơn ngay khi vừa mở app, AI nhận **danh sách món rỗng** vì dữ liệu chưa tải xong | Khoá nút chụp tới khi dữ liệu tải xong |
| Ảnh chụp `390 × 844` | Biểu đồ **trống** vì chụp giữa lúc hiệu ứng chạy; thẻ số bị cắt; thông báo đè nút `＋` | Tắt animation trong biểu đồ, chỉnh lại bố cục và vị trí toast |
| Test transaction | Bấm Xác nhận **hai lần cùng lúc** có nguy cơ cộng kho gấp đôi | Transaction kèm khoá chống trùng do client sinh ra |
| Kiểm tra mù màu (`dataviz`) | Màu "chuyển khoản" gần như trùng màu xám với người mù màu | Đổi mã màu trong design system |
| Kiểm tra bundle `npm run build` | `three` bị gom vào chunk `vendor` tải ngay ở mọi màn hình | Tách chunk `three` chỉ nạp khi mở màn xe 3D |
| Ảnh chụp app build thật | Chạm vào **hũ tiền** lại mở Tổng quan vì hitbox chiếc xe bao trùm cái hũ | Ưu tiên raycast vật nhỏ dưới ngón tay trước thân xe |
| E2E trên CI (không có GPU) | Cảnh 3D render liên tục khiến bước chụp ảnh quá 30 giây | Khi bật *Giảm chuyển động* chỉ render lại khi có thay đổi (tiết kiệm pin iPhone) |
| Kiểm tra ảnh biểu đồ v1.9 | Ngày chưa ghi sổ khiến đường **Lời** tụt thẳng về 0, gây hiểu nhầm lỗ/mất doanh thu | Bỏ trống ngày chưa ghi trên đường Lời (PR `#21`) |

---

## Lộ trình tiến hoá theo phản hồi thực tế

Mỗi phản hồi khi đưa app cho mẹ dùng thử đều quay về **Phase 1 (Spec)** thay vì vá thẳng vào code:

| Spec | Thay đổi chính | Quy trình đi qua |
|---|---|---|
| **v1.2** | Bản đầu tiên được duyệt (nhập hàng bằng ảnh, kho, sổ tiền, tổng quan) | `brainstorming` → spec → design → plan |
| **v1.3** | Thêm nút `＋` nhập hàng không hoá đơn (`AC-23`) | Spec → plan → task |
| **v1.4** | Bỏ mật khẩu/PIN; nhập tay chỉ cần số lượng + tổng tiền cả đơn | Cập nhật spec → code + test |
| **v1.5** | Thêm **Sổ nợ** khách quen (`AC-24 → AC-26`) | `brainstorming` (2 câu hỏi chốt ranh giới doanh thu) → Task 13 |
| **v1.6** | Mẹ thấy nhiều thao tác → đưa nút micro **"Nói để ghi"** lên đầu (`AC-27 → AC-31`) | Spec → Task 14 → PR |
| **v1.7** | Đổi màn chính thành **xe cà phê 3D**, chạm đồ vật để làm việc; chuyển nói sang `/noi` (`AC-32 → AC-37`) | Duyệt bản xem thử 3D → spec → Task 15 |
| **v1.8** | Nâng xe sang **đen – vàng gold có logo quán**; nhập tay, soát hoá đơn, sổ tiền, sổ nợ làm ngay trong bảng trên xe (`AC-38 → AC-41`) | Spec → Task 16 → tách form dùng chung |
| **v1.9** | **Bỏ thanh tab 5 nút**; Tổng quan thành màn biểu đồ tuần/tháng, Kho mở theo danh mục (`AC-42 → AC-44`) | Spec → Task 17 → PR `#20` |
| **v1.10** | Sửa đường Lời bỏ trống ngày chưa ghi (PR `#21`); thống nhất toàn app chỉ **3 màu trắng – đen – vàng gold** (`AC-45`, PR `#22`) | Spec → design token → PR `#21`, `#22` |

---

## Con số (tính đến v1.10)

| Chỉ số | Giá trị |
|---|---|
| Thời gian từ spec đầu tiên tới bản sẵn sàng deploy | ~15 giờ cho bản nền, sau đó tiến hoá liên tục theo phản hồi |
| Phiên bản spec & tiêu chí nghiệm thu | **Spec v1.10** · **44 AC** (`AC-01 → AC-45`, không có `AC-22`), đối chiếu tại [`verification.md`](docs/verification.md) |
| Khối lượng triển khai | **17 task** trong `plan.md` · **22 PR** đã merge (100% xanh CI trước khi merge) |
| Kiểm thử tự động (CI 3 job) | `check` (lint, typecheck, unit/component, build) · `rules` (Firestore Rules + data layer trên emulator) · `e2e` (Playwright `390 × 844`, Chromium & WebKit) |

---

## Bài học & Ghi chú trung thực

- **Spec đúng chưa chắc là sản phẩm đúng:** Bản `v1.5` đạt xanh toàn bộ 26 tiêu chí thời điểm đó, nhưng khi mẹ cầm thử vẫn thấy *nhiều thao tác*. Nguyên nhân là spec ban đầu được viết theo cách *mình* nghĩ mẹ sẽ dùng, chưa đủ sát nhịp bán hàng thực tế. Điểm mạnh của SDD không phải là "đoán trúng ngay từ lần đầu", mà là **mọi vòng sửa hướng (`v1.6 → v1.10`) đều đi qua spec, plan, test và ảnh chụp** nên sản phẩm tiến hoá nhanh mà không vỡ tính năng cũ.
- **Lần chạy đầu và sự thực tế:** Ở nhịp xây nền đầu tiên, nhiều task được chạy nối tiếp thay vì mở phiên riêng tuyệt đối; mô hình vẫn giữ kỷ luật được vì `plan.md` đã viết tự đủ ngữ cảnh theo từng task. Từ các vòng mở rộng sau (`v1.6 → v1.10`), mỗi thay đổi đều đi qua nhánh riêng và PR độc lập.
- **Thay đổi stack có ghi nhận:** Quy trình mẫu dùng Supabase/Vercel, nhưng do Supabase hết slot miễn phí nên dự án chuyển sang **Firebase gói Spark (0đ)** và ghi thẳng quyết định cùng đánh đổi vào `spec.md` trước khi code.
- **Ranh giới quyền của AI:** Khoá service account, đăng nhập Firebase, quyền repo, bật App Check enforcement và nút merge luôn do con người kiểm soát.
- **Kiểm chứng thực địa trên iPhone 12 của mẹ:**
  - [x] `v1.6 → v1.10`: Nói để ghi, xe cà phê 3D đen – vàng gold, ghi sổ ngay trong bảng trên xe, bỏ thanh tab, biểu đồ tuần/tháng, kho theo danh mục, bảng màu 3 màu trắng – đen – vàng gold.
  - [ ] Nghiệm thu trực tiếp bản `v1.10` trên Safari iPhone 12 của mẹ và theo dõi thói quen ghi sổ liên tục 2 tuần.

---

## Dùng lại cách làm này

1. Lấy [`docs/sdlc-workflow.md`](docs/sdlc-workflow.md) làm khung quy trình kèm 7 prompt chuẩn.
2. Chuẩn bị các skill tương ứng: `brainstorming`, `ui-ux-pro-max`, `writing-plans`, `ponytail`, cùng bộ skill TDD và verification.
3. Giữ `spec.md` và `plan.md` làm nguồn sự thật duy nhất trên repo, và bắt đầu mỗi tính năng mới từ Phase 1 thay vì nhảy thẳng vào code.

---

<details>
<summary><b>Phụ lục 1: Ảnh màn hình thực tế bản v1.10 (390 × 844, chụp tự động trong CI)</b></summary>

<br/>

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/xe-cafe.png" width="175" alt="Xe cà phê 3D" /><br/><sub>Xe cà phê 3D (/)</sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-tong-quan.png" width="175" alt="Bảng Tổng quan trên xe" /><br/><sub>Bảng Tổng quan</sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-kho.png" width="175" alt="Bảng Kho trên xe" /><br/><sub>Bảng Kho</sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-nhap-tay.png" width="175" alt="Nhập bằng tay ngay trong bảng Kho" /><br/><sub>Nhập tay trên xe</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/xe-cafe-tien.png" width="175" alt="Bảng Tiền hôm nay trên xe" /><br/><sub>Tiền hôm nay</sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-so-no.png" width="175" alt="Bảng Sổ nợ trên xe" /><br/><sub>Sổ nợ trên xe</sub></td>
    <td align="center"><img src="docs/screenshots/so-no-chi-tiet.png" width="175" alt="Chi tiết một khách hàng nợ" /><br/><sub>Chi tiết sổ nợ</sub></td>
    <td align="center"><img src="docs/screenshots/noi-de-ghi.png" width="175" alt="Màn Nói để ghi" /><br/><sub>Nói để ghi (/noi)</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/noi-de-ghi-xac-nhan.png" width="175" alt="Thẻ xác nhận sau khi nói" /><br/><sub>Xác nhận trước khi lưu</sub></td>
    <td align="center"><img src="docs/screenshots/tong-quan-tuan.png" width="175" alt="Tổng quan theo tuần" /><br/><sub>Tổng quan tuần</sub></td>
    <td align="center"><img src="docs/screenshots/kho-danh-muc.png" width="175" alt="Kho theo danh mục" /><br/><sub>Kho theo danh mục</sub></td>
    <td align="center"><img src="docs/screenshots/kho-chi-tiet.png" width="175" alt="Món trong danh mục Trái cây" /><br/><sub>Món trong danh mục</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/dem-kho.png" width="175" alt="Màn Đếm kho" /><br/><sub>Đếm kho (/kho/dem)</sub></td>
    <td align="center"><img src="docs/screenshots/tong-quan-thang.png" width="175" alt="Tổng quan theo tháng và 6 tháng" /><br/><sub>Tổng quan tháng</sub></td>
    <td></td>
    <td></td>
  </tr>
</table>

</details>

<details>
<summary><b>Phụ lục 2: Chạy và kiểm thử dự án ở máy cục bộ</b></summary>

<br/>

**Công nghệ:** React 19, TypeScript, Tailwind CSS v4, Three.js (xe 3D, tách chunk riêng), Firebase (Firestore, Anonymous Auth, App Check, Firebase AI Logic với Gemini, Hosting), Vitest, Playwright, GitHub Actions. Yêu cầu Node 24 và Java 21 (cho Firebase Emulator).

| Đường dẫn | Màn hình |
|---|---|
| `/` | Xe cà phê 3D (máy không có WebGL: ba nút lớn) |
| `/noi` | Nói để ghi |
| `/tong-quan` | Tổng quan: biểu đồ tuần / tháng / 6 tháng |
| `/kho` · `/kho?nhom=…` · `/kho/dem` | Kho theo danh mục, món trong danh mục, đếm kho |
| `/cai-dat` | Cài đặt ngưỡng cảnh báo, nhóm món, loại chi |

```bash
npm ci
npx firebase emulators:start --only auth,firestore --project demo-cafe007
VITE_USE_EMULATOR=1 npm run dev        # chạy ở terminal khác

npm run lint && npm run typecheck && npm test    # job check
npm run test:rules                               # job rules (emulator)
npx playwright test                              # job e2e (cần emulator + build VITE_USE_EMULATOR=1)
npm run deploy                                   # build + deploy Hosting & Firestore rules
```

</details>

---

**Tác giả:** Vector Nguyen ([@VectorNguyen](https://github.com/VectorNguyen)) · làm cho mẹ và quán Cà Phê 007.
