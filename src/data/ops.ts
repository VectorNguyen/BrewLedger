// Firestore reads/writes for Sổ Quán 007. Every function takes `db` so the same code
// runs against the real project (src/data/repo.ts) and the emulator in tests.
import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit as limitTo,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  where,
  writeBatch,
  type DocumentData,
  type DocumentSnapshot,
  type Firestore,
  type Query,
} from "firebase/firestore";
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

// ---------- helpers ----------

/** Firestore rejects `undefined`; drop those keys (null is kept: it clears an optional field). */
function clean<T extends Record<string, unknown>>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;
}

const round3 = (n: number) => Math.round(n * 1000) / 1000;
/** Round up to one decimal (thresholds scaled by a factor: 5 × 1.5 = 7.5, 3 × 1.3 = 3.9 → 3.9, 7 × 0.5 = 3.5). */
const ceil1 = (n: number) => Math.ceil(round3(n) * 10) / 10;

// ---------- converters ----------

export function itemFrom(s: DocumentSnapshot<DocumentData>): Item {
  const d = s.data() ?? {};
  return clean({
    id: s.id,
    name: d.name,
    group: d.group,
    unit: d.unit,
    pack: d.pack ?? undefined,
    stock: d.stock ?? 0,
    red: d.red ?? 0,
    orange: d.orange ?? undefined,
    price: d.price ?? undefined,
    lastCost: d.lastCost ?? undefined,
    countMode: d.countMode ?? "daily",
    hidden: d.hidden ?? false,
  }) as Item;
}

export function moveFrom(s: DocumentSnapshot<DocumentData>): Move {
  const d = s.data() ?? {};
  return clean({
    id: s.id,
    itemId: d.itemId,
    type: d.type,
    delta: d.delta,
    after: d.after,
    day: d.day,
    // serverTimestamp is null in the local snapshot until the server confirms it
    at: d.at instanceof Timestamp ? d.at.toDate() : new Date(),
    purchaseId: d.purchaseId ?? undefined,
    note: d.note ?? undefined,
  }) as Move;
}

export function dayFrom(s: DocumentSnapshot<DocumentData>): Day {
  const d = s.data();
  return clean({
    day: s.id,
    cash: d?.cash ?? 0,
    transfer: d?.transfer ?? 0,
    note: d?.note ?? undefined,
    expenses: (d?.expenses ?? []) as Expense[],
    creditSold: d?.creditSold ?? undefined,
    creditPaid: d?.creditPaid ?? undefined,
  }) as Day;
}

export function settingsFrom(s: DocumentSnapshot<DocumentData>): Settings {
  const d = s.data() ?? {};
  return { ...DEFAULT_SETTINGS, ...(clean(d) as Partial<Settings>) };
}

// ---------- refs & queries ----------

export const itemsQuery = (db: Firestore) => query(collection(db, "items"), orderBy("name"));
export const settingsRef = (db: Firestore) => doc(db, "settings", "main");
export const dayRef = (db: Firestore, day: string) => doc(db, "days", day);
export const daysQuery = (db: Firestore, from: string, to: string) =>
  query(collection(db, "days"), where(documentId(), ">=", from), where(documentId(), "<=", to));
export const movesQuery = (db: Firestore, from: string, to: string): Query =>
  query(collection(db, "moves"), where("day", ">=", from), where("day", "<=", to));
export const purchasesQuery = (db: Firestore, n: number) =>
  query(collection(db, "purchases"), orderBy("createdAt", "desc"), limitTo(n));

// ---------- items ----------

export type ItemInput = Omit<Item, "id" | "stock" | "lastCost" | "orange" | "price" | "pack"> & {
  stock?: number;
  orange?: number | null;
  price?: number | null;
  pack?: Item["pack"] | null;
};

/** Create (no id) or edit an item. Editing never touches `stock`: stock only changes through moves. */
export async function saveItem(db: Firestore, input: ItemInput, id?: string): Promise<string> {
  const ref = id ? doc(db, "items", id) : doc(collection(db, "items"));
  const { stock, ...fields } = input;
  await runTransaction(db, async (tx) => {
    const cur = await tx.get(ref);
    const base = cur.exists() ? cur.data() : { stock: stock ?? 0 };
    tx.set(ref, clean({ ...base, ...fields, updatedAt: serverTimestamp() }));
  });
  return ref.id;
}

