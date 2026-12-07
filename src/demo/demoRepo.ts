// Isolated in-memory repository for public Live Demo builds (VITE_DEMO_MODE=1).
// Never imports Firebase or touches real shop data; refreshing the page resets the sandbox.
import { useSyncExternalStore } from "react";
import { addDays, dayKey } from "../lib/dates";
import {
  DEFAULT_SETTINGS,
  PURCHASE_EXPENSE,
  type Day,
  type Debt,
  type Debtor,
  type Expense,
  type Item,
  type Move,
  type MoveType,
  type Settings,
} from "../lib/types";
import type { CountInput, DayPatch, DebtInput, DebtorInput, ItemInput, PurchaseInput, PurchaseLineInput } from "../data/ops";

export type { ItemInput, PurchaseInput, PurchaseLineInput, CountInput, DayPatch, DebtInput, DebtorInput };
export type Live<T> = { data: T; loading: boolean; error: Error | null };

const round3 = (n: number) => Math.round(n * 1000) / 1000;
const ceil1 = (n: number) => Math.ceil(round3(n) * 10) / 10;

type DemoStore = {
  items: Item[];
  settings: Settings;
  days: Record<string, Day>;
  moves: Move[];
  purchases: Record<string, unknown>[];
  debtors: Debtor[];
  debts: Debt[];
  appliedPurchaseIds: Set<string>;
  appliedDebtIds: Set<string>;
};

