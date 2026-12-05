// Pure part of "nói để ghi" (spec 8.7): the prompt for Gemini and turning its JSON into actions
// the existing writers understand. No Firebase here; unit-tested.
import { matchItem, normalizeName } from "./match";
import { toBase } from "./units";
import type { Debtor, Item } from "./types";

export type RawVoice = {
  heard?: string | null;
  actions?: {
    kind?: string | null;
    cash?: number | null;
    transfer?: number | null;
    amount?: number | null;
    expenseType?: string | null;
    note?: string | null;
    person?: string | null;
    method?: string | null;
    total?: number | null;
    items?: { name?: string | null; qty?: number | null; unit?: string | null }[] | null;
  }[] | null;
};

export type StockLine = { itemId: string; name: string; qty: number; unit: string; qtyBase: number; label: string };

export type VoiceAction =
  | { key: string; kind: "money"; cash?: number; transfer?: number }
  | { key: string; kind: "expense"; amount: number; type: string; note?: string }
  | { key: string; kind: "stockIn"; lines: StockLine[]; total: number }
  | { key: string; kind: "count"; counts: { itemId: string; name: string; value: number; unit: string }[] }
  | { key: string; kind: "debt"; debt: "sale" | "pay"; debtorId?: string; name: string; amount: number; items?: string; method?: "cash" | "transfer" };

export type VoiceDraft = { heard: string; actions: VoiceAction[]; problems: string[] };

export function buildVoicePrompt(items: Pick<Item, "name" | "unit" | "pack" | "hidden">[], expenseTypes: string[], debtorNames: string[]): string {
  const list = items
    .filter((i) => !i.hidden)
    .map((i) => `- ${i.name} (đếm theo ${i.unit}${i.pack ? `; 1 ${i.pack.unit} = ${i.pack.size} ${i.unit}` : ""})`)
    .join("\n");
  return [
    "Đây là ghi âm của chủ một quán cà phê nhỏ ở Việt Nam (người lớn tuổi, nói giọng tự nhiên, có thể có tiếng ồn).",
    "Hãy ghi lại câu nghe được vào `heard`, rồi tách thành các việc trong `actions`. Một câu có thể có nhiều việc.",
    "Các loại việc (kind):",
    "- money: số tiền bán được hôm nay. cash = tiền mặt, transfer = chuyển khoản. Chỉ điền phần được nói.",
    "- expense: một khoản chi (mua đá, ga, điện nước…): amount, expenseType chọn gần nhất trong [" + expenseTypes.join(", ") + "], note là thứ đã mua.",
    "- stock_in: nhập hàng vào kho: items (name, qty, unit như được nói), total = tổng tiền đã trả nếu được nói.",
    "- count: đếm kho, \"còn …\": items với qty là số còn lại.",
    "- debt_sale: khách mua thiếu: person, amount, note là món đã mua. debt_pay: khách trả nợ: person, amount, method cash|transfer.",
    "Quy tắc số tiền (số nguyên VND):",
    "- \"một triệu sáu\" = 1600000, \"triệu rưỡi\" = 1500000, \"một củ\" = 1000000, \"năm lít\" / \"năm xị\" = 500000, \"ba chục\" = 30000, \"hai chục rưỡi\" = 25000, \"k\"/\"nghìn\"/\"ngàn\" = ×1000.",
    "- Khi nói về tiền mà chỉ nói \"tám trăm\", \"năm chục\" thì hiểu là nghìn đồng (800000, 50000).",
    "- Số lượng hàng (qty) giữ đúng như nói, có thể là số lẻ (1,5 ký → 1.5, unit \"kg\").",
    "- name của món: ghi CHÍNH XÁC tên trong danh sách nếu khớp, nếu không thì ghi như nghe được.",
    "- Không chắc hoặc không hiểu thì không tạo action đó.",
    "Danh sách món trong kho:",
    list || "(chưa có món nào)",
    `Người đang có trong sổ nợ: ${debtorNames.length ? debtorNames.join(", ") : "(chưa có)"}`,
  ].join("\n");
}