/** Multiply red (and own orange) thresholds of every item in a group, e.g. ×2 for the hot season (AC-21). */
export async function bulkScaleGroup(db: Firestore, group: string, factor: number): Promise<number> {
  if (!(factor > 0)) throw new Error("Hệ số phải lớn hơn 0");
  const snap = await getDocs(query(collection(db, "items"), where("group", "==", group)));
  const batch = writeBatch(db);
  snap.forEach((s) => {
    const d = s.data();
    batch.update(
      s.ref,
      clean({
        red: ceil1((d.red ?? 0) * factor),
        orange: typeof d.orange === "number" ? ceil1(d.orange * factor) : undefined,
        updatedAt: serverTimestamp(),
      }),
    );
  });
  await batch.commit();
  return snap.size;
}

/** Rename a group everywhere: settings list + every item in it. Returns the number of items moved. */
export async function renameGroup(db: Firestore, from: string, to: string): Promise<number> {
  const name = to.trim();
  if (!name) throw new Error("Tên nhóm không được trống");
  const snap = await getDocs(query(collection(db, "items"), where("group", "==", from)));
  const settings = settingsFrom(await getDoc(settingsRef(db)));
  const batch = writeBatch(db);
  snap.forEach((s) => batch.update(s.ref, { group: name, updatedAt: serverTimestamp() }));
  const groups = [...new Set(settings.groups.map((g) => (g === from ? name : g)))];
  batch.set(settingsRef(db), clean({ ...settings, groups, updatedAt: serverTimestamp() }));
  await batch.commit();
  return snap.size;
}

// ---------- days (money book) ----------

export type DayPatch = { cash?: number; transfer?: number; note?: string; expenses?: Expense[] };

export async function saveDay(db: Firestore, day: string, patch: DayPatch): Promise<void> {
  const ref = dayRef(db, day);
  await runTransaction(db, async (tx) => {
    const cur = dayFrom(await tx.get(ref));
    const { day: _id, ...rest } = cur;
    void _id;
    tx.set(ref, clean({ ...rest, ...patch, updatedAt: serverTimestamp() }));
  });
}

/** Append one expense to a day (no-op when an expense with the same id is already there). */
export async function addExpense(db: Firestore, day: string, expense: Expense): Promise<boolean> {
  if (!Number.isSafeInteger(expense.amount) || expense.amount <= 0) throw new Error("Số tiền phải lớn hơn 0");
  const ref = dayRef(db, day);
  return runTransaction(db, async (tx) => {
    const cur = dayFrom(await tx.get(ref));
    if (cur.expenses.some((e) => e.id === expense.id)) return false;
    const { day: _id, ...rest } = cur;
    void _id;
    tx.set(ref, clean({ ...rest, expenses: [...cur.expenses, clean(expense)], updatedAt: serverTimestamp() }));
    return true;
  });
}

// ---------- purchases ----------

export type NewItem = Omit<ItemInput, "stock" | "hidden" | "countMode"> & Partial<Pick<Item, "countMode">>;

export type PurchaseLineInput = {
  /** Existing item, or `newItem` to create it in the same transaction (AC-07). */
  itemId?: string;
  newItem?: NewItem;
  read?: string;
  qty: number;
  unit: string;
  qtyBase: number;
  /** Price per receipt unit (photo receipts only). */
  unitPrice?: number;
};

export type PurchaseInput = {
  /** Client-generated idempotency key (crypto.randomUUID()), created when the screen opens. */
  id: string;
  day: string;
  source: "photo" | "manual" | "voice";
  supplier?: string;
  total: number;
  lines: PurchaseLineInput[];
};

/**
 * Applies a purchase atomically: stock up, one `in` move per line, new items created,
 * lastCost updated (photo only), one "Nhập hàng" expense on that day.
 * Calling it again with the same id does nothing (Review Focus 2). Returns false when already applied.
 */
