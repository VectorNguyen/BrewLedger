> **v1.10 (spec 8.11):** bảng màu thay bằng trắng – đen – vàng gold theo logo quán. Token trong `src/styles.css`: `primary`/`coal` #141210, `gold` #D4AF37, `gold-soft` #E8C468, `primary-soft` #FAF3DE, `background` #F6F6F4, `card` #FFFFFF, `ash` #BDBDBD; `cash` = đen, `transfer` = vàng. Đỏ / cam / xanh lá chỉ cho trạng thái. Các mã màu nâu / kem bên dưới là lịch sử v1.0–v1.9.

# Sổ Quán 007 — Design system (Phase 2)

Generated with the **ui-ux-pro-max** skill (`scripts/search.py`):
- `--domain product "coffee shop inventory app"`: Inventory & Stock Management. Flat Design + Minimalism & Swiss Style. Palette focus: functional neutral plus traffic-light status (green/amber/red).
- `--domain color "warm coffee cafe light"`: Bakery/Cafe palette, warm brown on cream.
- The first `--design-system` query returned an indigo/purple landing-page system. It was rejected because the SDLC rules forbid default purple, and this is an app, not a landing page.
- Font: the skill found no good Vietnamese match, so the fallback is **Be Vietnam Pro**, a Google Font designed for Vietnamese diacritics.

## Principles
- Light theme. One task per screen. Big targets. Numbers first.
- Mobile only: iPhone 12 viewport **390 × 844**. On larger screens, the content column is centered at max 480 px.
- Icons: Lucide SVG. No emoji in the UI.

## Color tokens
| Token | Hex | Use |
|---|---|---|
| `--color-primary` | `#92400E` | Brand coffee brown: primary buttons, active tab |
| `--color-on-primary` | `#FFFFFF` | Text on primary |
| `--color-primary-soft` | `#FDE7CF` | Selected chips, active tab pill |
| `--color-background` | `#FFFBF5` | App background (cream) |
| `--color-card` | `#FFFFFF` | Cards, sheets |
| `--color-foreground` | `#1C1917` | Body text |
| `--color-muted-foreground` | `#57534E` | Secondary text (≥ 4.5:1 on card) |
| `--color-border` | `#E7E0D6` | Dividers, inputs |
| `--color-success` | `#15803D` | Profit up, in stock |
| `--color-warning` | `#B45309` | Orange "sắp hết" (with `#FEF3C7` background) |
| `--color-danger` | `#DC2626` | Red "hết / dưới mức đỏ", loss (with `#FEE2E2` background) |
| `--color-cash` | `#92400E` | Chart: tiền mặt |
| `--color-transfer` | `#0891B2` | Chart: chuyển khoản (teal-cyan; #0E7490 failed the chroma floor of the dataviz palette validator, #0891B2 passes all checks against the brown: CVD ΔE 21.2, normal ΔE 27.2) |

Status is never shown by colour alone. Each status also has an icon and a word: 🔴 → `AlertCircle` + "Sắp hết", 🟠 → `AlertTriangle` + "Nên nhập".

## Typography (Be Vietnam Pro)
| Role | Size / line height | Weight |
|---|---|---|
| Big number (KPI, money input) | 32 / 40 | 700 |
| Screen title | 22 / 28 | 700 |
| Section title | 18 / 24 | 600 |
| Body | 16 / 24 | 400 |
| Caption, minimum | 14 / 20 | 500 |

Numbers use `font-variant-numeric: tabular-nums`. Money is formatted as `1.650.000 đ`.

## Spacing, shape, motion
- Spacing scale: 4, 8, 12, 16, 24, 32. Screen padding 16.
- Radius: card 16, button and input 12, chip 999.
- Touch target ≥ 48 px high for primary actions (≥ 44 px minimum). Steppers (−/+) are 48 × 48.
- Shadow: cards use `0 1px 2px rgb(0 0 0 / .06)` only.
- Motion: 150–250 ms ease-out for presses and sheet open/close. Respect `prefers-reduced-motion`. No scroll animations.

## Components
- **Bottom tab bar** (5 tabs + safe-area inset, v1.5): Tổng quan `LayoutDashboard`, Tiền `Wallet`, Kho `Package`, Nhập hàng `Camera`, Sổ nợ `NotebookPen`. Active tab = brown icon + label on a `primary-soft` pill. The Kho tab shows a red badge with the count of red items.
- **Top bar**: screen title left, gear `Settings` right (44 × 44).
- **Money input**: label above, numeric keypad, 32 px value, thousands separator while typing.
- **Stepper row** (stock count, thresholds): name + unit left, `[−] value [+]` right.
- **Status chip**: red / orange / green per the tokens above.
- **Bottom sheet**: edit one item's thresholds and details.
- **Review line** (receipt): read text → matched item, conversion `5 bịch × 4 = +20 cái`, unit price. Yellow background when the AI is unsure.

## Five states per screen
Default · Loading (skeleton blocks in `--color-border`) · Empty (icon + one sentence + one button) · Error (red text near the field, plus a retry button) · Pressed/focus (2 px ring in `--color-primary`).
