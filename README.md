<div align="center">

<img src="public/logo.png" width="140" height="140" alt="Logo Sổ Quán 007" />

# Sổ Quán 007

**Một sản phẩm thật được xây theo Spec-Driven Development (SDD): người đóng vai Orchestrator, AI thực thi từng Issue trong một phiên sạch.**

*Spec và plan là bản đồ tổng. Skill là luật cho từng bước. Bằng chứng là điều kiện để đi tiếp.*

[![CI](https://github.com/VectorNguyen/so-quan-007/actions/workflows/ci.yml/badge.svg)](https://github.com/VectorNguyen/so-quan-007/actions/workflows/ci.yml)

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

Sản phẩm làm ra là **Sổ Quán 007**, sổ ghi chép trên iPhone cho quán cà phê của mẹ mình: nhập hàng bằng ảnh hoá đơn, kho, sổ tiền, sổ nợ, tổng quan. Nhưng thứ repo này muốn cho thấy là **cách điều phối** để AI làm ra nó một cách có kiểm soát.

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
| **1. Discovery & Spec** | `brainstorming` | Có **hard gate**: không được viết code trước khi spec được duyệt. Buộc AI hỏi **từng câu một** và đưa 2–3 phương án có đánh đổi thay vì tự đoán. | [`spec.md`](docs/spec.md) với 26 tiêu chí `AC-xx` | Duyệt từng lựa chọn, duyệt spec |
| **2. UI/UX Design** | `ui-ux-pro-max` + Google Stitch | Ưu tiên theo thứ tự cố định: **khả năng tiếp cận → chạm → hiệu năng → …**, đúng thứ người lớn tuổi cần. Design system trước, màn hình sau. | [`design-system.md`](docs/design-system.md), 13 màn Stitch | Duyệt màu, chữ, bố cục, 5 trạng thái UI |
| **3. Technical Plan** | `writing-plans` + `ponytail` | Viết plan **cho một người chưa từng thấy dự án**, nên mỗi task là một gói giao việc tự đủ. `ponytail` cắt mọi thứ không cần. | [`plan.md`](docs/plan.md): 13 task | Duyệt kiến trúc, dữ liệu, quyết định còn thiếu |
| **4. Backlog** | `gh` CLI | Biến mỗi task thành Issue có AC, phụ thuộc và checklist bằng chứng. | Issue / PR có mô tả chuẩn | Duyệt bản nháp trước khi tạo |
| **5. Execution** | `ponytail` + TDD | **Thay đổi nhỏ nhất mà đủ**, nhưng **không bao giờ cắt** validation, bảo mật, khả năng tiếp cận. Test viết cùng code. | 1 nhánh + 1 PR mỗi Issue | Test xanh mới commit |
| **6. Verification** | `verification-before-completion`, Playwright, emulator | **Cấm báo xong bằng lời.** Chạy trình duyệt thật ở 390 px trên database giả lập thật. | CI 3 job, ảnh chụp, [`verification.md`](docs/verification.md) | Đối chiếu đủ AC |
| **7. Review & Ship** | review + deploy | Rà trùng lặp, bảo mật, bí mật; đối chiếu bảng AC lần cuối. | Workflow deploy, script kiểm tra production | Nghiệm thu trên iPhone thật |

## Áp dụng skill có tính toán

Skill không phải để "AI giỏi hơn". Mỗi skill là **một bộ luật cụ thể** áp lên AI ở đúng một loại việc. Dưới đây là luật nào đã thực sự định hình dự án.

### `brainstorming`: tìm điều người dùng thật sự cần

- **Hỏi một câu mỗi lần, kèm phương án và đánh đổi.** Ví dụ câu hỏi về đăng nhập: đặt mật khẩu 4 số hay bỏ hẳn? Chọn **không đăng nhập** (mẹ không nhớ mật khẩu), và rủi ro "ai có link đều vào được" được ghi thẳng vào spec cùng các lớp giảm thiểu (App Check, Firestore Rules, `noindex`).
- **Không mở lại điều đã quyết.** Khi thêm Sổ nợ giữa chừng, AI chỉ hỏi đúng hai chỗ còn mở: tiền trả nợ có bị tính hai lần vào doanh thu không, và đặt sổ nợ ở đâu.
- **Hard gate.** Spec lên v1.2 → v1.5 qua bốn lần đổi ý; lần nào spec cũng được cập nhật và duyệt trước khi có code mới.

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
- **Không thêm thư viện cho vài dòng code**, không tầng trừu tượng "để sau dùng".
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

## Bản đồ thay đổi theo yêu cầu

| Spec | Thay đổi | Đi qua |
|---|---|---|
| v1.2 | Bản đầu được duyệt | `brainstorming` |
| v1.3 | Nút ＋ nhập hàng không hoá đơn (AC-23) | Cập nhật spec → plan → task |
| v1.4 | Bỏ mật khẩu; nhập tay chỉ ghi số lượng + tổng | Cập nhật spec |
| v1.5 | Sổ nợ, tab thứ 5 (AC-24 → 26) | `brainstorming` (2 câu hỏi) → spec → plan thêm Task 13 → Issue |

## Con số

| | |
|---|---|
| Từ spec đầu tiên tới bản sẵn sàng deploy | khoảng 15 giờ |
| Task / PR | 13 task, 14 PR, PR nào cũng xanh CI trước khi merge |
| Tiêu chí nghiệm thu | 26, đối chiếu trong [`verification.md`](docs/verification.md) |
| Test | 176 unit/component · 32 Firestore Rules · 27 lớp dữ liệu · 17 luồng e2e × 2 trình duyệt |

## Ghi chú trung thực về lần chạy đầu

- **Issue và phiên chat:** ở lần xây đầu tiên, các task chạy nối tiếp trong một phiên dài thay vì mỗi Issue một phiên, và Phase 4 được gộp vào mô tả PR. Mô hình vẫn đứng được vì plan đã được viết như gói giao việc tự đủ: mỗi task đọc lại file, không dựa vào lịch sử chat. Từ vòng sau, mỗi Issue là một phiên sạch đúng như mô hình.
- **Stack:** quy trình gốc dùng Supabase/Vercel; Supabase hết slot miễn phí nên dự án chuyển sang Firebase gói Spark. Quyết định này được ghi vào spec trước khi code.
- **Ranh giới của AI:** khoá service account, đăng nhập Firebase, quyền repo và nút merge luôn do người làm.

## Bài học: spec đúng chưa chắc là sản phẩm đúng

Mẹ dùng thử và nói app **hơi khó xài, nhiều thao tác**. Cả 26 tiêu chí đều có bằng chứng, nhưng spec được viết từ cách *mình* nghĩ mẹ sẽ dùng, chưa từ việc *quan sát* mẹ bán hàng.

Trong mô hình SDD, phản hồi này không đi thẳng vào code. Nó đi vào **Phase 1** như mọi yêu cầu khác:

- [ ] Quan sát mẹ bán một buổi; `brainstorming` với người dùng thật
- [ ] Spec v2.0: màn hình chính chỉ còn vài nút to, ghi bằng giọng nói
- [ ] Plan v2.0, mỗi task một Issue, mỗi Issue một phiên sạch
- [ ] Thước đo: mẹ tự mở app mỗi ngày trong 2 tuần

## Dùng lại cách làm này

1. Lấy [`docs/sdlc-workflow.md`](docs/sdlc-workflow.md) làm quy trình, kèm 7 prompt chuẩn.
2. Cài các skill: `brainstorming`, `ui-ux-pro-max`, `writing-plans`, `ponytail`, cùng nhóm skill kiểm thử và review.
3. Đóng vai Orchestrator: bắt đầu bằng *"Chạy Phase 1 theo SDLC Workflow cho dự án …"*, giữ spec và plan trên ổ cứng, và mở một phiên sạch cho mỗi Issue.

---

<details>
<summary><b>Phụ lục: chạy dự án</b></summary>

Công nghệ: React 19, TypeScript, Tailwind CSS v4, Firebase (Firestore, Auth ẩn danh, App Check, AI Logic, Hosting), Vitest, Playwright, GitHub Actions. Yêu cầu Node 24 và Java 21 (cho emulator).

```bash
npm ci
npx firebase emulators:start --only auth,firestore --project demo-cafe007
VITE_USE_EMULATOR=1 npm run dev        # terminal khác

npm run lint && npm run typecheck && npm test    # job check
npm run test:rules                               # job rules (emulator)
npm run deploy                                   # sau khi npx firebase login
```

</details>

<details>
<summary><b>Phụ lục: ảnh màn hình (390 × 844, chụp tự động trong CI)</b></summary>

<table>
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