export async function applyPurchase(db: Firestore, p: PurchaseInput): Promise<boolean> {
  if (!p.lines.length) throw new Error("Chưa có dòng hàng nào");
  if (!Number.isSafeInteger(p.total) || p.total < 0) throw new Error("Tổng tiền không hợp lệ");
  for (const l of p.lines) {
    if (!(l.qtyBase > 0)) throw new Error("Số lượng phải lớn hơn 0");
    if (!l.itemId && !l.newItem) throw new Error("Dòng hàng chưa chọn món");
  }

  const purchaseRef = doc(db, "purchases", p.id);
  return runTransaction(db, async (tx) => {
    // --- reads first (Firestore transactions require reads before writes) ---
    if ((await tx.get(purchaseRef)).exists()) return false;
    const day = dayFrom(await tx.get(dayRef(db, p.day)));
    const existingIds = [...new Set(p.lines.flatMap((l) => (l.itemId ? [l.itemId] : [])))];
    const current = new Map<string, Item>();
    for (const id of existingIds) {
      const s = await tx.get(doc(db, "items", id));
      if (!s.exists()) throw new Error("Không tìm thấy món trong kho");
      current.set(id, itemFrom(s));
    }

    // --- writes ---
    const stock = new Map([...current].map(([id, it]) => [id, it.stock]));
    const lines: Record<string, unknown>[] = [];
    for (const l of p.lines) {
      let itemId = l.itemId;
      if (!itemId) {
        const ref = doc(collection(db, "items"));
        itemId = ref.id;
        const n = l.newItem!;
        tx.set(
          ref,
          clean({ ...n, countMode: n.countMode ?? "daily", hidden: false, stock: 0, updatedAt: serverTimestamp() }),
        );
        stock.set(itemId, 0);
      }
      const after = round3((stock.get(itemId) ?? 0) + l.qtyBase);
      stock.set(itemId, after);
      const cost =
        p.source === "photo" && l.unitPrice !== undefined && l.qty > 0
          ? Math.round((l.unitPrice * l.qty) / l.qtyBase)
          : undefined;
      tx.set(
        doc(db, "items", itemId),
        clean({ stock: after, lastCost: cost, updatedAt: serverTimestamp() }),
        { merge: true },
      );
      tx.set(doc(collection(db, "moves")), {
        itemId,
        type: "in",
        delta: l.qtyBase,
        after,
        day: p.day,
        at: serverTimestamp(),
        purchaseId: p.id,
      });
      lines.push(clean({ itemId, read: l.read, qty: l.qty, unit: l.unit, qtyBase: l.qtyBase, unitPrice: l.unitPrice }));
    }

    tx.set(
      purchaseRef,
      clean({ day: p.day, source: p.source, supplier: p.supplier, lines, total: p.total, createdAt: serverTimestamp() }),
    );

    if (p.total > 0) {
      const { day: _id, ...rest } = day;
      void _id;
      const expense: Expense = { id: `p-${p.id}`, amount: p.total, type: PURCHASE_EXPENSE, purchaseId: p.id };
      tx.set(dayRef(db, p.day), clean({ ...rest, expenses: [...day.expenses, expense], updatedAt: serverTimestamp() }));
    }
    return true;
  });
}

// ---------- stock counts ----------

export type CountInput = { itemId: string; value: number };

/**
 * Stock count (or manual adjust): stock becomes `value`, one move with delta = value − stock (AC-13).
 * A count is recorded even when nothing changed: it is a data point for the daily average.
 */
export async function applyCount(
  db: Firestore,
  day: string,
  counts: CountInput[],
  type: Extract<MoveType, "count" | "adjust"> = "count",
  note?: string,
): Promise<void> {
  for (const c of counts) if (!(c.value >= 0)) throw new Error("Số đếm không được âm");
  await runTransaction(db, async (tx) => {
    const snaps: DocumentSnapshot<DocumentData>[] = [];
    for (const c of counts) snaps.push(await tx.get(doc(db, "items", c.itemId)));
    counts.forEach((c, i) => {
      const s = snaps[i]!;
      if (!s.exists()) throw new Error("Không tìm thấy món trong kho");
      const value = round3(c.value);
      const delta = round3(value - (s.data().stock ?? 0));
      tx.update(s.ref, { stock: value, updatedAt: serverTimestamp() });
      tx.set(doc(collection(db, "moves")), clean({ itemId: c.itemId, type, delta, after: value, day, at: serverTimestamp(), note }));
    });
  });
}

// ---------- settings ----------

export async function saveSettings(db: Firestore, patch: Partial<Settings>): Promise<void> {
  const ref = settingsRef(db);
  await runTransaction(db, async (tx) => {
    const cur = settingsFrom(await tx.get(ref));
    tx.set(ref, clean({ ...cur, ...patch, updatedAt: serverTimestamp() }));
  });
}

// ---------- sổ nợ (spec v1.5) ----------

export function debtorFrom(s: DocumentSnapshot<DocumentData>): Debtor {
  const d = s.data() ?? {};
  return clean({
    id: s.id,
    name: d.name,
    phone: d.phone ?? undefined,
    note: d.note ?? undefined,
    balance: d.balance ?? 0,
    hidden: d.hidden ?? false,
    lastDay: d.lastDay ?? undefined,
  }) as Debtor;
}

export function debtFrom(s: DocumentSnapshot<DocumentData>): Debt {
  const d = s.data() ?? {};
  return clean({
    id: s.id,
    debtorId: d.debtorId,
    kind: d.kind,
    amount: d.amount,
    day: d.day,
    items: d.items ?? undefined,
    method: d.method ?? undefined,
    at: d.at instanceof Timestamp ? d.at.toDate() : new Date(),
  }) as Debt;
}

