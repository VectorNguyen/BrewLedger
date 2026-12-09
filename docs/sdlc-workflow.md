# Quy trình Vibe Coding có kỷ luật (Human-in-the-Loop SDLC)

> **Bản gốc (v1) của quy trình dùng để làm app này.** Phiên bản mới, đầy đủ hơn (grill, critique, glossary, hooks, skill tự điều hướng) nằm ở [spec-first-template](https://github.com/VectorNguyen/spec-first-template).

Tài liệu này chuẩn hóa vòng đời phát triển phần mềm từ ý tưởng đến khi deploy production, kết hợp bộ **15 Skills** (`Superpowers`, `Ponytail`, `UI UX Pro Max`) và các công cụ thực tế (**Google Stitch / Figma**, **React / Vite / Tailwind**, **Supabase Cloud**, **GitHub CLI**, **Playwright MCP**, **Vercel**).

---

## 1. Nguyên tắc kỷ luật cốt lõi (Mandatory Rules)

1. **Không có Spec = Không có Code:** Tuyệt đối không viết code khi chưa chốt xong tài liệu đặc tả (`docs/spec.md`) và bộ tiêu chí nghiệm thu (`AC-01`, `AC-02`...).
2. **File trên ổ cứng là bộ nhớ duy nhất (Single Source of Truth):** Mọi quyết định quan trọng phải được lưu xuống `docs/spec.md` và `docs/plan.md` để duy trì ngữ cảnh xuyên suốt giữa các phiên chat.
3. **1 Issue = 1 Phiên chat mới:** Đóng phiên chat sau khi hoàn thành và commit xong mỗi Issue để giữ context window luôn sạch, tránh AI quên luật.
4. **Cấm dữ liệu giả âm thầm:** Không sử dụng `localStorage` hoặc mảng mock data cứng để thay thế persistence thật trên Supabase Cloud.
5. **Bằng chứng (Evidence) thay cho lời hứa:** Chỉ đánh dấu hoàn thành khi có kết quả chạy kiểm thử thực tế (unit test, build log, hoặc kiểm tra trình duyệt thật qua Playwright MCP).

---

## 2. Bản đồ tổng quan 7 giai đoạn

| Giai đoạn | Tên bước | Công cụ & Skill kích hoạt | Đầu ra (Artifact) | Chốt chặn (Human-in-the-Loop Gate) |
| :--- | :--- | :--- | :--- | :--- |
| **Phase 1** | **Discovery & Spec** | `brainstorming` | `docs/spec.md` (chứa bảng **AC ID**) | **Chưa viết code.** Duyệt từng câu hỏi và chốt Spec cuối. |
| **Phase 2** | **UI/UX Design** | **Google Stitch / Figma**, `ui-ux-pro-max`, `design-system`, `ui-styling`, `slides` | Wireframe + Design tokens + UI khung React | Duyệt bố cục, màu sắc và 5 trạng thái UI trước khi nối logic. |
| **Phase 3** | **Technical Planning** | `writing-plans`, `ponytail-audit` | `docs/plan.md` (chi tiết từng Task theo AC ID) | **Chưa code, chưa tạo Issue.** Duyệt kiến trúc, DB schema và quyết định thiếu. |
| **Phase 4** | **GitHub Backlog** | **GitHub CLI (`gh`)** / MCP | 10–12 GitHub Issues gắn AC ID | Duyệt bản nháp các Issue trước khi bấm tạo thật trên repo. |
| **Phase 5** | **Execution & TDD** | `executing-plans`, `ponytail`, `test-driven-development` | Mã nguồn sạch + Unit/Integration Test | Mỗi Issue làm trong 1 phiên chat, chỉ commit khi test pass. |
| **Phase 6** | **Verification E2E** | `verification-before-completion`, `systematic-debugging`, **Playwright MCP** | Báo cáo kiểm thử + Bằng chứng từng AC ID | Cấm báo "xong" bằng lời; phải đối chiếu đủ Evidence. |
| **Phase 7** | **Review & Ship** | `requesting-code-review`, `ponytail-review`, **Vercel** | Bản build sạch trên Vercel Production | Rà soát trùng lặp code, RLS bảo mật và nghiệm thu link live. |

---

## 3. Bộ 7 Prompt chuẩn hóa theo từng giai đoạn

### Phase 1: Discovery & Chốt Spec (`brainstorming`)
* **Khi nào dùng:** Bắt đầu dự án mới hoặc thêm tính năng lớn.
* **Prompt chuẩn:**
```text
Dùng skill brainstorming. Tôi muốn xây dựng [Tên dự án / Tính năng].
Hãy đọc codebase hiện tại (nếu có), sau đó hỏi tôi TỪNG CÂU HỎI QUAN TRỌNG MỘT (kèm so sánh 2-3 lựa chọn và trade-off) để làm rõ: đối tượng dùng, luồng chính, phân quyền, chống xung đột dữ liệu, edge cases và phạm vi MVP.
Quy tắc bắt buộc:
- Tuyệt đối chưa viết code, chưa tạo file nguồn và chưa tạo GitHub Issue.
- Nếu dự án đã có UI sẵn, giữ nguyên thiết kế hiện tại trừ khi tôi yêu cầu sửa.
Sau khi tôi chốt hết các câu hỏi, hãy tổng hợp thành tài liệu đặc tả chuẩn kèm danh sách tiêu chí nghiệm thu đánh mã AC-01, AC-02... lưu vào `docs/spec.md` và dừng lại chờ tôi duyệt.
```

---

### Phase 2: Thiết kế UI/UX & Prototype (`Google Stitch` + `ui-ux-pro-max`)
* **Khi nào dùng:** Sau khi chốt `docs/spec.md`, cần phác thảo giao diện trên Google Stitch/Figma hoặc dựng khung UI React/Tailwind.
* **Prompt chuẩn:**
```text
Dùng skill ui-ux-pro-max, design-system và ui-styling (dùng thêm skill slides nếu làm web trình chiếu).
Dựa trên `docs/spec.md` đã chốt và bản thiết kế từ Google Stitch / Figma (nếu tôi đính kèm ảnh hoặc mã xuất), hãy:
1. Thiết lập bộ design tokens thống nhất (màu semantic, typography, spacing, border-radius) — tuyệt đối tránh màu tím/hồng gradient mặc định của AI.
2. Dựng khung giao diện React/Vite + Tailwind CSS đầy đủ 5 trạng thái cho từng màn hình: Default, Loading (skeleton), Empty, Error và Hover/Focus.
3. Chưa nối logic backend phức tạp ở bước này; xuất giao diện để tôi review trực quan trước.
```

---

### Phase 3: Lập Kế hoạch Kỹ thuật (`writing-plans` + `ponytail-audit`)
* **Khi nào dùng:** Khi đã có `docs/spec.md` và khung UI, chuẩn bị thiết kế chi tiết trước khi chia task.
* **Prompt chuẩn:**
```text
Dùng skill writing-plans và ponytail-audit. Dựa trên `docs/spec.md` đã được duyệt, hãy lập kế hoạch triển khai kỹ thuật đầy đủ cho stack: React/Vite (Frontend), Supabase Cloud (PostgreSQL, Auth, RLS, RPC/Edge Functions) và Vercel (Hosting).
Yêu cầu bắt buộc:
- Quét toàn bộ thư mục `src/` hiện tại để tái sử dụng component, hook và utility có sẵn (nguyên tắc Ponytail).
- Chia kế hoạch thành các task nhỏ. Mỗi task phải ghi rõ: Mục tiêu, AC ID liên quan, Input/Output, File dự kiến tạo/sửa, Task phụ thuộc, Cách kiểm tra và Bằng chứng (Evidence) nghiệm thu.
- Cấm chỉ ghi chung chung "làm backend" hay "viết test".
- Cấm dùng `localStorage` hoặc mock data tĩnh để thay thế persistence thật trên Supabase.
- Liệt kê rõ các biến môi trường, cấu hình Supabase RLS/OAuth hoặc quyết định còn thiếu cần tôi cung cấp.
Lưu toàn bộ kế hoạch vào `docs/plan.md`, báo đường dẫn và dừng lại chờ tôi review (chưa code, chưa tạo issue).
```

---

### Phase 4: Chia nhỏ Backlog lên GitHub (`gh` CLI / MCP)
* **Khi nào dùng:** Sau khi duyệt xong `docs/plan.md`.
* **Prompt chuẩn:**
```text
Đọc repo GitHub hiện tại, kiểm tra quyền thực tế của `gh` CLI / GitHub tool và đọc danh sách issues/items đang mở để tránh trùng lặp.
Chuyển `docs/plan.md` đã duyệt thành 10–12 GitHub Issues độc lập, đề xuất sẵn bộ Labels (ví dụ: `feat`, `db`, `ui`, `security`, `e2e`) và Milestones.
Mỗi Issue phải có đủ cấu trúc:
- Objective & Scope
- AC ID liên quan (`AC-xx`)
- Dependency (`Blocked by #...`)
- Checklist Verify & Evidence bắt buộc phải nộp khi đóng issue.
Hiển thị toàn bộ bản nháp 10–12 issues ra màn hình cho tôi duyệt trước, tuyệt đối chưa chạy lệnh tạo issue thật lên GitHub.
```

---

### Phase 5: Thực thi từng Issue (`executing-plans` + `ponytail` + `TDD`)
* **Khi nào dùng:** Bắt đầu code từng Issue (lưu ý mở **1 phiên chat mới** cho mỗi Issue).
* **Prompt chuẩn:**
```text
Dùng skill executing-plans, ponytail và test-driven-development.
Hãy triển khai Issue #[Số thứ tự] bám sát `docs/plan.md` và `docs/spec.md`.
Quy tắc thực thi:
1. Audit trước khi tạo: Kiểm tra các file, hook, service và schema hiện có để tái sử dụng hoặc mở rộng, không đẻ file trùng lặp.
2. Viết test kiểm tra logic (bao gồm cả edge cases như chống trùng lịch, phân quyền RLS) song song với code.
3. Không dùng dữ liệu giả hardcode thay cho query Supabase thật.
Chạy toàn bộ unit/integration test và build kiểm tra lỗi TypeScript trước khi báo cáo.
```

---

### Phase 6: Kiểm thử thực tế E2E (`verification-before-completion` + `Playwright MCP`)
* **Khi nào dùng:** Ngay sau khi code xong một Issue hoặc một cụm tính năng liên thông.
* **Prompt chuẩn:**
```text
Dùng skill verification-before-completion và Playwright MCP.
Hãy khởi chạy ứng dụng trên localhost, mở trình duyệt thật qua Playwright để kiểm thử toàn bộ luồng người dùng của Issue #[Số thứ tự] khớp với các AC ID đã cam kết:
1. Kiểm tra cả luồng thành công (happy path), luồng báo lỗi, phân quyền người dùng khác nhau và dữ liệu lưu thực tế trên Supabase.
2. Nếu phát hiện lỗi hoặc console error, kích hoạt skill `systematic-debugging` để truy tận gốc nguyên nhân trước khi sửa.
3. Xuất báo cáo nghiệm thu gồm: Bảng đối chiếu từng AC ID (Pass/Fail), log chạy test/build và kết quả kiểm tra giao diện thực tế. Cấm báo hoàn thành nếu chưa có bằng chứng kiểm tra.
```

---

### Phase 7: Rà soát chéo & Deploy Production (`requesting-code-review` + `ponytail-review`)
* **Khi nào dùng:** Hoàn tất toàn bộ các Issue của MVP, chuẩn bị merge nhánh và đưa lên Vercel.
* **Prompt chuẩn:**
```text
Dùng skill requesting-code-review và ponytail-review.
Hãy rà soát toàn diện nhánh code hiện tại trước khi merge và deploy lên Vercel:
1. Kiểm tra code trùng lặp, component dư thừa, dead code và tối ưu tái sử dụng theo chuẩn Ponytail.
2. Kiểm tra bảo mật: Supabase RLS policies trên mọi bảng, không lộ `service_role` key hay secret ở client, validate input đầy đủ.
3. Chạy `npm run build` kiểm tra bundle sạch lỗi, đối chiếu lần cuối toàn bộ bảng AC ID trong `docs/spec.md` và hướng dẫn các biến môi trường cần cấu hình trên Vercel Dashboard để deploy.
```

---

## 4. Cách kích hoạt nhanh trong mọi phiên làm việc

- **Trên máy tính (VS Code, Claude Desktop, CLI):** Lưu nội dung này vào file `CLAUDE.md` chung của bạn (`~/.claude/CLAUDE.md`, trên Windows là `%USERPROFILE%\.claude\CLAUDE.md`). Khi bắt đầu bước nào, chỉ cần gõ ngắn gọn: *"Chạy Phase 1 theo SDLC Workflow cho dự án [Tên dự án]"*.
- **Trên Claude Web (`claude.ai`):** Tải file `SDLC_WORKFLOW.md` này vào mục **Ngữ cảnh (Project knowledge)** của Project `Global Dev Workspace` để dùng chung cho mọi cuộc trò chuyện.