// Pure part of "đọc hoá đơn": the prompt sent to Gemini and the post-processing of its JSON.
// No Firebase here, so it is unit-tested; src/data/receiptAi.ts does the network call.
import { matchItem, normalizeName } from "./match";
import { parseQty } from "./money";
import { toBase } from "./units";
import type { Item, Pack } from "./types";

/** Shape Gemini must return (enforced by the response schema in receiptAi.ts). */
export type RawReceipt = {
  supplier?: string | null;
  date?: string | null;
  total?: number | null;
  lines: {
    name: string;
    qty?: string | number | null;
    unit?: string | null;
    unitPrice?: number | null;
    lineTotal?: number | null;
    /** Exact name of an existing item from the list, or empty. */
    matchName?: string | null;
    newGroup?: string | null;
    newUnit?: string | null;
    packUnit?: string | null;
    packSize?: number | null;
    confident?: boolean | null;
  }[];
};

export type NewItemDraft = { name: string; group: string; unit: string; pack?: Pack };

export type DraftLine = {
  key: string;
  read: string;
  qty: number | null;
  unit: string;
  unitPrice?: number;
  itemId?: string;
  newItem?: NewItemDraft;
  unsure: boolean;
};

export type ReceiptDraft = { supplier?: string; date?: string; total?: number; lines: DraftLine[] };

export const UNSURE_SCORE = 0.6;
/** Fuzzy score needed to contradict an AI that answered matchName: "" (new item). */
export const AI_SAYS_NEW_SCORE = 0.85;

export function buildPrompt(items: Pick<Item, "name" | "unit" | "pack" | "group" | "hidden">[], groups: string[]): string {
  const list = items
    .filter((i) => !i.hidden)
    .map((i) => `- ${i.name} | nhóm ${i.group} | đếm theo ${i.unit}${i.pack ? ` | 1 ${i.pack.unit} = ${i.pack.size} ${i.unit}` : ""}`)
    .join("\n");
  return [
    "Bạn đọc ảnh hoá đơn nhập hàng của một quán cà phê nhỏ ở Việt Nam (cà phê, nước ép, trái cây, bánh bao).",
    "Trả về JSON đúng schema. Quy tắc:",
    "- Mỗi dòng hàng trên hoá đơn là một phần tử của lines. Bỏ qua dòng tổng, thuế, chiết khấu, lời cảm ơn.",
    "- name: tên hàng đúng như in hoặc viết trên hoá đơn. qty: số lượng như trên hoá đơn (giữ dấu phẩy thập phân nếu có). unit: đơn vị trên hoá đơn (bịch, thùng, kg, trái, cái…).",
    "- unitPrice, lineTotal, total: số nguyên VND, không có dấu chấm. Không đọc được thì để null.",
    "- matchName: nếu dòng này là một món trong danh sách dưới đây thì ghi CHÍNH XÁC tên món trong danh sách; nếu không thì để chuỗi rỗng.",
    `- Món không có trong danh sách: newGroup chọn một trong [${groups.join(", ")}], newUnit là đơn vị nên đếm khi kiểm kho, packUnit/packSize nếu hàng nhập theo bịch/thùng (ví dụ 1 bịch = 4 cái).`,
    "- date: ngày trên hoá đơn dạng YYYY-MM-DD, không có thì null. supplier: tên cửa hàng nếu có.",
    "- confident = false nếu chữ mờ, viết tay khó đọc hoặc bạn đoán.",
    "Danh sách món hiện có:",
    list || "(chưa có món nào)",
  ].join("\n");
}

const cleanInt = (n: unknown): number | undefined => (typeof n === "number" && Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined);

function validDate(s: unknown, today: string): string | undefined {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return undefined;
  return s <= today ? s : undefined;
}

/** Parse Gemini's text into a draft for the review screen. Throws when the JSON is unusable. */
export function parseReceipt(text: string, items: Item[], groups: string[], today: string): ReceiptDraft {
  let raw: RawReceipt;
  try {
    raw = JSON.parse(text) as RawReceipt;
  } catch {
    throw new Error("JSON hỏng");
  }
  if (!raw || !Array.isArray(raw.lines)) throw new Error("JSON thiếu lines");
  const visible = items.filter((i) => !i.hidden);

  const lines: DraftLine[] = raw.lines
    .filter((l) => l && typeof l.name === "string" && l.name.trim())
    .map((l, i) => {
      const read = l.name.trim();
      const qty = l.qty === null || l.qty === undefined ? null : parseQty(l.qty);
      const unit = (l.unit ?? "").trim();
      let unitPrice = cleanInt(l.unitPrice);
      const lineTotal = cleanInt(l.lineTotal);
      if (unitPrice === undefined && lineTotal !== undefined && qty) unitPrice = Math.round(lineTotal / qty);

      // 1) AI's exact pick, 2) our fuzzy match
      const byAi = l.matchName ? visible.find((it) => normalizeName(it.name) === normalizeName(l.matchName!)) : undefined;
      let fuzzy = byAi ? null : matchItem(read, visible);
      // The AI explicitly said "not in the list": only override it with a near-certain match.
      if (fuzzy && l.matchName === "" && fuzzy.score < AI_SAYS_NEW_SCORE) fuzzy = null;
      const item = byAi ?? fuzzy?.item ?? undefined;
      const score = byAi ? 1 : (fuzzy?.score ?? 0);

      let unsure = l.confident === false || qty === null || !(qty > 0);
      let newItem: NewItemDraft | undefined;
      if (item) {
        if (score < UNSURE_SCORE) unsure = true;
        if (qty && !toBase(qty, unit, item)) unsure = true;
      } else {
        const group = groups.find((g) => normalizeName(g) === normalizeName(l.newGroup ?? "")) ?? groups.at(-1) ?? "Khác";
        const packSize = typeof l.packSize === "number" && l.packSize > 0 ? l.packSize : undefined;
        newItem = {
          name: read.slice(0, 60),
          group,
          unit: (l.newUnit ?? "").trim() || unit || "cái",
          ...(l.packUnit && packSize ? { pack: { unit: l.packUnit.trim(), size: packSize } } : {}),
        };
      }
      return { key: `l${i}`, read, qty, unit: unit || item?.unit || newItem?.unit || "", unitPrice, itemId: item?.id, newItem, unsure };
    });

  return {
    supplier: typeof raw.supplier === "string" && raw.supplier.trim() ? raw.supplier.trim().slice(0, 120) : undefined,
    date: validDate(raw.date, today),
    total: cleanInt(raw.total),
    lines,
  };
}

/** Sum of line amounts (qty × unit price) when every line has a price; null otherwise. */
export function linesTotal(lines: Pick<DraftLine, "qty" | "unitPrice">[]): number | null {
  let sum = 0;
  for (const l of lines) {
    if (l.qty === null || l.unitPrice === undefined) return null;
    sum += l.qty * l.unitPrice;
  }
  return Math.round(sum);
}

/** True when the line sum is off the receipt total by more than 1 % (and at least 1.000 đ). */
export function totalMismatch(lines: Pick<DraftLine, "qty" | "unitPrice">[], total: number | undefined): boolean {
  const sum = linesTotal(lines);
  if (sum === null || !total) return false;
  return Math.abs(sum - total) > Math.max(1000, total * 0.01);
}