function seedDemoStore(): DemoStore {
  const today = dayKey();
  const items: Item[] = [
    { id: "item-dua", name: "Dừa xiêm", group: "Trái cây", unit: "trái", stock: 3, red: 5, orange: 8, price: 25000, lastCost: 12000, countMode: "daily", hidden: false },
    { id: "item-sua", name: "Sữa đặc", group: "Khác", unit: "hộp", stock: 1, red: 2, orange: 3, price: 0, lastCost: 24000, countMode: "daily", hidden: false },
    { id: "item-bbtm", name: "Bánh bao trứng muối", group: "Bánh bao", unit: "cái", pack: { unit: "bịch", size: 4 }, stock: 7, red: 6, orange: 10, price: 22000, lastCost: 9000, countMode: "daily", hidden: false },
    { id: "item-cam", name: "Cam sành", group: "Trái cây", unit: "trái", stock: 18, red: 15, orange: 24, price: 25000, lastCost: 6000, countMode: "daily", hidden: false },
    { id: "item-chanh", name: "Chanh dây", group: "Trái cây", unit: "kg", stock: 2.5, red: 1, orange: 2, price: 25000, lastCost: 30000, countMode: "daily", hidden: false },
    { id: "item-bbtc", name: "Bánh bao trứng cút", group: "Bánh bao", unit: "cái", pack: { unit: "bịch", size: 4 }, stock: 24, red: 8, orange: 12, price: 18000, lastCost: 7500, countMode: "daily", hidden: false },
    { id: "item-cf", name: "Cà phê hạt rang", group: "Cà phê", unit: "kg", stock: 3, red: 1, orange: 2, price: 20000, lastCost: 220000, countMode: "weekly", hidden: false },
  ];

  const days: Record<string, Day> = {};
  for (let offset = 75; offset >= 1; offset--) {
    // Leave one recent day unrecorded so the Profit chart demonstrates gap handling.
    if (offset === 3) continue;
    const d = addDays(today, -offset);
    const wave = (offset * 7) % 5;
    const cash = 1_350_000 + wave * 180_000;
    const transfer = 650_000 + ((offset * 3) % 4) * 140_000;
    const expenses: Expense[] = [];
    if (offset % 3 === 0) {
      expenses.push({ id: `exp-in-${offset}`, amount: 320_000 + wave * 40_000, type: PURCHASE_EXPENSE, note: "Nhập trái cây & bánh bao" });
    }
    if (offset % 15 === 0) {
      expenses.push({ id: `exp-rent-${offset}`, amount: 450_000, type: "Mặt bằng", note: "Chi phí mặt bằng" });
    }
    if (offset % 4 === 0) {
      expenses.push({ id: `exp-ice-${offset}`, amount: 45_000, type: "Nguyên liệu lặt vặt", note: "Đá viên & ly" });
    }
    days[d] = { day: d, cash, transfer, expenses };
  }

  // Today has realistic live activity so Overview & Cash sheets look populated immediately.
  days[today] = {
    day: today,
    cash: 1_450_000,
    transfer: 820_000,
    expenses: [{ id: "exp-today-1", amount: 240_000, type: PURCHASE_EXPENSE, note: "Nhập bánh bao sáng" }],
    creditSold: 25_000,
    creditPaid: 20_000,
  };

  const moves: Move[] = [
    { id: "mv-1", itemId: "item-cam", type: "in", delta: 30, after: 42, day: addDays(today, -2), at: new Date(Date.now() - 2 * 86400000), note: "Chợ đầu mối" },
    { id: "mv-2", itemId: "item-cam", type: "count", delta: -24, after: 18, day: addDays(today, -1), at: new Date(Date.now() - 86400000) },
    { id: "mv-3", itemId: "item-dua", type: "count", delta: -4, after: 3, day: addDays(today, -1), at: new Date(Date.now() - 86400000) },
  ];

  const debtors: Debtor[] = [
    { id: "debtor-1", name: "Chú Ba xe ôm", phone: "0903 123 456", balance: 25_000, hidden: false, lastDay: today },
    { id: "debtor-2", name: "Cô Tư tạp hoá", note: "Thường trả cuối tuần", balance: 40_000, hidden: false, lastDay: addDays(today, -1) },
  ];

  const debts: Debt[] = [
    { id: "debt-1", debtorId: "debtor-1", kind: "sale", amount: 45_000, day: addDays(today, -1), items: "2 cà phê sữa, 1 bánh bao", at: new Date(Date.now() - 86400000) },
    { id: "debt-2", debtorId: "debtor-1", kind: "pay", amount: 20_000, day: today, method: "cash", at: new Date() },
    { id: "debt-3", debtorId: "debtor-2", kind: "sale", amount: 40_000, day: addDays(today, -1), items: "2 nước cam ép", at: new Date(Date.now() - 86400000) },
  ];

  return {
    items,
    settings: { ...DEFAULT_SETTINGS },
    days,
    moves,
    purchases: [{ id: "pur-1", day: today, source: "manual", supplier: "Tiệm bánh Như Lan", total: 240_000, createdAt: new Date() }],
    debtors,
    debts,
    appliedPurchaseIds: new Set(["pur-1"]),
    appliedDebtIds: new Set(["debt-1", "debt-2", "debt-3"]),
  };
}

const store: DemoStore = seedDemoStore();
let version = 0;
const listeners = new Set<() => void>();

