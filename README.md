<div align="center">

<img src="public/logo.png" width="140" height="140" alt="Logo Sổ Quán 007" />

# Sổ Quán 007

**Một web app thật cho quán cà phê của mẹ, xây bằng AI theo một quy trình phát triển phần mềm (SDLC) có kỷ luật.**

*Người quyết định, AI thực thi, mọi bước đều có bằng chứng.*

[![CI](https://github.com/VectorNguyen/so-quan-007/actions/workflows/ci.yml/badge.svg)](https://github.com/VectorNguyen/so-quan-007/actions/workflows/ci.yml)

[Quy trình gốc](docs/sdlc-workflow.md) · [Đặc tả](docs/spec.md) · [Thiết kế](docs/design-system.md) · [Kế hoạch](docs/plan.md) · [Nghiệm thu](docs/verification.md)

</div>

---

## README này nói về cách làm, không phải công nghệ

Viết code bằng AI giờ rất nhanh. Cái khó là giữ cho AI **làm đúng thứ mình cần**: không tự bịa yêu cầu, không quên quyết định cũ sau vài chục lượt chat, không báo "xong rồi" khi chưa chạy thử.

Dự án này là bài thực hành của mình về chuyện đó. Mình viết một **quy trình 7 giai đoạn có cổng duyệt** ([`docs/sdlc-workflow.md`](docs/sdlc-workflow.md)), gắn mỗi giai đoạn với một bộ **skill** cho AI, rồi dùng nó để xây trọn một sản phẩm cho một người dùng thật: mẹ mình, chủ quán Cà Phê 007, với chiếc iPhone 12.

Kết quả là app ghi nhập hàng (chụp hoá đơn), kho, sổ tiền, sổ nợ và tổng quan doanh thu. Nhưng thứ đáng xem trong repo này là **dấu vết của quy trình**: đặc tả có mã nghiệm thu, kế hoạch từng task, 14 pull request, mỗi cái có bằng chứng chạy thử.

## Năm nguyên tắc

| # | Nguyên tắc | Trong dự án này nghĩa là |
|---|---|---|
| 1 | **Không có spec thì không có code** | Dòng code đầu tiên chỉ được viết sau khi [`spec.md`](docs/spec.md) có bảng tiêu chí nghiệm thu `AC-01 … AC-26` và được duyệt. |
| 2 | **File là bộ nhớ duy nhất** | Mọi quyết định đều ghi xuống `docs/`. Khi đổi ý giữa chừng, spec lên phiên bản mới (v1.2 → v1.5) trước rồi mới sửa code. AI đọc lại file, không dựa vào trí nhớ của phiên chat. |
| 3 | **Một task, một nhánh, một PR** | 13 task trong [`plan.md`](docs/plan.md) thành 13 nhánh `task/N-…`. Mỗi PR chỉ làm đúng một việc. |
| 4 | **Không dữ liệu giả âm thầm** | Không mock thay cho database thật. Test chạy trên **Firebase Emulator** với Rules thật và transaction thật. |
| 5 | **Bằng chứng thay cho lời hứa** | Không có "chắc là chạy". Mỗi PR phải xanh CI, có ảnh chụp màn hình 390 px, và bảng AC tương ứng được đánh dấu bằng test cụ thể. |

## Bảy giai đoạn và các cổng duyệt

```mermaid
flowchart LR
  P1["1 · Discovery & Spec<br/><i>brainstorming</i>"] -->|duyệt spec| P2["2 · UI/UX Design<br/><i>ui-ux-pro-max · Stitch</i>"]
  P2 -->|duyệt giao diện| P3["3 · Technical Plan<br/><i>writing-plans · ponytail</i>"]
  P3 -->|duyệt plan| P4["4 · Backlog<br/><i>gh CLI</i>"]
  P4 --> P5["5 · Execution & TDD<br/><i>ponytail · TDD</i>"]
  P5 --> P6["6 · Verification<br/><i>Playwright · emulator</i>"]
  P6 -->|merge PR| P5
  P6 --> P7["7 · Review & Ship"]
  P7 -->|người dùng thật| P1
```

| Giai đoạn | Skill / công cụ | Đầu ra trong repo | Cổng duyệt (người quyết) |
|---|---|---|---|
| **1. Discovery & Spec** | `brainstorming` | [`docs/spec.md`](docs/spec.md): luồng, dữ liệu, 26 tiêu chí AC | Trả lời từng câu hỏi lựa chọn, duyệt spec |
| **2. UI/UX Design** | `ui-ux-pro-max`, Google Stitch (qua MCP) | [`docs/design-system.md`](docs/design-system.md), [`docs/stitch-prompt.md`](docs/stitch-prompt.md), 13 màn trên Stitch | Duyệt màu, chữ, bố cục |
| **3. Technical Plan** | `writing-plans`, `ponytail` | [`docs/plan.md`](docs/plan.md): 13 task, mỗi task có AC, file, interface, test và bằng chứng | Duyệt kế hoạch trước khi code |
| **4. Backlog** | `gh` CLI | *Đã gộp vào PR* (xem phần [Điều chỉnh](#những-chỗ-mình-điều-chỉnh-so-với-quy-trình-gốc)) | — |
| **5. Execution & TDD** | `ponytail`, test-driven development | 13 nhánh `task/*`, test viết cùng lúc với code | Merge PR |
| **6. Verification** | Playwright, Firebase Emulator, `dataviz` | CI 3 job + ảnh chụp từng màn + [`docs/verification.md`](docs/verification.md) | Không merge khi CI đỏ |
| **7. Review & Ship** | Firebase Hosting, App Check | Workflow deploy, script kiểm tra production | Nghiệm thu trên iPhone của mẹ |

## Từng giai đoạn đã diễn ra thế nào

### 1. Discovery & Spec: hỏi từng câu, không đoán

Skill `brainstorming` buộc AI **hỏi từng câu một, kèm 2–3 phương án và đánh đổi**, thay vì tự đoán rồi viết luôn. Vài quyết định quan trọng đến từ những câu hỏi đó:

- **Đăng nhập:** mật khẩu 4 số hay bỏ hẳn? → Chọn **không đăng nhập** (mẹ không nhớ mật khẩu). Rủi ro "ai có link đều vào được" được ghi rõ trong spec và giảm bằng App Check, Firestore Rules và `noindex`.
- **Ảnh hoá đơn:** có lưu không? → **Không lưu**, chỉ đọc rồi bỏ. Sau này có cả một test tự động để chứng minh điều đó.
- **Nhập hàng không có hoá đơn:** ghi giá từng món hay chỉ tổng? → **Chỉ số lượng và tổng tiền**, đúng cách mẹ mua ở chợ.
- **Backend:** Supabase đã hết slot miễn phí → chuyển sang **Firebase gói Spark**, ghi vào spec cùng lý do.

### 2. UI/UX Design: hệ thống trước, màn hình sau

`ui-ux-pro-max` dựng design system trước: màu theo ý nghĩa (đỏ = sắp hết, cam = nên nhập), chữ ≥ 16 px, nút ≥ 44 px, trạng thái luôn có biểu tượng kèm chữ. Sau đó mới tạo 13 màn hình trên Google Stitch qua MCP. Khi tới phần biểu đồ, skill `dataviz` chạy bộ kiểm tra màu cho người mù màu và **bắt được một màu xanh không đạt**, nên màu đó đã được đổi trong design system.

### 3. Technical Plan: kế hoạch mà người khác cũng làm theo được

`writing-plans` viết kế hoạch như thể người thực hiện chưa từng thấy dự án. Mỗi task ghi: tiêu chí AC liên quan, file tạo/sửa, chữ ký hàm, **test cụ thể với con số cụ thể** (ví dụ `estimateSold(30, 20, 10) === 40`), và bằng chứng phải nộp. `ponytail` giữ mọi thứ ở mức tối thiểu đủ dùng: không thư viện thừa, không tầng trừu tượng thừa.

### 4–6. Vòng lặp của một task

```text
nhánh task/N  →  viết test theo plan  →  code tối thiểu cho test xanh
   →  lint · typecheck · unit/component test · build           (job check)
   →  Firestore Rules + transaction trên emulator               (job rules)
   →  Playwright 390 × 844, Chromium + WebKit, chụp màn hình    (job e2e)
   →  AI tự xem ảnh chụp, sửa chỗ xấu  →  PR có mô tả + bằng chứng  →  người merge
```

Vòng lặp này bắt được những lỗi mà đọc code không thấy:

| Bằng chứng | Lỗi bắt được | Sửa |
|---|---|---|
| e2e trên emulator | Chụp hoá đơn ngay khi vừa mở tab thì AI nhận **danh sách món rỗng** (dữ liệu chưa tải xong) | Khoá nút chụp tới khi tải xong |
| Ảnh chụp màn hình | Biểu đồ **trống** vì ảnh được chụp giữa lúc đang chạy hiệu ứng; thẻ số **bị cắt** ở 390 px | Tắt hiệu ứng, đổi bố cục thẻ |
| Ảnh chụp màn hình | Thông báo **đè lên nút ＋**; tên loại chi bị **lặp hai lần** | Sửa vị trí, sửa hiển thị |
| Test emulator | Bấm "Xác nhận" hai lần cùng lúc phải chỉ cộng kho **một lần** | Transaction + khoá chống trùng do client sinh ra |
| Bộ kiểm tra màu | Màu "chuyển khoản" gần như xám với người mù màu | Đổi màu, cập nhật design system |

### 7. Review & Ship

Phần ship đã sẵn sàng: script deploy, workflow tự deploy khi CI xanh, script kiểm tra production (trang có lên không, dữ liệu có bị chặn khi không có App Check không), và danh sách nghiệm thu thủ công trên iPhone trong [`docs/verification.md`](docs/verification.md).

## Khi yêu cầu thay đổi giữa chừng

Yêu cầu mới không đi thẳng vào code. Nó đi qua spec trước, như một PR riêng.

| Phiên bản spec | Thay đổi | Lý do |
|---|---|---|
| v1.2 | Bản đầu được duyệt | — |
| v1.3 | Thêm nút ＋ nhập hàng không hoá đơn (AC-23) | Nhiều hàng mua ở chợ không có hoá đơn |
| v1.4 | Bỏ mật khẩu; nhập tay chỉ ghi số lượng + tổng | Chủ dự án chốt phương án C |
| v1.5 | Thêm **Sổ nợ** (AC-24 → 26), tab thứ 5 | Mẹ hay bán thiếu cho khách quen |

Với Sổ nợ, AI hỏi lại hai câu trước khi viết spec: tiền trả nợ có bị tính hai lần vào doanh thu không, và đặt sổ nợ ở đâu. Câu trả lời được ghi vào spec, plan thêm Task 13, rồi mới tới code.

## Con số

| | |
|---|---|
| Thời gian từ spec đầu tiên tới bản sẵn sàng deploy | khoảng 15 giờ (04/12 22:55 → 05/12 13:22) |
| Pull request | 14, mỗi PR đều xanh CI trước khi merge |
| Task theo plan | 13 |
| Tiêu chí nghiệm thu | 26 (đối chiếu trong [`verification.md`](docs/verification.md)) |
| Test | 176 unit/component · 32 Firestore Rules · 27 lớp dữ liệu trên emulator · 17 luồng e2e × 2 trình duyệt |

## Những chỗ mình điều chỉnh so với quy trình gốc

Quy trình là khung, không phải luật cứng. Những chỗ làm khác đều có lý do:

- **Phase 4 (GitHub Issues) được gộp vào PR.** Với một người làm, một PR có mô tả đầy đủ (mục tiêu, AC, bằng chứng) đã làm đúng vai trò của issue mà không phải quản lý thêm một danh sách.
- **"Một phiên chat cho mỗi issue" được thay bằng "file là bộ nhớ".** Vì spec và plan đủ chi tiết, AI đọc lại file ở đầu mỗi task là đủ ngữ cảnh.
- **Stack đổi từ Supabase/Vercel sang Firebase.** Supabase hết slot miễn phí; Firebase Spark có sẵn AI (Gemini) và Hosting miễn phí.
- **AI không được đụng vào bí mật.** Khoá service account, đăng nhập Firebase, đổi tên repo, bấm merge: những việc đó do người làm. AI chuẩn bị sẵn và hướng dẫn từng bước.

## Bài học lớn nhất: quy trình đúng vẫn có thể ra sản phẩm sai

Khi cho mẹ dùng thử, mẹ nói app **hơi khó xài và nhiều thao tác**. Mẹ lớn tuổi, ít dùng công nghệ, và không muốn ngồi nhập liệu.

Quy trình đảm bảo app **đúng với spec**: 26/26 tiêu chí có bằng chứng. Nhưng spec được viết từ cách *mình* nghĩ mẹ sẽ dùng, chưa từ việc *quan sát* mẹ bán hàng. Vòng tiếp theo vì thế quay lại **Phase 1** với người dùng thật ngay từ đầu:

- [ ] Quan sát mẹ bán một buổi, tìm 1–2 việc mẹ hay quên nhất
- [ ] Spec v2.0: màn hình chính chỉ còn vài nút to, ưu tiên ghi bằng giọng nói
- [ ] Phần nhập kho, đếm kho, biểu đồ chuyển sang chế độ cho con (người quản lý)
- [ ] Thước đo: mẹ có tự mở app mỗi ngày trong 2 tuần không

## Dùng lại quy trình này

1. Đọc [`docs/sdlc-workflow.md`](docs/sdlc-workflow.md). Mỗi giai đoạn có sẵn một prompt chuẩn.
2. Cài các skill tương ứng cho trợ lý AI của bạn: `brainstorming`, `ui-ux-pro-max`, `writing-plans`, `ponytail` (cùng nhóm skill kiểm thử, review).
3. Bắt đầu bằng: *"Chạy Phase 1 theo SDLC Workflow cho dự án …"* và đừng cho AI viết code trước khi bạn duyệt spec.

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
