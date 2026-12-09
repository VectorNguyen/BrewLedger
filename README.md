<div align="center">

<img src="public/logo-007.png" width="120" height="120" alt="Sổ Quán logo" />

# Sổ Quán

### My mom's paper notebook, rebuilt as an app she can tap.

**A mobile bookkeeping web app for my mom's small coffee shop: stock, cash, expenses and customer debts in one place. She taps objects on a 3D model of the shop's coffee cart, scans receipts with AI, or simply says what happened.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-111111?style=for-the-badge&logo=githubpages&logoColor=white)](https://vectornguyen.github.io/mom-cafe-app/)
[![CI](https://img.shields.io/github/actions/workflow/status/VectorNguyen/mom-cafe-app/ci.yml?style=for-the-badge&label=CI)](https://github.com/VectorNguyen/mom-cafe-app/actions/workflows/ci.yml)
[![React](https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white)](https://react.dev)
[![Firebase](https://img.shields.io/badge/Firebase-Firestore_+_Gemini-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com)
[![Three.js](https://img.shields.io/badge/Three.js-3D_cart-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org)

[**Try the demo**](https://vectornguyen.github.io/mom-cafe-app/) · [Features](#-what-it-does) · [How it was built](#-how-it-was-built) · [What the tests caught](#-what-the-tests-caught) · [How it turned out](#-how-it-turned-out) · [Run it locally](#-getting-started)

[Spec v1.10](docs/spec.md) · [Plan](docs/plan.md) · [Verification](docs/verification.md) · [Design system](docs/design-system.md) · [Workflow playbook](docs/sdlc-workflow.md)

</div>

---

## 💡 The problem

My mom runs a small coffee shop from home. Every day she:

- checks what is running low (coffee, milk, fruit, coconuts, buns…),
- notes the day's expenses and counts the cash at closing,
- keeps track of regular customers who buy on credit and pay later,

and writes all of it by hand in a paper notebook. Totals are worked out on a calculator, and finding how much someone owes means flipping back through pages.

**Sổ Quán puts that notebook on her iPhone**, with no login, no typing-heavy forms, and three ways to record things: tap, scan a receipt, or speak.

---

## 🎮 Try it in a minute

Open the [**Live Demo**](https://vectornguyen.github.io/mom-cafe-app/) on a phone. It runs on sample data in your browser only, never touches the real shop, and resets when you reload.

1. You land on the **3D coffee cart**. Drag to turn it.
2. Tap the **counter** to see today's profit, revenue, expenses, debts and low-stock alerts.
3. Tap the **fruit crates** to restock by hand or scan a receipt (the demo returns a simulated AI draft).
4. Tap the **cash jar** to record today's cash and customer debts.
5. Open **Voice entry** and try one sentence like *"cash 1.6 million, restock 5 packs of buns, Uncle Ba owes 25k"*.

---

## ✨ What it does

<div align="center">
<table>
  <tr>
    <td align="center"><img src="docs/screenshots/xe-cafe.png" width="190" alt="Home screen: black and gold 3D coffee cart" /><br/><sub><b>3D coffee cart (home)</b></sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-tong-quan.png" width="190" alt="Tap the counter: today's overview" /><br/><sub><b>Counter → Today</b></sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-kho.png" width="190" alt="Tap the fruit crates: inventory" /><br/><sub><b>Crates → Inventory</b></sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-tien.png" width="190" alt="Tap the cash jar: cash and debts" /><br/><sub><b>Jar → Cash &amp; debts</b></sub></td>
  </tr>
</table>
</div>

### 1. Tap the shop instead of menus
- The home screen is a black-and-gold **3D model of the shop's coffee cart**, carrying the shop's logo. No login wall, no tab bar.
- Each object opens its job in a sheet right over the cart:

  | Tap on | Opens |
  |---|---|
  | **The counter** | **Today:** profit in large gold digits, revenue, expenses, total customer debt, and low-stock alerts |
  | **Fruit crates / coconuts** | **Inventory:** restock by hand, scan a receipt, or speak; low-stock items float to the top, and the fruit inside the 3D crates follows the real stock |
  | **The cash jar** | **Cash & debts:** today's cash, bank transfers and expenses (saved automatically), plus credit sales and repayments per customer |

### 2. Restock from a photo of the receipt
- Take a photo of a supplier receipt: **Gemini** reads the items, quantities and prices, matches them to the shop's items, and converts units (e.g. packs → pieces).
- Nothing is saved until she reviews the draft and taps confirm.
- For market purchases without a receipt (coconuts, ice, fruit), she enters quantity and total by hand.

### 3. Just say it
- **Voice entry:** one natural sentence can record cash, a restock and a customer's debt at once.
- The AI turns it into a draft card, and she always taps **"Confirm & Save"** before anything changes.

### 4. Customer debts without flipping pages
- Each regular customer has a running balance and a full history of credit sales and repayments.

### 5. See how the shop is doing
- **Overview** with week, month and 6-month charts for revenue, expenses and profit. Days with no records are left as gaps, so they never look like a loss.
- **Inventory by category** and a **stock count** screen to correct the numbers after checking the fridge.

### 6. Private by design
- No password to forget: the phone signs in silently, and **App Check** plus strict Firestore rules make sure only the app itself can read or write the shop's data or call Gemini.
- **Receipt photos and voice recordings are never stored.** They stay in memory, are sent once to Gemini, and are discarded (checked by an automated test).
- The real shop's URL is private and not indexed; the public demo is a separate build that contains no Firebase or Gemini code at all.

---

## 🛠️ How it was built

I built this with **Spec-Driven Development and AI**: I wrote the specs, made every product decision and reviewed the evidence; AI wrote the code, one scoped task per clean session. The full reusable process is in [`docs/sdlc-workflow.md`](docs/sdlc-workflow.md).

| Step | What happened | Output |
|---|---|---|
| **1. Discover** | Watched how my mom actually keeps the books, listed her real constraints: iPhone only, no password she has to remember, \$0 running cost, Vietnamese everywhere. | Ideas and scope |
| **2. Spec** | Wrote goals, scope, business rules, data and offline cases, and acceptance criteria, all versioned (`v1.2 → v1.10`, now **44 criteria**). | [`docs/spec.md`](docs/spec.md) |
| **3. Design** | Prototyped screens from a written prompt, reviewed them for accessibility and colour-blindness, and recorded the tokens. | [`docs/stitch-prompt.md`](docs/stitch-prompt.md), [`docs/design-system.md`](docs/design-system.md) |
| **4. Plan** | Broke the work into 17 self-contained tasks, each with its own tests. | [`docs/plan.md`](docs/plan.md) |
| **5. Build** | One branch and pull request per task; a PR merges only on green CI and real phone-size screenshots. | 30 merged PRs |
| **6. Verify** | Every acceptance criterion is mapped to the test that proves it. | [`docs/verification.md`](docs/verification.md) |
| **7. Listen and iterate** | After each release my mom used it, and her feedback went back into the spec. | Spec `v1.5 → v1.10` |

### How my mom's feedback changed the app

| Version | What changed and why |
|---|---|
| `v1.5` | Five-tab app with buttons and forms. It passed every acceptance criterion, but mom said it took **too many taps**. |
| `v1.6` | Voice entry: say it instead of typing it. |
| `v1.7` | Home screen became a **3D coffee cart**: tap familiar objects instead of reading menus. |
| `v1.8` | Black-and-gold cart with the shop's logo; every form opens right on the cart. |
| `v1.9` | Removed the tab bar; overview became a chart screen; inventory opens by category. |
| `v1.10` | Locked the whole UI to three colours: white, black and gold. |

### Who did what

| I decided | AI executed |
|---|---|
| Real constraints: no password or PIN, \$0 Firebase Spark plan, white–black–gold palette | Asked clarifying questions with trade-offs, drafted spec and plan updates |
| Judged mom's feedback after each release and triggered each spec change | Implemented one task per clean session, with unit, rules and end-to-end tests |
| Owned all secrets, Firebase setup, App Check enforcement and every merge | Fixed what CI, rules tests and `390 × 844` screenshots surfaced |


> I later turned this way of working into a reusable template for building apps with AI: [spec-first-template](https://github.com/VectorNguyen/spec-first-template).

---

## 🐞 What the tests caught

Every pull request runs three CI jobs (`check`, `rules`, `e2e`). They caught real bugs that reading the code missed:

| Evidence | Bug | Fix |
|---|---|---|
| End-to-end test on the Firebase emulator | Scanning a receipt right after opening sent an **empty item list** before the data had loaded | Scan button waits until the first load finishes |
| `390 × 844` screenshots | Charts blank mid-animation, cut-off stat cards, a toast covering the `＋` button | Turned off chart animations, fixed card and toast layout |
| Concurrency test | Double-tapping Confirm could add a restock twice | Atomic Firestore transaction with an idempotency key made on the phone |
| Colour-blindness check | "Bank transfer" looked almost the same as grey | New chart colour in the design system |
| Bundle inspection | `three` was loaded on every screen | Split it into a lazy chunk used only by the 3D cart |
| Interaction test on the built app | Tapping the **cash jar** opened Today, because the cart's larger hit area won | Small objects are checked first when picking what was tapped |
| Headless CI without a GPU | A constant 3D render loop timed out screenshots | Render on demand under *Reduced Motion* (also saves iPhone battery) |
| Chart screenshot review | Days with no records pulled the **profit** line down to 0, looking like a loss | Those days are left as gaps (PR #21) |

---

## 🧠 How it works

| Piece | What it does |
|---|---|
| `src/screens/cart/` | The Three.js coffee cart: lazy-loaded, renders on demand, maps taps on objects to sheets, and fills the crates from real stock |
| `src/data/receiptAi.ts` | Sends the receipt photo once to Gemini (Firebase AI Logic) and returns a structured draft; the photo is never stored |
| `src/data/voiceAi.ts` + `src/lib/voice.ts` | Turns one spoken sentence into a draft of cash, restock and debt entries |
| `src/lib/match.ts`, `src/lib/units.ts` | Matches receipt lines to the shop's items and converts units |
| `src/data/repo.ts` | All Firestore access, with transactions and idempotency keys so a double tap never saves twice |
| `src/lib/dashboard.ts` | Daily and period totals for the overview charts |
| `src/demo/` | In-memory data and simulated AI used only by the public demo build |
| `firestore.rules` | Server-side checks: valid types and amounts, no negative money, only the app's own users |

```mermaid
flowchart LR
  M["Mom's iPhone<br/>(web app)"] -->|"tap / photo / voice"| APP["Sổ Quán"]
  APP <-->|"stock, cash, debts"| DB[("Cloud Firestore<br/>+ security rules")]
  APP -->|"receipt photo or voice,<br/>sent once, never stored"| AI["Gemini via<br/>Firebase AI Logic"]
  AC["App Check"] -.->|"only the real app"| DB
  AC -.-> AI
```

---

## 🧰 Tech stack

| Area | Tools |
|---|---|
| App | React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 7, Recharts |
| 3D | Three.js, lazy-loaded, render-on-demand |
| Backend | Firebase: Firestore, Anonymous Auth, App Check (reCAPTCHA Enterprise), Firebase AI Logic with Gemini, Hosting |
| Quality | Vitest + Testing Library, Firebase Emulator Suite, Playwright (Chromium and WebKit at `390 × 844`), ESLint, GitHub Actions |
| Demo | Separate GitHub Pages build (`VITE_DEMO_MODE=1`) with in-memory data |

---

## ✅ Testing

| Kind | What it covers |
|---|---|
| **Unit and component tests** (Vitest, 206) | Stock, money and date logic, receipt parsing and item matching, unit conversion, voice parsing, dashboard totals, every screen and sheet, and that photos and recordings are never stored |
| **Rules and data tests** (62, on the Firebase emulator) | 33 security-rule tests (valid types and amounts, no negative money, only the app's own users) and 29 data-layer tests (transactions, idempotency, totals) |
| **End-to-end tests** (Playwright, 17 per browser) | The built app on Firebase emulators at iPhone size, in Chromium and WebKit, with screenshots of every screen for review |
| **Production checks** | After each deploy, CI confirms App Check is enforced |

---

## 🚀 Getting started

**Prerequisites:** Node.js 24+, Java 21 (for the Firebase emulator).

```bash
git clone https://github.com/VectorNguyen/mom-cafe-app.git
cd mom-cafe-app
npm ci

# Option A: standalone demo, no Firebase needed
VITE_DEMO_MODE=1 npm run dev

# Option B: against local Firebase emulators
npx firebase emulators:start --only auth,firestore --project demo-cafe007
VITE_USE_EMULATOR=1 npm run dev        # in another terminal
```

```bash
npm run lint && npm run typecheck && npm test   # check job
npm run test:rules                              # rules job
npx playwright test                             # e2e job
npm run deploy                                  # build, deploy Hosting + Firestore rules
```

---

## 📖 How it turned out

### Mom's review
- The first versions (`v1.5`) used buttons and a bottom navigation bar; she found them inconvenient and said it took too many taps.
- In `v1.7` I redesigned the home screen around the **3D coffee cart** so she could tap familiar objects. It felt closer to real life and more fun to use.
- After trying the updated version, she said the app worked well, and she was genuinely touched and happy that I built it for her.

### The honest ending
Even though the app is finished and works smoothly, my mom still chose her paper notebook, for practical reasons:

- She does not need to record much every day, only now and then.
- The shop's stock is small enough that a quick look inside the fridge, which doubles as her storeroom, tells her what is running low.
- She is not comfortable with technology, so her familiar habit of writing things down simply feels easier.

That was the biggest lesson of this project: **a product that passes every spec and runs well is not automatically something the user needs.** Before building, check whether the problem is big enough, and whether the user actually wants to change their habit.

---

## 🧭 Lessons & honest notes

- **Passing the spec is not the same as being easy to use.** `v1.5` met every acceptance criterion and still felt like too much work. What the spec-driven process gave me was the ability to change direction five times (`v1.6 → v1.10`) without breaking what already worked.
- **Privacy vs. a public demo.** The real URL my mom uses stays private; the public demo is an isolated build with sample data.
- **Process, honestly.** The first sprint ran several tasks in one long session; from `v1.6` on, every change got its own branch, session and pull request.
- **Numbers:** spec `v1.10` with 44 acceptance criteria (`AC-01 → AC-45`, `AC-22` removed), 17 planned tasks, 30 merged pull requests, about 15 hours from the first spec to a deploy-ready first version.

<details>
<summary><b>Full screenshot gallery (v1.10 · 390 × 844 · captured in CI)</b></summary>

<br/>

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/xe-cafe.png" width="175" alt="3D coffee cart" /><br/><sub>3D coffee cart</sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-tong-quan.png" width="175" alt="Today sheet" /><br/><sub>Today</sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-kho.png" width="175" alt="Inventory sheet" /><br/><sub>Inventory</sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-nhap-tay.png" width="175" alt="Restock by hand" /><br/><sub>Restock by hand</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/xe-cafe-tien.png" width="175" alt="Today's cash" /><br/><sub>Today's cash</sub></td>
    <td align="center"><img src="docs/screenshots/xe-cafe-so-no.png" width="175" alt="Customer debts" /><br/><sub>Customer debts</sub></td>
    <td align="center"><img src="docs/screenshots/so-no-chi-tiet.png" width="175" alt="Debt history" /><br/><sub>Debt history</sub></td>
    <td align="center"><img src="docs/screenshots/noi-de-ghi.png" width="175" alt="Voice entry" /><br/><sub>Voice entry</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/noi-de-ghi-xac-nhan.png" width="175" alt="Confirm before saving" /><br/><sub>Confirm before saving</sub></td>
    <td align="center"><img src="docs/screenshots/tong-quan-tuan.png" width="175" alt="Weekly overview" /><br/><sub>Weekly overview</sub></td>
    <td align="center"><img src="docs/screenshots/kho-danh-muc.png" width="175" alt="Inventory categories" /><br/><sub>Inventory categories</sub></td>
    <td align="center"><img src="docs/screenshots/kho-chi-tiet.png" width="175" alt="Items in a category" /><br/><sub>Items in a category</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/dem-kho.png" width="175" alt="Stock count" /><br/><sub>Stock count</sub></td>
    <td align="center"><img src="docs/screenshots/tong-quan-thang.png" width="175" alt="Monthly overview" /><br/><sub>Monthly overview</sub></td>
    <td></td>
    <td></td>
  </tr>
</table>

</details>

---

## 👤 Author

**Thắng Nguyễn (Vector)** · [@VectorNguyen](https://github.com/VectorNguyen). Built for my mom and her coffee shop.