function notify() {
  version += 1;
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function useVersion() {
  return useSyncExternalStore(subscribe, () => version, () => version);
}

const uid = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;

// ---------- hooks ----------

export const useItems = (): Live<Item[]> => {
  useVersion();
  const data = [...store.items].sort((a, b) => a.name.localeCompare(b.name, "vi"));
  return { data, loading: false, error: null };
};

export const useSettings = (): Live<Settings> => {
  useVersion();
  return { data: store.settings, loading: false, error: null };
};

export const useDay = (day: string): Live<Day> => {
  useVersion();
  const data = store.days[day] ?? { day, cash: 0, transfer: 0, expenses: [] };
  return { data, loading: false, error: null };
};

export const useDays = (from: string, to: string): Live<Day[]> => {
  useVersion();
  const data = Object.values(store.days)
    .filter((d) => d.day >= from && d.day <= to)
    .sort((a, b) => a.day.localeCompare(b.day));
  return { data, loading: false, error: null };
};

export const useMoves = (from: string, to: string): Live<Move[]> => {
  useVersion();
  const data = store.moves.filter((m) => m.day >= from && m.day <= to);
  return { data, loading: false, error: null };
};

export const usePurchases = (n = 20): Live<Record<string, unknown>[]> => {
  useVersion();
  return { data: store.purchases.slice(0, n), loading: false, error: null };
};

export const useDebtors = (): Live<Debtor[]> => {
  useVersion();
  return { data: [...store.debtors], loading: false, error: null };
};

export const useDebts = (debtorId: string): Live<Debt[]> => {
  useVersion();
  const data = store.debts.filter((d) => d.debtorId === debtorId);
  return { data, loading: false, error: null };
};

// ---------- writers ----------

export async function saveItem(input: ItemInput, id?: string): Promise<string> {
  const targetId = id ?? uid("item");
  const idx = store.items.findIndex((i) => i.id === targetId);
  const existing = idx >= 0 ? store.items[idx] : undefined;
  const next: Item = {
    id: targetId,
    name: input.name.trim(),
    group: input.group,
    unit: input.unit,
    pack: input.pack === null ? undefined : (input.pack ?? existing?.pack),
    stock: input.stock ?? existing?.stock ?? 0,
    red: input.red,
    orange: input.orange === null ? undefined : (input.orange ?? existing?.orange),
    price: input.price === null ? undefined : (input.price ?? existing?.price),
    lastCost: existing?.lastCost,
    countMode: input.countMode,
    hidden: input.hidden,
  };
  if (idx >= 0) store.items[idx] = next;
  else store.items.push(next);
  notify();
  return targetId;
}

export async function bulkScaleGroup(group: string, factor: number): Promise<number> {
  let count = 0;
  store.items = store.items.map((item) => {
    if (item.group !== group || item.hidden) return item;
    count += 1;
    return {
      ...item,
      red: ceil1(item.red * factor),
      orange: item.orange !== undefined ? ceil1(item.orange * factor) : undefined,
    };
  });
  notify();
  return count;
}

export async function renameGroup(from: string, to: string): Promise<number> {
  let count = 0;
  store.items = store.items.map((item) => {
    if (item.group !== from) return item;
    count += 1;
    return { ...item, group: to };
  });
  store.settings = {
    ...store.settings,
    groups: store.settings.groups.map((g) => (g === from ? to : g)),
  };
  notify();
  return count;
}

export async function saveDay(day: string, patch: DayPatch): Promise<void> {
  const cur = store.days[day] ?? { day, cash: 0, transfer: 0, expenses: [] };
  store.days[day] = { ...cur, ...patch, day };
  notify();
}

export async function addExpense(day: string, expense: Expense): Promise<boolean> {
  const cur = store.days[day] ?? { day, cash: 0, transfer: 0, expenses: [] };
  if (cur.expenses.some((e) => e.id === expense.id)) return false;
  store.days[day] = { ...cur, expenses: [...cur.expenses, expense] };
  notify();
  return true;
}

export async function applyPurchase(p: PurchaseInput): Promise<boolean> {
  if (store.appliedPurchaseIds.has(p.id)) return false;
  store.appliedPurchaseIds.add(p.id);
  for (const line of p.lines) {
    let itemId = line.itemId;
    if (!itemId && line.newItem) {
      itemId = await saveItem({ ...line.newItem, countMode: line.newItem.countMode ?? "daily", hidden: false, stock: 0 });
    }
    const item = store.items.find((i) => i.id === itemId);
    if (!item) continue;
    item.stock = round3(item.stock + line.qtyBase);
    if (p.source === "photo" && line.unitPrice && line.qty > 0) {
      item.lastCost = Math.round((line.unitPrice * line.qty) / line.qtyBase);
    }
    store.moves.unshift({
      id: uid("mv"),
      itemId: item.id,
      type: "in",
      delta: round3(line.qtyBase),
      after: item.stock,
      day: p.day,
      at: new Date(),
      purchaseId: p.id,
      note: p.supplier,
    });
  }
  if (p.total > 0) {
    await addExpense(p.day, { id: `pur-${p.id}`, amount: p.total, type: PURCHASE_EXPENSE, note: p.supplier, purchaseId: p.id });
  }
  store.purchases.unshift({ id: p.id, day: p.day, source: p.source, supplier: p.supplier, total: p.total, createdAt: new Date() });
  notify();
  return true;
}

export async function applyCount(
  day: string,
  counts: CountInput[],
  type: Extract<MoveType, "count" | "adjust"> = "count",
  note?: string,
): Promise<void> {
  for (const c of counts) {
    const item = store.items.find((i) => i.id === c.itemId);
    if (!item) continue;
    const value = round3(c.value);
    const delta = round3(value - item.stock);
    item.stock = value;
    store.moves.unshift({ id: uid("mv"), itemId: item.id, type, delta, after: value, day, at: new Date(), note });
  }
  notify();
}

export async function saveSettings(patch: Partial<Settings>): Promise<void> {
  store.settings = { ...store.settings, ...patch };
  notify();
}

export async function saveDebtor(input: DebtorInput, id?: string): Promise<string> {
  const targetId = id ?? uid("debtor");
  const idx = store.debtors.findIndex((d) => d.id === targetId);
  const existing = idx >= 0 ? store.debtors[idx] : undefined;
  const next: Debtor = {
    id: targetId,
    name: input.name.trim(),
    phone: input.phone === null ? undefined : (input.phone ?? existing?.phone),
    note: input.note === null ? undefined : (input.note ?? existing?.note),
    balance: existing?.balance ?? 0,
    hidden: input.hidden ?? existing?.hidden ?? false,
    lastDay: existing?.lastDay,
  };
  if (idx >= 0) store.debtors[idx] = next;
  else store.debtors.push(next);
  notify();
  return targetId;
}

export async function addDebt(p: DebtInput): Promise<{ applied: boolean; debtorId: string }> {
  if (store.appliedDebtIds.has(p.id)) {
    const existing = store.debts.find((d) => d.id === p.id);
    return { applied: false, debtorId: existing?.debtorId ?? p.debtorId ?? "" };
  }
  store.appliedDebtIds.add(p.id);
  const debtorId = p.debtorId ?? (p.newDebtor ? await saveDebtor(p.newDebtor) : uid("debtor"));
  const debtor = store.debtors.find((d) => d.id === debtorId);
  if (debtor) {
    debtor.balance = Math.max(0, debtor.balance + (p.kind === "sale" ? p.amount : -p.amount));
    debtor.lastDay = p.day;
  }
  const curDay = store.days[p.day] ?? { day: p.day, cash: 0, transfer: 0, expenses: [] };
  if (p.kind === "sale") curDay.creditSold = (curDay.creditSold ?? 0) + p.amount;
  else curDay.creditPaid = (curDay.creditPaid ?? 0) + p.amount;
  store.days[p.day] = curDay;
  store.debts.unshift({
    id: p.id,
    debtorId,
    kind: p.kind,
    amount: p.amount,
    day: p.day,
    items: p.items,
    method: p.method,
    at: new Date(),
  });
  notify();
  return { applied: true, debtorId };
}

export async function deleteDebt(id: string): Promise<void> {
  const idx = store.debts.findIndex((d) => d.id === id);
  if (idx < 0) return;
  const [removed] = store.debts.splice(idx, 1);
  if (removed) {
    const debtor = store.debtors.find((d) => d.id === removed.debtorId);
    if (debtor) {
      debtor.balance = Math.max(0, debtor.balance + (removed.kind === "sale" ? -removed.amount : removed.amount));
    }
  }
  notify();
}
