<div align="center">

<img src="public/logo.png" width="120" height="120" alt="Sổ Quán 007 Logo" />

# Sổ Quán 007 — Mobile Bookkeeping App for My Mom's Coffee Cart

[![Live Demo](https://img.shields.io/badge/Try_Live_Demo-GitHub_Pages-111111?style=for-the-badge&logo=githubpages&logoColor=white)](https://vectornguyen.github.io/Local-cafe-007/)
[![CI](https://img.shields.io/github/actions/workflow/status/VectorNguyen/Local-cafe-007/ci.yml?style=for-the-badge&label=CI)](https://github.com/VectorNguyen/Local-cafe-007/actions/workflows/ci.yml)

[Why I Built It](#why-i-built-it) · [Features & Screenshots](#features--screenshots) · [How It Was Built](#how-it-was-built) · [What Evidence Caught](#what-evidence-caught) · [Lessons & Honest Notes](#lessons--honest-notes) · [Spec (v1.10)](docs/spec.md)

</div>

> **TL;DR:** **Sổ Quán 007** is a zero-login, mobile-first bookkeeping app built for my mom's coffee cart on iPhone Safari — featuring an interactive black-and-gold 3D coffee cart, AI receipt scanning, voice-to-ledger recording, low-stock alerts, and customer debt tracking. Built with React 19, TypeScript, Three.js, Tailwind CSS, and Firebase (Firestore, Auth, App Check, Gemini AI) at \$0/month using my [Spec-Driven + Human-in-the-Loop AI workflow](https://github.com/VectorNguyen#-how-i-build).

---

## Why I Built It

Running a busy street-side coffee cart means bookkeeping happens with wet hands between customers, on a single iPhone:

- **Handwriting receipts & daily cash is slow and error-prone** — easy to forget small expenses, supplier deliveries, or regular customers buying on credit.
- **Standard POS apps have too many taps and tiny text** — designed for cashiers behind a counter, not an older shop owner who just wants to snap a receipt or speak a quick summary.
- **No visibility into stock or profit** — hard to tell which items are about to run out or whether the week was actually profitable.

---

## Features & Screenshots

Opening the app goes straight to a **black-and-gold 3D coffee cart featuring the shop's logo** (`CAFÉ LA PAVONI 007`) — no login wall, no cluttered 5-tab bar. Every core action opens right inside a bottom sheet when tapping objects on the cart:

| Tap on | Opens right over the cart |
|---|---|
| **The cart** | **Today's Overview:** black card with gold digits for *Today's Profit*, Revenue · Expenses · Customer Debt totals, and low-stock alerts |
| **Fruit crates / coconuts** | **Inventory:** *Manual restock* (`＋ Add item` in-sheet), *Scan receipt* (AI parses → review in-sheet), and *Voice*; low-stock items float to the top and the fruit inside the 3D crates reflects real stock |
| **Cash jar** | **Cash & Debt Ledger:** *Voice entry*, auto-saved *Today's Cash* (cash, bank transfer, expenses), and *Customer Debt* (credit sales & repayments in-sheet) |

Three clean standalone screens open from the cart (no tab bar; tap `‹` to return): **Overview (`/tong-quan`)** with Week / Month / 6-month charts, **Inventory by Category (`/kho`)** with Stock Count (`/kho/dem`), and **Voice Entry (`/noi`)** where one natural sentence (*"cash 1.6 million, restock 5 packs of baozi, Uncle Ba owes 25k"*) is parsed by AI and always requires tapping **"Confirm & Save"** first.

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

## How It Was Built

This project evolved across **10 spec revisions (`v1.2 → v1.10`)** using structured AI workflow guardrails (discovery before code, accessibility-first UI, self-contained task plans, minimal-change implementation, and automated browser verification). The full reusable playbook lives in [`docs/sdlc-workflow.md`](docs/sdlc-workflow.md).

### My Role vs. AI

| What I decided (Orchestrator) | What AI executed |
|---|---|
| Real user constraints (no password/PIN, \$0 Firebase Spark tier, 3-color white–black–gold palette) | Asked clarifying questions with trade-offs and drafted updated specs & plans |
| Evaluated real feedback from my mom after every release and triggered spec pivots (`v1.6 → v1.10`) | Implemented one scoped Issue per clean session with unit, rules, and E2E tests |
| Owned all secrets, Firebase setup, App Check enforcement, and PR merge gates | Fixed bugs surfaced by CI, Firestore Rules tests, and `390 × 844` screenshots |

### Key Project-Specific Decisions

- **Zero-password UX with compensating controls:** My mom couldn't reliably remember a PIN, so we dropped login UI (`v1.4`) and documented the trade-off alongside compensating controls (Firebase Anonymous Auth, App Check, strict Firestore Rules, `noindex`, and keeping the real shop URL private).
- **Isolated public Live Demo (`VITE_DEMO_MODE=1`):** The public [Live Demo](https://vectornguyen.github.io/Local-cafe-007/) swaps out the data and AI layers at build time so **zero Firebase or Gemini code is bundled** — visitors explore realistic sample data in memory without ever touching the real shop.
- **No raw image or audio storage:** Receipt photos and voice recordings stay strictly in memory, are sent once to Gemini for structured extraction, and are immediately discarded (verified by automated tests).
- **Evolved from mom's real feedback (`v1.5 → v1.10`):** When `v1.5` felt like *"too many taps"*, feedback went back into the spec: `v1.6` added voice recording → `v1.7` introduced the 3D coffee cart → `v1.8` moved all forms directly into cart sheets → `v1.9` removed the 5-tab bar → `v1.10` locked the UI to white, black, and gold (`AC-45`).

---

## What Evidence Caught

Every PR runs 3 automated CI jobs (`check`, `rules`, `e2e` on Chromium & WebKit at `390 × 844`). That evidence gate caught bugs code review alone missed:

| Evidence | Real Bug Caught | Fix |
|---|---|---|
| E2E on Firebase emulator | Scanning a receipt right after opening sent an **empty item list** before Firestore finished loading | Disabled scan button until initial data finishes loading |
| `390 × 844` screenshots | Charts rendered blank mid-animation; stat cards clipped; toast overlapped the `＋` button | Disabled chart animations and adjusted card & toast layout |
| Transaction concurrency test | Double-tapping Confirm risked adding restock quantities twice | Atomic Firestore transaction with client-generated idempotency key |
| Colorblindness audit | "Bank transfer" color looked nearly identical to gray under color-vision deficiency | Updated chart color token in [`docs/design-system.md`](docs/design-system.md) |
| Bundle inspection (`npm run build`) | `three` was bundled into the initial `vendor` chunk, slowing every route | Code-split `three` into a lazy-loaded chunk for the 3D cart only |
| Built-app interaction test | Tapping the **cash jar** opened Overview because the cart hitbox swallowed the jar | Prioritized raycasting smaller interactive objects over the cart body |
| CI headless E2E (no GPU) | Continuous 3D render loop timed out screenshots past 30s | Rendered on demand under *Reduced Motion* (also saves iPhone battery) |
| v1.9 chart screenshot review | Unrecorded days caused the **Profit** line to drop to 0, falsely looking like a loss | Left unrecorded days gapped on the Profit line (PR `#21`) |

---

## Lessons & Honest Notes

- **Passing the spec doesn't guarantee an effortless product:** `v1.5` passed all 26 acceptance criteria at the time, yet my mom still found it had too many steps. The payoff of Spec-Driven Development wasn't getting UX perfect on try one — it was being able to pivot cleanly through `v1.6 → v1.10` without breaking existing behavior.
- **Shop privacy vs. public demo:** The real production URL my mom uses daily is intentionally kept private. The public [Live Demo](https://vectornguyen.github.io/Local-cafe-007/) runs in an isolated in-memory sandbox with simulated AI drafts (reload to reset).
- **Known limitations & open validation:**
  - The initial baseline sprint ran several tasks sequentially rather than in strictly separate chat sessions; from `v1.6` onward every change went through its own branch and PR.
  - Final 2-week daily habit validation of `v1.10` on my mom's iPhone 12 Safari is still in progress.

---

<details>
<summary><b>Process Details, Evolution &amp; Numbers (v1.10)</b></summary>

<br/>

- **Spec & Verification:** Spec `v1.10` · **44 acceptance criteria** (`AC-01 → AC-45`, no `AC-22`) tracked in [`docs/verification.md`](docs/verification.md).
- **Delivery:** 17 planned tasks in [`docs/plan.md`](docs/plan.md) · 25+ merged PRs (100% green 3-job CI prior to merge) · ~15 hours from first spec to deploy-ready baseline.
- **Workflow Playbook:** Full 7-phase process & prompt templates in [`docs/sdlc-workflow.md`](docs/sdlc-workflow.md).

</details>

<details>
<summary><b>Full Screenshot Gallery (v1.10 · 390 × 844 · Captured in CI)</b></summary>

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
<summary><b>Tech Stack · Run Locally · Tests</b></summary>

<br/>

**Tech Stack:** React 19, TypeScript, Tailwind CSS v4, Three.js (lazy-loaded 3D cart), Firebase (Firestore, Anonymous Auth, App Check, Firebase AI Logic with Gemini, Hosting), Vitest, Playwright, GitHub Actions. Requires Node 24 and Java 21 (for Firebase Emulator).

```bash
npm ci
npx firebase emulators:start --only auth,firestore --project demo-cafe007
VITE_USE_EMULATOR=1 npm run dev        # in another terminal (or VITE_DEMO_MODE=1 npm run dev for standalone sandbox)

npm run lint && npm run typecheck && npm test    # check job
npm run test:rules                               # rules job (Firestore Rules + data layer)
npx playwright test                              # e2e job (Chromium & WebKit at 390 × 844)
npm run deploy                                   # build + deploy Hosting & Firestore rules
```

</details>

---

**Author:** Vector Nguyen ([@VectorNguyen](https://github.com/VectorNguyen)) · built for my mom and Cà Phê 007.