export const debtorsQuery = (db: Firestore) => query(collection(db, "debtors"));
export const debtsQuery = (db: Firestore, debtorId: string) => query(collection(db, "debts"), where("debtorId", "==", debtorId));

export type DebtorInput = { name: string; phone?: string | null; note?: string | null; hidden?: boolean };

export async function saveDebtor(db: Firestore, input: DebtorInput, id?: string): Promise<string> {
  const ref = id ? doc(db, "debtors", id) : doc(collection(db, "debtors"));
  await runTransaction(db, async (tx) => {
    const cur = await tx.get(ref);
    const base = cur.exists() ? cur.data() : { balance: 0, hidden: false };
    tx.set(ref, clean({ ...base, ...input, name: input.name.trim(), updatedAt: serverTimestamp() }));
  });
  return ref.id;
}

export type DebtInput = {
  /** Client idempotency key (crypto.randomUUID()), created when the sheet opens. */
  id: string;
  debtorId?: string;
  /** Create the person in the same transaction ("gõ tên mới để tạo luôn"). */
  newDebtor?: DebtorInput;
  kind: "sale" | "pay";
  amount: number;
  day: string;
  items?: string;
  method?: "cash" | "transfer";
};

function dayWithCredit(day: Day, kind: "sale" | "pay", delta: number) {
  const { day: _id, ...rest } = day;
  void _id;
  const key = kind === "sale" ? "creditSold" : "creditPaid";
  return clean({ ...rest, [key]: Math.max(0, (day[key] ?? 0) + delta), updatedAt: serverTimestamp() });
}

/**
 * Credit sale or repayment, atomically: debt line + person's balance + that day's creditSold/creditPaid
 * (AC-24, AC-25). Same id twice does nothing (AC-26). Returns false when already recorded.
 */
export async function addDebt(db: Firestore, p: DebtInput): Promise<{ applied: boolean; debtorId: string }> {
  if (!Number.isSafeInteger(p.amount) || p.amount <= 0) throw new Error("Số tiền phải lớn hơn 0");
  if (!p.debtorId && !p.newDebtor?.name.trim()) throw new Error("Chưa chọn người mua thiếu");
  const debtRef = doc(db, "debts", p.id);
  return runTransaction(db, async (tx) => {
    const existing = await tx.get(debtRef);
    if (existing.exists()) return { applied: false, debtorId: existing.data().debtorId as string };
    const day = dayFrom(await tx.get(dayRef(db, p.day)));
    const debtorRef = p.debtorId ? doc(db, "debtors", p.debtorId) : doc(collection(db, "debtors"));
    let balance = 0;
    let base: DocumentData = { ...p.newDebtor, name: p.newDebtor?.name.trim(), hidden: false };
    if (p.debtorId) {
      const s = await tx.get(debtorRef);
      if (!s.exists()) throw new Error("Không tìm thấy người này trong sổ nợ");
      base = s.data();
      balance = base.balance ?? 0;
    }
    const sign = p.kind === "sale" ? 1 : -1;
    tx.set(
      debtorRef,
      clean({
        ...base,
        balance: balance + sign * p.amount,
        hidden: false,
        lastDay: p.kind === "sale" && (!base.lastDay || p.day > base.lastDay) ? p.day : base.lastDay,
        updatedAt: serverTimestamp(),
      }),
    );
    tx.set(dayRef(db, p.day), dayWithCredit(day, p.kind, p.amount));
    tx.set(
      debtRef,
      clean({
        debtorId: debtorRef.id,
        kind: p.kind,
        amount: p.amount,
        day: p.day,
        items: p.items?.trim() || undefined,
        method: p.kind === "pay" ? (p.method ?? "cash") : undefined,
        at: serverTimestamp(),
      }),
    );
    return { applied: true, debtorId: debtorRef.id };
  });
}

/** Undo a mistaken line: reverses the balance and the day's credit totals, then deletes it (AC-26). */
export async function deleteDebt(db: Firestore, id: string): Promise<void> {
  const debtRef = doc(db, "debts", id);
  await runTransaction(db, async (tx) => {
    const s = await tx.get(debtRef);
    if (!s.exists()) return;
    const debt = debtFrom(s);
    const debtorRef = doc(db, "debtors", debt.debtorId);
    const debtor = await tx.get(debtorRef);
    const day = dayFrom(await tx.get(dayRef(db, debt.day)));
    if (debtor.exists()) {
      const sign = debt.kind === "sale" ? -1 : 1;
      tx.update(debtorRef, { balance: (debtor.data().balance ?? 0) + sign * debt.amount, updatedAt: serverTimestamp() });
    }
    tx.set(dayRef(db, debt.day), dayWithCredit(day, debt.kind, -debt.amount));
    tx.delete(debtRef);
  });
}