const money = (n: unknown): number | undefined => (typeof n === "number" && Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined);
const pos = (n: unknown): number | undefined => {
  const m = money(n);
  return m && m > 0 ? m : undefined;
};

/** Parse Gemini's JSON into actions; anything that can't be matched becomes a problem, not an action. */
export function parseVoice(text: string, items: Item[], debtors: Debtor[], expenseTypes: string[]): VoiceDraft {
  let raw: RawVoice;
  try {
    raw = JSON.parse(text) as RawVoice;
  } catch {
    throw new Error("JSON hỏng");
  }
  const visible = items.filter((i) => !i.hidden);
  const actions: VoiceAction[] = [];
  const problems: string[] = [];

  const resolve = (name: string) => {
    const exact = visible.find((i) => normalizeName(i.name) === normalizeName(name));
    return exact ?? matchItem(name, visible).item ?? undefined;
  };

  (raw.actions ?? []).forEach((a, i) => {
    const key = `a${i}`;
    switch (a?.kind) {
      case "money": {
        const cash = money(a.cash);
        const transfer = money(a.transfer);
        if (cash !== undefined || transfer !== undefined) actions.push({ key, kind: "money", ...(cash !== undefined ? { cash } : {}), ...(transfer !== undefined ? { transfer } : {}) });
        break;
      }
      case "expense": {
        const amount = pos(a.amount);
        if (!amount) break;
        const type = expenseTypes.find((t) => normalizeName(t) === normalizeName(a.expenseType ?? "")) ?? expenseTypes.find((t) => t === "Khác") ?? "Khác";
        actions.push({ key, kind: "expense", amount, type, ...(a.note?.trim() ? { note: a.note.trim().slice(0, 100) } : {}) });
        break;
      }
      case "stock_in":
      case "count": {
        const lines: StockLine[] = [];
        for (const it of a.items ?? []) {
          const name = (it?.name ?? "").trim();
          const qty = typeof it?.qty === "number" && Number.isFinite(it.qty) ? it.qty : NaN;
          if (!name || !(qty >= 0) || (a.kind === "stock_in" && qty === 0)) continue;
          const item = resolve(name);
          if (!item) {
            problems.push(`“${name}” chưa có trong kho, chưa ghi`);
            continue;
          }
          const unit = (it?.unit ?? "").trim();
          const conv = toBase(qty, unit, item);
          if (!conv) {
            problems.push(`Chưa quy đổi được “${qty} ${unit}” ${item.name}`);
            continue;
          }
          lines.push({ itemId: item.id, name: item.name, qty, unit: unit || item.unit, qtyBase: conv.qtyBase, label: conv.label });
        }
        if (!lines.length) break;
        if (a.kind === "stock_in") actions.push({ key, kind: "stockIn", lines, total: money(a.total) ?? 0 });
        else
          actions.push({
            key,
            kind: "count",
            counts: lines.map((l) => ({ itemId: l.itemId, name: l.name, value: l.qtyBase, unit: visible.find((v) => v.id === l.itemId)!.unit })),
          });
        break;
      }
      case "debt_sale":
      case "debt_pay": {
        const amount = pos(a.amount);
        const person = (a.person ?? "").trim();
        if (!amount || !person) break;
        const who = debtors.find((d) => !d.hidden && normalizeName(d.name) === normalizeName(person)) ?? debtors.find((d) => !d.hidden && normalizeName(d.name).includes(normalizeName(person)));
        if (a.kind === "debt_pay" && !who) {
          problems.push(`Chưa có “${person}” trong sổ nợ, chưa ghi trả nợ`);
          break;
        }
        actions.push({
          key,
          kind: "debt",
          debt: a.kind === "debt_sale" ? "sale" : "pay",
          ...(who ? { debtorId: who.id } : {}),
          name: who?.name ?? person.slice(0, 60),
          amount,
          ...(a.kind === "debt_sale" && a.note?.trim() ? { items: a.note.trim().slice(0, 200) } : {}),
          ...(a.kind === "debt_pay" ? { method: a.method === "transfer" ? "transfer" : "cash" } : {}),
        });
        break;
      }
    }
  });

  return { heard: (raw.heard ?? "").trim(), actions, problems };
}
