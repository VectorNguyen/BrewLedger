<div align="center">

<img src="public/logo.png" width="140" height="140" alt="Logo Sổ Quán 007" />

# Sổ Quán 007

**Một sản phẩm thật được xây theo Spec-Driven Development (SDD): người đóng vai Orchestrator, AI thực thi từng Issue trong một phiên sạch.**

*Spec và plan là bản đồ tổng. Skill là luật cho từng bước. Bằng chứng là điều kiện để đi tiếp.*

[![CI](https://github.com/VectorNguyen/Local-cafe-007/actions/workflows/ci.yml/badge.svg)](https://github.com/VectorNguyen/Local-cafe-007/actions/workflows/ci.yml)

[Quy trình](docs/sdlc-workflow.md) · [Spec](docs/spec.md) · [Plan](docs/plan.md) · [Design system](docs/design-system.md) · [Nghiệm thu](docs/verification.md)

</div>

---

## Ý tưởng chính

Khi để AI viết code trong một cuộc chat dài, có ba thứ sớm muộn sẽ hỏng: AI **quên quyết định cũ**, **tự lấp chỗ trống bằng phỏng đoán**, và **báo xong khi chưa chạy thử**. Viết prompt hay hơn không chữa được ba bệnh này. Cách chữa là đổi vai.

Trong dự án này mình không "chat với AI để làm app". Mình đóng vai **Orchestrator**:

1. Giữ **bản đồ tổng** trên ổ cứng: [`docs/spec.md`](docs/spec.md) (làm *gì*, *vì sao*, nghiệm thu bằng gì) và [`docs/plan.md`](docs/plan.md) (làm *thế nào*, chia thành task có giao diện rõ ràng).
2. Cắt bản đồ thành **Issue tự đủ ngữ cảnh**, mỗi Issue trỏ về đúng mục spec, mục plan và mã nghiệm thu `AC-xx` của nó.
3. Mở **một phiên chat sạch cho mỗi Issue**, giao kèm đúng skill cho loại việc đó. AI không cần nhớ gì ngoài những gì nằm trong file.
4. Chỉ cho đi tiếp khi có **bằng chứng**: CI xanh, test cụ thể cho từng AC, ảnh chụp màn hình thật.

Sản phẩm làm ra là **Sổ Quán 007**, sổ ghi chép trên iPhone cho quán cà phê của mẹ mình. Mở app là thấy **chiếc xe cà phê 3D tông đen – vàng gold mang logo quán**; mẹ chạm vào đồ vật và ghi sổ ngay trong bảng bật lên, không phải chuyển màn:

| Chạm vào | Mở ra |
|---|---|
| Chiếc xe | **Tổng quan**: lời, thu, chi hôm nay, khách nợ, món sắp hết |
| Thùng trái cây / chùm dừa | **Kho**: nút bàn tay *Nhập bằng tay* (phiếu nhập ＋ Thêm dòng ngay trong bảng), *Chụp hoá đơn* (AI đọc → soát lại trong bảng), *Nói*; tồn kho đỏ trước. Số trái trong thùng đi theo tồn kho thật |
| Hũ tiền trên bàn | **Tiền & Sổ nợ**: *Nói để ghi*; thẻ *Tiền hôm nay* sửa tiền mặt, chuyển khoản, khoản chi tại chỗ; thẻ *Sổ nợ* ghi bán thiếu, trả tiền |

Từ xe mở được hai màn riêng (không còn thanh tab): **Tổng quan** toàn biểu đồ theo tuần / tháng, và **Kho** theo danh mục. Màn **Nói để ghi** vẫn ở `/noi` (Tổng quan, Tiền, Kho, Nhập hàng, Sổ nợ) và màn **Nói để ghi** ở `/noi`: một câu nói như *"tiền mặt một triệu sáu, nhập 5 bịch bánh bao, chú Ba nợ 25 nghìn"* được AI tách thành từng việc và luôn có thẻ xác nhận trước khi lưu.

<table>
  <tr>
    <td><img src="docs/screenshots/xe-cafe.png" width="200" alt="Màn hình chính: xe cà phê 3D" /></td>
    <td><img src="docs/screenshots/xe-cafe-kho.png" width="200" alt="Chạm thùng trái cây: bảng Kho" /></td>
    <td><img src="docs/screenshots/xe-cafe-tien.png" width="200" alt="Chạm hũ tiền: bảng Tiền và Sổ nợ" /></td>
  </tr>
</table>

Nhưng thứ repo này muốn cho thấy là **cách điều phối** để AI làm ra nó một cách có kiểm soát.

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
  NEW["Yêu cầu mới /<br/>phản hồi người dùng"] -- "brainstorming<br/>→ spec v+1" --> MAP
```

Ba luật giữ cho mô hình này chạy:

| Luật | Vì sao |
|---|---|
| **Bản đồ đổi trước, code đổi sau.** Yêu cầu mới luôn đi vào `spec.md` thành một phiên bản mới, rồi `plan.md` thêm task, rồi mới có Issue. | Phiên AI sau đọc file, không đọc lịch sử chat. Quyết định nào không có trong file thì coi như chưa có. |
| **Một Issue, một phiên sạch, một PR.** | Context window luôn gọn; AI không mang theo giả định của việc trước; mỗi PR review được độc lập. |
| **Không bằng chứng, không đi tiếp.** | "Chắc là chạy" không phải trạng thái. Chỉ có *xanh* hoặc *đỏ*. |

### Ai quyết định cái gì

| Orchestrator (người) quyết | AI (trong phiên của Issue) quyết |
|---|---|
| Sản phẩm phục vụ ai, để làm gì, thế nào là thất bại | Cách hiện thực nhỏ nhất thoả mãn test |
| Chọn giữa các phương án AI đưa ra (có đánh đổi) | Tên biến, cấu trúc hàm bên trong một file |
| Duyệt spec, design, plan; merge hay không | Sửa lỗi mà test hoặc ảnh chụp chỉ ra |
| Mọi thứ đụng tới bí mật: khoá, đăng nhập, quyền repo, deploy | Gợi ý bước tiếp theo, kèm rủi ro |

## Bảy giai đoạn, mỗi giai đoạn một bộ skill được chọn có chủ đích

Quy trình đầy đủ cùng prompt chuẩn cho từng bước nằm ở [`docs/sdlc-workflow.md`](docs/sdlc-workflow.md).

| Giai đoạn | Skill | Vì sao chọn skill này | Đầu ra | Cổng duyệt |
|---|---|---|---|---|
| **1. Discovery & Spec** | `brainstorming` | Có **hard gate**: không được viết code trước khi spec được duyệt. Buộc AI hỏi **từng câu một** và đưa 2–3 phương án có đánh đổi thay vì tự đoán. | [`spec.md`](docs/spec.md) (v1.9) với 43 tiêu chí `AC-xx` | Duyệt từng lựa chọn, duyệt spec |
| **2. UI/UX Design** | `ui-ux-pro-max` + Google Stitch | Ưu tiên theo thứ tự cố định: **khả năng tiếp cận → chạm → hiệu năng → …**, đúng thứ người lớn tuổi cần. Design system trước, màn hình sau. | [`design-system.md`](docs/design-system.md), 13 màn Stitch; bản xem thử 3D cho v1.7 | Duyệt màu, chữ, bố cục, 5 trạng thái UI |
| **3. Technical Plan** | `writing-plans` + `ponytail` | Viết plan **cho một người chưa từng thấy dự án**, nên mỗi task là một gói giao việc tự đủ. `ponytail` cắt mọi thứ không cần. | [`plan.md`](docs/plan.md): 17 task | Duyệt kiến trúc, dữ liệu, quyết định còn thiếu |
| **4. Backlog** | `gh` CLI | Biến mỗi task thành Issue có AC, phụ thuộc và checklist bằng chứng. | Issue / PR có mô tả chuẩn | Duyệt bản nháp trước khi tạo |
| **5. Execution** | `ponytail` + TDD | **Thay đổi nhỏ nhất mà đủ**, nhưng **không bao giờ cắt** validation, bảo mật, khả năng tiếp cận. Test viết cùng code. | 1 nhánh + 1 PR mỗi Issue | Test xanh mới commit |
| **6. Verification** | `verification-before-completion`, Playwright, emulator | **Cấm báo xong bằng lời.** Chạy trình duyệt thật ở 390 px trên database giả lập thật. | CI 3 job, ảnh chụp, [`verification.md`](docs/verification.md) | Đối chiếu đủ AC |
| **7. Review & Ship** | review + deploy | Rà trùng lặp, bảo mật, bí mật; đối chiếu bảng AC lần cuối. | Workflow deploy, script kiểm tra production | Nghiệm thu trên iPhone thật |

## Áp dụng skill có tính toán

Skill không phải để "AI giỏi hơn". Mỗi skill là **một bộ luật cụ thể** áp lên AI ở đúng một loại việc. Dưới đây là luật nào đã thực sự định hình dự án.

### `brainstorming`: tìm điều người dùng thật sự cần

- **Hỏi một câu mỗi lần, kèm phương án và đánh đổi.** Ví dụ câu hỏi về đăng nhập: đặt mật khẩu 4 số hay bỏ hẳn? Chọn **không đăng nhập** (mẹ không nhớ mật khẩu), và rủi ro "ai có link đều vào được" được ghi thẳng vào spec cùng các lớp giảm thiểu (App Check, Firestore Rules, `noindex`).
- **Không mở lại điều đã quyết.** Khi thêm Sổ nợ giữa chừng, AI chỉ hỏi đúng hai chỗ còn mở: tiền trả nợ có bị tính hai lần vào doanh thu không, và đặt sổ nợ ở đâu.
- **Hard gate.** Spec lên v1.2 → v1.9 qua tám lần đổi ý; lần nào spec cũng được cập nhật và duyệt trước khi có code mới.

### `ui-ux-pro-max`: thiết kế theo thứ tự ưu tiên

- **Khả năng tiếp cận và vùng chạm đứng đầu:** chữ ≥ 16 px, nút ≥ 44 px, trạng thái luôn có biểu tượng kèm chữ, không chỉ dựa vào màu.
- **Design system là nguồn duy nhất:** màu đặt theo ý nghĩa (`danger` = sắp hết, `warning` = nên nhập) thành token, component không dùng mã màu trần.
- **Không cuộn ngang ở 390 px** trở thành một bài test tự động chạy trên mọi màn hình.
- Phần biểu đồ có thêm skill `dataviz` chạy bộ kiểm tra màu cho người mù màu. Nó **bắt được một màu không đạt**, và design system được sửa theo.

### `writing-plans`: biến plan thành gói giao việc cho phiên sạch

Đây là skill làm cho mô hình "một Issue một phiên sạch" khả thi. Mỗi task trong [`plan.md`](docs/plan.md) có:

- **AC liên quan và file sẽ tạo/sửa**, để phiên AI biết phạm vi.
- **Khối Interfaces** (dùng gì từ task trước, cung cấp gì cho task sau), để phiên sau không phải đoán tên hàm của phiên trước.
- **Test với con số cụ thể lấy từ spec**, ví dụ `estimateSold(30, 20, 10) === 40`, `dayKey(2026-12-04T17:30Z) === "2026-12-05"`.
- **Review Focus**: năm loại đầu vào spec không nói tới nhưng dễ làm người dùng vấp (dán `1.650.000 đ`, ghi lúc 00:30, bấm Xác nhận hai lần…), mỗi cái được gắn một test.
- **Bằng chứng phải nộp** khi đóng task.

### `ponytail`: nhỏ nhất mà đủ

- **Dùng thứ đã có trước khi thêm mới.** Phần AI đọc hoá đơn tái dùng hàm khớp tên và quy đổi đơn vị đã viết cho kho; nhập tay tái dùng đúng transaction của nhập bằng ảnh.
- **Không thêm thư viện cho vài dòng code**, không tầng trừu tượng "để sau dùng". Xe 3D chỉ thêm `three` (không React Three Fiber, không file model), và các bảng trên xe mở lại đúng những màn đã có test thay vì viết lại logic: luồng nói và luồng chụp hoá đơn được tách thành hook dùng chung.
- **Không bao giờ cắt**: validation ở ranh giới tin cậy (Firestore Rules kiểm từng trường), xử lý lỗi chống mất dữ liệu, bảo mật, khả năng tiếp cận.

## Gói giao việc cho một phiên sạch

Một Issue được giao cho phiên AI mới bằng prompt chuẩn của Phase 5. Phiên đó không cần biết gì ngoài những file được trỏ tới:

```text
Dùng skill executing-plans, ponytail và test-driven-development.
Triển khai Issue #9 (Task 9: đọc hoá đơn bằng AI) bám sát docs/plan.md và docs/spec.md.
AC: AC-05 … AC-11. Interfaces: dùng toBase, matchItem (Task 3), applyPurchase (Task 4).
1. Audit trước khi tạo: tái dùng file, hook, service có sẵn; không tạo file trùng.
2. Viết test cùng code, gồm các trường hợp trong Review Focus.
3. Không dùng dữ liệu giả thay cho database thật.
Chạy toàn bộ test và build trước khi báo cáo; báo cáo kèm bảng AC và bằng chứng.
```

Phiên kết thúc khi PR có đủ ba job CI xanh và bảng AC được đánh dấu. Orchestrator đọc bằng chứng, merge, rồi mở phiên mới cho Issue tiếp theo.

## Bằng chứng đã bắt được gì

Cổng "không bằng chứng, không đi tiếp" bắt được những lỗi mà đọc code không thấy:

| Bằng chứng | Lỗi bắt được | Cách sửa |
|---|---|---|
| E2E trên database giả lập | Chụp hoá đơn ngay khi vừa mở tab, AI nhận **danh sách món rỗng** vì dữ liệu chưa tải xong | Khoá nút chụp tới khi tải xong |
| Ảnh chụp 390 px | Biểu đồ **trống** vì ảnh chụp giữa lúc hiệu ứng đang chạy; thẻ số **bị cắt** | Tắt hiệu ứng, đổi bố cục thẻ |
| Ảnh chụp 390 px | Thông báo **đè lên nút ＋**; tên loại chi **lặp hai lần** | Sửa vị trí và hiển thị |
| Test transaction | Bấm Xác nhận **hai lần cùng lúc** phải chỉ cộng kho một lần | Transaction + khoá chống trùng do client sinh ra |
| Kiểm tra màu | Màu "chuyển khoản" gần như xám với người mù màu | Đổi màu trong design system |
| Đọc kết quả `npm run build` | `three` bị gom vào chunk `vendor` tải ngay từ đầu, làm nặng mọi màn | Tách chunk `three` chỉ tải khi mở màn xe |
| Chụp app thật đã build | Chạm vào **hũ tiền** lại mở Tổng quan, vì vùng chạm của cả chiếc xe bao trùm cái hũ | Vật nhỏ dưới ngón tay được ưu tiên hơn chiếc xe |
| E2E trên CI (không có GPU) | Cảnh 3D vẽ liên tục làm **chụp ảnh quá 30 giây** | Khi bật Giảm chuyển động chỉ vẽ lại khi có thay đổi (đỡ pin luôn) |

## Bản đồ thay đổi theo yêu cầu

| Spec | Thay đổi | Đi qua |
|---|---|---|
| v1.2 | Bản đầu được duyệt | `brainstorming` |
| v1.3 | Nút ＋ nhập hàng không hoá đơn (AC-23) | Cập nhật spec → plan → task |
| v1.4 | Bỏ mật khẩu; nhập tay chỉ ghi số lượng + tổng | Cập nhật spec |
| v1.5 | Sổ nợ, tab thứ 5 (AC-24 → 26) | `brainstorming` (2 câu hỏi) → spec → plan thêm Task 13 → Issue |
| v1.6 | Mẹ thấy nhiều thao tác: màn hình chính thành **nút micro "Nói để ghi"** (AC-27 → 31) | spec → plan thêm Task 14 → PR |
| v1.7 | Màn hình chính thành **xe cà phê 3D**, chạm đồ vật để làm việc; màn nói chuyển sang `/noi` (AC-32 → 37) | Bản xem thử được duyệt → spec → plan thêm Task 15 → PR |
| v1.9 | Bỏ thanh tab; **Tổng quan** thành màn biểu đồ tuần / tháng, **Kho** mở theo danh mục (AC-42 → 44) | spec → plan thêm Task 17 → PR tự merge khi CI xanh |
| v1.8 | Xe **đen – vàng gold có logo quán**; nhập tay, soát hoá đơn, sổ tiền, sổ nợ làm ngay trong bảng trên xe (AC-38 → 41) | spec → plan thêm Task 16 → PR; tách form dùng chung thay vì viết lại |

## Con số

| | |
|---|---|
| Từ spec đầu tiên tới bản sẵn sàng deploy | khoảng 15 giờ |
| Task / PR | 15 task, 17 PR, PR nào cũng xanh CI trước khi merge |
| Tiêu chí nghiệm thu | 43 (AC-01 → AC-44, không có AC-22), đối chiếu trong [`verification.md`](docs/verification.md) |
| Test | 206 unit/component · 33 Firestore Rules · 29 lớp dữ liệu · 19 luồng e2e × 2 trình duyệt (luồng micro chỉ chạy Chromium) |

## Ghi chú trung thực về lần chạy đầu

- **Issue và phiên chat:** ở lần xây đầu tiên, các task chạy nối tiếp trong một phiên dài thay vì mỗi Issue một phiên, và Phase 4 được gộp vào mô tả PR. Mô hình vẫn đứng được vì plan đã được viết như gói giao việc tự đủ: mỗi task đọc lại file, không dựa vào lịch sử chat. Từ vòng sau, mỗi Issue là một phiên sạch đúng như mô hình.
- **Stack:** quy trình gốc dùng Supabase/Vercel; Supabase hết slot miễn phí nên dự án chuyển sang Firebase gói Spark. Quyết định này được ghi vào spec trước khi code.
- **Ranh giới của AI:** khoá service account, đăng nhập Firebase, quyền repo và nút merge luôn do người làm.
- **Deploy:** workflow Deploy chỉ đẩy lên Firebase khi repo có secret `FIREBASE_SERVICE_ACCOUNT`; thiếu secret thì job vẫn báo xanh nhưng **bỏ qua** bước deploy. Hiện tại deploy bằng tay: `npm run deploy`.
- **Xe 3D (v1.7):** các bảng trên xe là lối tắt, việc nhập chi tiết vẫn mở các màn đã có. Mô hình dựng bằng code nên đổi màu, thêm đồ vật đều sửa trong `src/screens/cart/CartScene.ts`.

## Bài học: spec đúng chưa chắc là sản phẩm đúng

Bản v1.5 có đủ bằng chứng cho cả 26 tiêu chí, nhưng mẹ dùng thử và nói app **hơi khó xài, nhiều thao tác**. Spec đã được viết từ cách *mình* nghĩ mẹ sẽ dùng, chưa từ việc *quan sát* mẹ bán hàng.

Trong mô hình SDD, phản hồi này không đi thẳng vào code. Nó đi vào **Phase 1** như mọi yêu cầu khác, và mỗi vòng là một phiên bản spec mới:

- [x] **v1.6:** màn hình chính chỉ còn một nút micro to, nói một câu là ghi được nhiều việc, luôn có thẻ xác nhận
- [x] **v1.7:** màn hình chính là chiếc xe cà phê 3D, chạm đồ vật thay vì tìm nút; dựng bản xem thử để duyệt trước khi viết spec
- [ ] Mẹ dùng thử bản v1.7 trên iPhone thật; ghi lại chỗ mẹ không tự tìm ra (ví dụ có cần nhãn gợi ý cạnh đồ vật không)
- [ ] Thước đo: mẹ tự mở app ghi sổ mỗi ngày trong 2 tuần

## Dùng lại cách làm này

1. Lấy [`docs/sdlc-workflow.md`](docs/sdlc-workflow.md) làm quy trình, kèm 7 prompt chuẩn.
2. Cài các skill: `brainstorming`, `ui-ux-pro-max`, `writing-plans`, `ponytail`, cùng nhóm skill kiểm thử và review.
3. Đóng vai Orchestrator: bắt đầu bằng *"Chạy Phase 1 theo SDLC Workflow cho dự án …"*, giữ spec và plan trên ổ cứng, và mở một phiên sạch cho mỗi Issue.

---

<details>
<summary><b>Phụ lục: chạy dự án</b></summary>

Công nghệ: React 19, TypeScript, Tailwind CSS v4, Three.js (xe 3D, tải riêng), Firebase (Firestore, Auth ẩn danh, App Check, AI Logic với Gemini, Hosting), Vitest, Playwright, GitHub Actions. Yêu cầu Node 24 và Java 21 (cho emulator).

| Đường dẫn | Màn hình |
|---|---|
| `/` | Xe cà phê 3D (máy không có WebGL: ba nút lớn) |
| `/noi` | Nói để ghi |
| `/tong-quan` | Tổng quan: biểu đồ tuần / tháng |
| `/kho` · `/kho?nhom=…` · `/kho/dem` | Kho theo danh mục, món trong danh mục, đếm kho |
| `/tien` · `/nhap` · `/no` | Màn cũ, không còn lối vào từ giao diện |
| `/cai-dat` | Cài đặt |

```bash
npm ci
npx firebase emulators:start --only auth,firestore --project demo-cafe007
VITE_USE_EMULATOR=1 npm run dev        # terminal khác

npm run lint && npm run typecheck && npm test    # job check
npm run test:rules                               # job rules (emulator)
npx playwright test                              # job e2e (cần emulator đang chạy và build với VITE_USE_EMULATOR=1)
npm run deploy                                   # build + deploy hosting và Firestore rules; cần npx firebase login
```

</details>

<details>
<summary><b>Phụ lục: ảnh màn hình (390 × 844, chụp tự động trong CI)</b></summary>

<table>
  <tr>
    <td><img src="docs/screenshots/xe-cafe.png" width="180" alt="Xe cà phê 3D" /></td>
    <td><img src="docs/screenshots/xe-cafe-kho.png" width="180" alt="Bảng Kho trên xe" /></td>
    <td><img src="docs/screenshots/xe-cafe-tien.png" width="180" alt="Bảng Tiền và Sổ nợ trên xe" /></td>
    <td><img src="docs/screenshots/so-no-chi-tiet.png" width="180" alt="Chi tiết một người nợ" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/tong-quan.png" width="180" alt="Tổng quan" /></td>
    <td><img src="docs/screenshots/tien.png" width="180" alt="Tiền" /></td>
    <td><img src="docs/screenshots/kho.png" width="180" alt="Kho" /></td>
    <td><img src="docs/screenshots/soat-hoa-don.png" width="180" alt="Soát hoá đơn" /></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/nhap-tay.png" width="180" alt="Nhập không hoá đơn" /></td>
    <td><img src="docs/screenshots/dem-kho.png" width="180" alt="Đếm kho" /></td>
    <td><img src="docs/screenshots/so-no.png" width="180" alt="Sổ nợ" /></td>
    <td><img src="docs/screenshots/cai-dat.png" width="180" alt="Cài đặt" /></td>
  </tr>
</table>

</details>

**Tác giả:** Vector Nguyen ([@VectorNguyen](https://github.com/VectorNguyen)) · làm cho mẹ và quán Cà Phê 007.
