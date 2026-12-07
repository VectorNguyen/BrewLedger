<div align="center">

<img src="public/logo.png" width="140" height="140" alt="Sổ Quán 007 Logo" />

# Sổ Quán 007

**A real-world product built with Spec-Driven Development (SDD): the human acts as Orchestrator, and AI executes each Issue in a clean session.**

*The spec and plan are the master map. Skills are the rules for each step. Evidence is the gate to move forward.*

[![CI](https://github.com/VectorNguyen/Local-cafe-007/actions/workflows/ci.yml/badge.svg)](https://github.com/VectorNguyen/Local-cafe-007/actions/workflows/ci.yml)

[Live Demo (Sandbox)](https://vectornguyen.github.io/Local-cafe-007/) · [Workflow](docs/sdlc-workflow.md) · [Spec (v1.10)](docs/spec.md) · [Plan](docs/plan.md) · [Design System](docs/design-system.md) · [Verification](docs/verification.md)

</div>

---

## Core Idea

When you let AI write code across one long chat thread, three things eventually break: it **forgets earlier decisions**, **fills gaps by guessing**, and **claims "done" without verifying**. Better prompting doesn't fix these three failure modes. Changing roles does.

In this project, I didn't "chat with AI to build an app." I acted as the **Orchestrator**:

1. Keep the **master map** on disk: [`docs/spec.md`](docs/spec.md) (*what* to build, *why*, and *how* to verify) and [`docs/plan.md`](docs/plan.md) (*how* to build it, broken into tasks with explicit interfaces).
2. Slice the map into **self-contained Issues**, each pointing to its exact spec sections, plan tasks, and acceptance criteria (`AC-xx`).
3. Open **a clean chat session for each Issue**, paired with the exact skills for that kind of work. AI doesn't need to remember anything outside the files.
4. Advance only on **evidence**: green CI, targeted tests for every AC, and real iPhone-sized screenshots (`390 × 844`).

What this repository demonstrates is not just a working app, but **a repeatable way to orchestrate AI so a real product can evolve cleanly** across 10 spec revisions (`v1.2 → v1.10`).

---

## The Product Today (v1.10)

**Sổ Quán 007** is a mobile-first bookkeeping web app built for my mom's coffee cart on iPhone 12 Safari. The current release (`v1.10`) enforces a strict **three-color brand palette — white, black, and gold** (`AC-45`), reserving red / amber / green strictly for inventory status badges (*Low stock / Restock soon / OK*).

Opening the app brings you straight to a **black-and-gold 3D coffee cart featuring the shop's logo** (`CAFÉ LA PAVONI 007`) — no login screen, no cluttered 5-tab bottom bar. My mom taps directly on objects on the cart to record entries inside bottom sheets without leaving the scene:

| Tap on | Opens right over the cart |
|---|---|
| **The cart** | **Today's Overview**: black card with gold digits for *Today's Profit*, Revenue · Expenses · Customer Debt totals, and low-stock alerts |
| **Fruit crates / coconuts** | **Inventory**: three circular black-and-gold actions — *Manual restock* (`＋ Add item` right inside the sheet), *Scan receipt* (AI parses → review inside the sheet), and *Voice*; low-stock items float to the top. The fruit count inside the 3D crates reflects real stock levels |
| **Cash jar on the counter** | **Cash & Debt Ledger**: *Voice entry*; toggle seamlessly between *Today's Cash* (cash, bank transfer, expenses, auto-saved in place) and *Customer Debt* (record credit sales or payments right inside the sheet) |

From the cart, three clean standalone screens open without a tab bar (tap `‹` to return to the cart):

- **Overview (`/tong-quan`)**: `Week / Month` toggle, Revenue (gold) · Expense (ash gray) · Profit line (black — leaves unrecorded days blank instead of dropping to 0), 6-month trend, and estimated units sold.
- **Inventory by Category (`/kho`)**: category grid (*Coffee, Juice, Fruit, Baozi, Other*) with low-stock indicators; tap a category to inspect items and open **Stock Count** (`/kho/dem`).
- **Voice Entry (`/noi`)**: speak a single natural Vietnamese sentence like *"cash 1.6 million, restock 5 packs of salted-egg baozi, Uncle Ba owes 25k"* — AI splits it into individual actions and always shows a **"Please review before saving"** confirmation card first.

<div align="center">
<table>
  <tr>
    <td align="center"><img src="docs/screenshots/xe-cafe.png" width="190" alt="Home screen: black and gold 3D coffee cart" /><br/><sub><b>3D Coffee Cart (/)</b></sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-tong-quan.png" width="190" alt="Tap cart: Today's Overview sheet" /><br/><sub><b>Tap Cart → Overview</b></sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-kho.png" width="190" alt="Tap fruit crates: Inventory sheet" /><br/><sub><b>Tap Crates → Inventory</b></sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-tien.png" width="190" alt="Tap cash jar: Cash and Debt sheet" /><br/><sub><b>Tap Jar → Cash &amp; Debt</b></sub></td>
  </tr>
</table>
</div>

---

## Operating Model

```mermaid
flowchart TB
  subgraph O["👤 Orchestrator (Human)"]
    MAP[("Master Map<br/>spec.md · plan.md<br/>design-system.md")]
    GATE{"Approval Gate<br/>Enough evidence?"}
  end
  MAP -- "slice into Issue<br/>(AC + plan section + files)" --> ISSUE["Issue #N<br/>self-contained"]
  ISSUE -- "open clean session<br/>+ standard prompt + skills" --> S["🤖 AI Session for Issue #N<br/>ponytail · TDD · verification"]
  S -- "branch + PR<br/>tests, CI, screenshots" --> GATE
  GATE -- "pass → merge,<br/>close Issue" --> MAP
  GATE -- "needs fixes" --> S
  NEW["New request /<br/>mom's feedback"] -- "brainstorming<br/>→ spec v+1" --> MAP
```

Three rules keep this model stable across every iteration:

| Rule | Why it matters |
|---|---|
| **Map changes first, code changes second.** Every new request becomes a new `spec.md` version, then a new `plan.md` task, then an Issue and code. | The next AI session reads files, not chat history. Any decision not written down effectively doesn't exist. |
| **One Issue, one clean session, one PR.** | Context stays focused; AI never drags stale assumptions from earlier tasks; every PR is independently reviewable. |
| **No evidence, no moving on.** | *"Probably works"* is not a valid state. Only *green* or *red*, backed by tests and real screenshots. |

### Decision Boundaries

| Orchestrator (Human) decides | AI (inside the Issue session) decides |
|---|---|
| Who the product serves, what problem it solves, and what counts as failure | Smallest implementation that satisfies the tests |
| Choosing among AI-proposed options with explicit trade-offs | Variable names and internal function structure within task scope |
| Approving specs, designs, plans, and merge decisions | Fixing bugs surfaced by tests or screenshots |
| Anything touching secrets: keys, logins, repo permissions, production deploys | Proposing next steps along with risks |

---

## Seven Phases, Each Paired with Purpose-Built Skills

The complete workflow and ready-to-use prompts for every phase live in [`docs/sdlc-workflow.md`](docs/sdlc-workflow.md).

| Phase | Skills | Why these skills | Output | Approval Gate |
|---|---|---|---|---|
| **1. Discovery & Spec** | `brainstorming` | Enforces a **hard gate**: no code before spec sign-off. Forces AI to ask **one question at a time** with 2–3 options and trade-offs instead of guessing. | [`spec.md`](docs/spec.md) (`v1.10`) with 44 criteria (`AC-01 → AC-45`) | Approve each choice and final spec |
| **2. UI/UX Design** | `ui-ux-pro-max` + Stitch | Fixed priority order: **accessibility → touch targets → performance**, tailored for an older non-technical user. Design system first, screens second. | [`design-system.md`](docs/design-system.md), 13 Stitch screens, 3D cart prototype | Approve palette, type, layout, 5 UI states |
| **3. Technical Plan** | `writing-plans` + `ponytail` | Written **for someone who has never seen the repo**, making each task a self-contained handoff package. `ponytail` trims unnecessary complexity. | [`plan.md`](docs/plan.md): 17 tasks | Approve architecture, schema, interfaces |
| **4. Backlog** | `gh` CLI | Converts each task into an Issue / PR with AC IDs, dependencies, and an evidence checklist. | Standardized Issues / PRs | Approve scope before execution |
| **5. Execution** | `ponytail` + TDD | **Smallest change that fully solves the task**, while **never cutting** validation, security, or accessibility. Tests are written alongside code. | 1 branch + 1 PR per change | Green tests before commit |
| **6. Verification** | `verification-before-completion`, Playwright, emulator | **No verbal "done" claims.** Runs real browsers (`390 × 844`, Chromium & WebKit) against Firebase emulators. | 3-job CI (`check`, `rules`, `e2e`), screenshots, [`verification.md`](docs/verification.md) | Verify full AC checklist |
| **7. Review & Ship** | review + deploy | Audits duplication, security, secrets, and final AC coverage before release. | Deploy workflow & production check script | Live sign-off on iPhone 12 |

---

## Deliberate Use of Skills

Skills are not magic prompts to "make AI smarter." Each skill is **a concrete set of constraints** applied to a specific kind of work:

- **`brainstorming` — uncovering what the user actually needs:** Asks one question at a time with explicit trade-offs. For instance, when we chose **no password/PIN** (so my mom wouldn't get locked out), the risk of open-link access was recorded directly in the spec alongside mitigations (App Check, Firestore Rules, `noindex`). Across 9 evolutions (`v1.2 → v1.10`), every change was written into the spec and approved before touching code.
- **`ui-ux-pro-max` — designing by priority:** Text ≥ 16 px, touch targets ≥ 44 px, every status paired with both an icon and label (never color alone), and zero horizontal scroll at 390 px (enforced by automated E2E tests). When `v1.10` locked the palette to white, black, and gold (`AC-45`), updating centralized CSS tokens updated every screen consistently.
- **`writing-plans` — clean-session handoff packages:** Every task in [`plan.md`](docs/plan.md) lists its AC IDs, exact files to touch, an **Interfaces** block (what it consumes from prior tasks and exposes to next tasks), concrete test assertions straight from the spec (`estimateSold(30, 20, 10) === 40`), a **Review Focus** section (pasting `1.650.000 đ`, logging at 00:30, double-tapping Confirm…), and required evidence.
- **`ponytail` — smallest change that suffices:** Reuse before adding new code. Receipt scanning and voice entry share the same item-matching, unit-conversion, and restock transaction logic; cart bottom sheets reuse tested forms and hooks instead of duplicating flows; the 3D scene uses vanilla `three` in a lazy-loaded chunk without pulling in React Three Fiber.

### Sample Clean-Session Handoff Prompt

```text
Use the executing-plans, ponytail, and test-driven-development skills.
Implement Issue #9 (Task 9: AI receipt scanning) following docs/plan.md and docs/spec.md.
AC: AC-05 … AC-11. Interfaces: reuse toBase, matchItem (Task 3), applyPurchase (Task 4).
1. Audit before creating: reuse existing files, hooks, and services; no duplicates.
2. Write tests alongside code, including all Review Focus edge cases.
3. Never substitute mock data for the real database.
Run the full test suite and build before reporting; include the AC table and evidence.
```

---

## What Evidence Actually Caught

The *"no evidence, no moving on"* gate repeatedly caught real bugs that code review alone would miss:

| Evidence | Bug Caught | Fix |
|---|---|---|
| E2E on Firebase emulator | Scanning a receipt right after opening the app sent an **empty item list** to AI before Firestore finished loading | Disable scan button until initial data loads |
| `390 × 844` screenshots | Charts rendered **blank** mid-animation; stat cards clipped; toast overlapped the `＋` button | Disable chart animations; refine card layout and toast placement |
| Transaction test | Double-tapping Confirm **simultaneously** risked adding stock twice | Atomic transaction with client-generated idempotency key |
| Colorblindness audit (`dataviz`) | The "bank transfer" color looked nearly identical to gray under color-vision deficiency | Updated chart color token in the design system |
| `npm run build` bundle inspection | `three` was bundled into the initial `vendor` chunk, slowing every screen | Code-split `three` so it loads only on the 3D cart route |
| Built-app interaction capture | Tapping the **cash jar** opened Overview because the cart's bounding hitbox swallowed the jar | Prioritize raycasting smaller interactive objects over the cart body |
| CI E2E (no GPU) | Continuous 3D render loop caused **screenshot timeouts past 30s** | Render on demand when *Reduced Motion* is enabled (also saves iPhone battery) |
| v1.9 chart screenshot review | Unrecorded days caused the **Profit** line to plunge to 0, falsely looking like a loss | Leave unrecorded days gapped on the Profit line (PR `#21`) |

---

## Product Evolution from Real-World Feedback

Every piece of feedback from my mom trying the app went back to **Phase 1 (Spec)** instead of being hot-patched into code:

| Spec | Key Change | Process |
|---|---|---|
| **v1.2** | First approved release (AI receipt scan, inventory, cash ledger, overview) | `brainstorming` → spec → design → plan |
| **v1.3** | Added `＋` button for manual restocking without a receipt (`AC-23`) | Spec → plan → task |
| **v1.4** | Removed password/PIN; manual restock requires only quantities + total bill | Spec update → code + tests |
| **v1.5** | Added **Customer Debt Ledger** (`AC-24 → AC-26`) | `brainstorming` (2 questions to prevent double-counting revenue) → Task 13 |
| **v1.6** | Mom found too many taps → made a large **"Speak to Record"** mic button the home screen (`AC-27 → AC-31`) | Spec → Task 14 → PR |
| **v1.7** | Replaced home with a **3D coffee cart** where tapping objects opens workflows; moved voice to `/noi` (`AC-32 → AC-37`) | Approved 3D prototype → spec → Task 15 |
| **v1.8** | Upgraded cart to **black & gold with shop logo**; moved manual restock, receipt review, cash, and debt directly into cart sheets (`AC-38 → AC-41`) | Spec → Task 16 → shared form extraction |
| **v1.9** | **Removed the 5-tab bottom bar**; turned Overview into Week/Month charts and Inventory into a category grid (`AC-42 → AC-44`) | Spec → Task 17 → PR `#20` |
| **v1.10** | Fixed Profit line to leave unrecorded days blank (PR `#21`); unified the entire UI to **3 colors: white, black, and gold** (`AC-45`, PR `#22`) | Spec → design tokens → PR `#21`, `#22` |

---

## By the Numbers (as of v1.10)

| Metric | Value |
|---|---|
| Time from first spec to deploy-ready baseline | ~15 hours for the initial foundation, followed by continuous feedback iterations |
| Spec version & acceptance criteria | **Spec v1.10** · **44 ACs** (`AC-01 → AC-45`, no `AC-22`), tracked in [`verification.md`](docs/verification.md) |
| Delivery volume | **17 tasks** in `plan.md` · **22 merged PRs** (100% green CI prior to merge) |
| Automated CI (3 jobs) | `check` (lint, typecheck, unit/component tests, build) · `rules` (Firestore Rules + data layer on emulator) · `e2e` (Playwright `390 × 844`, Chromium & WebKit) |

---

## Lessons Learned & Honest Notes

- **A passing spec doesn't guarantee an effortless product:** `v1.5` passed all 26 criteria at the time, yet when my mom tried it, she still felt there were *too many taps*. The initial spec reflected how *I* imagined she would use it, not the real rhythm of running a coffee cart. The real payoff of SDD wasn't guessing perfectly on try one — it was that **every pivot (`v1.6 → v1.10`) flowed through spec, plan, tests, and screenshots**, letting the product evolve rapidly without breaking existing behavior.
- **First-pass pragmatism:** During the initial build sprint, several tasks ran sequentially rather than in strictly isolated sessions; the workflow held up because `plan.md` was already written as self-contained task packages. From `v1.6 → v1.10`, every change went through its own branch and PR.
- **Documented stack change:** The template workflow used Supabase/Vercel, but after hitting Supabase free-tier limits we switched to **Firebase Spark ($0)** and recorded the decision and trade-offs in `spec.md` before writing code.
- **Human-only boundaries & shop privacy:** Service account keys, Firebase login, repo permissions, App Check enforcement, and final merges always remain human-controlled. The live production URL used daily by my mom's shop is kept private so real bookkeeping data stays protected; the public [Live Demo](https://vectornguyen.github.io/Local-cafe-007/) runs in an isolated in-memory sandbox (`VITE_DEMO_MODE=1`) with sample data and simulated AI responses.
- **Real-world validation on mom's iPhone 12:**
  - [x] `v1.6 → v1.10`: Voice entry, black-and-gold 3D coffee cart, in-sheet recording, tab-bar removal, Week/Month charts, category inventory, 3-color white–black–gold palette.
  - [ ] Live acceptance of `v1.10` on my mom's iPhone 12 Safari and 2 weeks of daily bookkeeping habit tracking.

---

## Reuse This Approach

1. Grab [`docs/sdlc-workflow.md`](docs/sdlc-workflow.md) as the process template with all 7 standard prompts.
2. Pair it with focused skills: `brainstorming`, `ui-ux-pro-max`, `writing-plans`, `ponytail`, plus TDD and verification skills.
3. Keep `spec.md` and `plan.md` as the single source of truth in the repo, and start every new feature from Phase 1 rather than jumping straight into code.

---

<details>
<summary><b>Appendix 1: Real v1.10 Screenshots (390 × 844, captured automatically in CI)</b></summary>

<br/>

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/xe-cafe.png" width="175" alt="3D Coffee Cart" /><br/><sub>3D Coffee Cart (/)</sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-tong-quan.png" width="175" alt="Overview sheet on cart" /><br/><sub>Overview Sheet</sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-kho.png" width="175" alt="Inventory sheet on cart" /><br/><sub>Inventory Sheet</sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-nhap-tay.png" width="175" alt="Manual restock inside Inventory sheet" /><br/><sub>In-Sheet Restock</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/xe-cafe-tien.png" width="175" alt="Today's Cash sheet on cart" /><br/><sub>Today's Cash</sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-so-no.png" width="175" alt="Customer Debt sheet on cart" /><br/><sub>In-Sheet Debt</sub></td>
    <td align="center"><img src="docs/screenshots/so-no-chi-tiet.png" width="175" alt="Customer debt detail" /><br/><sub>Debt History Detail</sub></td>
    <td align="center"><img src="docs/screenshots/noi-de-ghi.png" width="175" alt="Voice entry screen" /><br/><sub>Voice Entry (/noi)</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/noi-de-ghi-xac-nhan.png" width="175" alt="Voice confirmation card before saving" /><br/><sub>Pre-Save Confirmation</sub></td>
    <td align="center"><img src="docs/screenshots/tong-quan-tuan.png" width="175" alt="Weekly overview charts" /><br/><sub>Weekly Overview</sub></td>
    <td align="center"><img src="docs/screenshots/kho-danh-muc.png" width="175" alt="Inventory category grid" /><br/><sub>Inventory Categories</sub></td>
    <td align="center"><img src="docs/screenshots/kho-chi-tiet.png" width="175" alt="Items inside Fruit category" /><br/><sub>Category Items</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/dem-kho.png" width="175" alt="Stock count screen" /><br/><sub>Stock Count (/kho/dem)</sub></td>
    <td align="center"><img src="docs/screenshots/tong-quan-thang.png" width="175" alt="Monthly and 6-month overview charts" /><br/><sub>Monthly Overview</sub></td>
    <td></td>
    <td></td>
  </tr>
</table>

</details>

<details>
<summary><b>Appendix 2: Running & Testing Locally</b></summary>

<br/>

**Tech Stack:** React 19, TypeScript, Tailwind CSS v4, Three.js (3D cart, lazy-loaded chunk), Firebase (Firestore, Anonymous Auth, App Check, Firebase AI Logic with Gemini, Hosting), Vitest, Playwright, GitHub Actions. Requires Node 24 and Java 21 (for Firebase Emulator).

| Route | Screen |
|---|---|
| `/` | 3D Coffee Cart (non-WebGL fallback: 3 large buttons) |
| `/noi` | Voice Entry |
| `/tong-quan` | Overview: Weekly / Monthly / 6-month charts |
| `/kho` · `/kho?nhom=…` · `/kho/dem` | Inventory by category, category items, stock count |
| `/cai-dat` | Settings: alert thresholds, categories, expense types |

```bash
npm ci
npx firebase emulators:start --only auth,firestore --project demo-cafe007
VITE_USE_EMULATOR=1 npm run dev        # in another terminal

npm run lint && npm run typecheck && npm test    # check job
npm run test:rules                               # rules job (emulator)
npx playwright test                              # e2e job (requires emulator + VITE_USE_EMULATOR=1 build)
npm run deploy                                   # build + deploy Hosting & Firestore rules
```

</details>

---

**Author:** Vector Nguyen ([@VectorNguyen](https://github.com/VectorNguyen)) · built for my mom and Cà Phê 007.
