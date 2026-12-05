// Task 4: data layer against the Firestore emulator (npm run test:rules).
// AC-08, AC-09, AC-13, AC-19, AC-23 (data part), Review Focus 2 and 5.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { initializeTestEnvironment, type RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, doc, getDoc, getDocs, query, where, type Firestore } from "firebase/firestore";
import {
  addDebt,
  addExpense,
  applyCount,
  applyPurchase,
  debtorFrom,
  deleteDebt,
  bulkScaleGroup,
  dayFrom,
  itemFrom,
  moveFrom,
  renameGroup,
  saveDay,
  saveItem,
  saveSettings,
  settingsFrom,
} from "../../src/data/ops";

let env: RulesTestEnvironment;
let db: Firestore;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-cafe007",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});
beforeEach(async () => {
  await env.clearFirestore();
  db = env.authenticatedContext("anon").firestore() as unknown as Firestore;
});
afterAll(() => env.cleanup());

const DAY = "2026-12-04";
const item = async (id: string) => itemFrom(await getDoc(doc(db, "items", id)));
const day = async (d = DAY) => dayFrom(await getDoc(doc(db, "days", d)));
const movesOf = async (itemId: string) =>
  (await getDocs(query(collection(db, "moves"), where("itemId", "==", itemId)))).docs.map(moveFrom);

async function seed() {
  const bb = await saveItem(db, {
    name: "Bánh bao trứng muối",
    group: "Bánh bao",
    unit: "cái",
    pack: { unit: "bịch", size: 4 },
    red: 5,
    countMode: "daily",
    hidden: false,
    stock: 3,
  });
  const dua = await saveItem(db, { name: "Dừa", group: "Trái cây", unit: "trái", red: 5, countMode: "daily", hidden: false });
  const cam = await saveItem(db, { name: "Cam", group: "Trái cây", unit: "trái", red: 10, orange: 20, countMode: "daily", hidden: false });
  return { bb, dua, cam };
}

describe("saveItem", () => {
  it("creates with initial stock; editing keeps stock", async () => {
    const { bb } = await seed();
    expect((await item(bb)).stock).toBe(3);
    await saveItem(db, { name: "Bánh bao trứng muối", group: "Bánh bao", unit: "cái", red: 8, countMode: "daily", hidden: false, stock: 999 }, bb);
    const it2 = await item(bb);
    expect(it2.red).toBe(8);
    expect(it2.stock).toBe(3);
  });
  it("null clears an optional field", async () => {
    const { cam } = await seed();
    await saveItem(db, { name: "Cam", group: "Trái cây", unit: "trái", red: 10, orange: null, countMode: "daily", hidden: false }, cam);
    expect((await item(cam)).orange).toBeUndefined();
  });
});

describe("applyPurchase (AC-09, Review Focus 2)", () => {
  it("photo receipt: 5 bịch → +20 cái, lastCost per cái, one Nhập hàng expense", async () => {
    const { bb } = await seed();
    const ok = await applyPurchase(db, {
      id: "p-photo-1",
      day: DAY,
      source: "photo",
      supplier: "Tiệm bánh Như Lan",
      total: 180_000,
      lines: [{ itemId: bb, read: "BB trứng muối", qty: 5, unit: "bịch", qtyBase: 20, unitPrice: 36_000 }],
    });
    expect(ok).toBe(true);
    const it = await item(bb);
    expect(it.stock).toBe(23);
    expect(it.lastCost).toBe(9_000);
    const moves = await movesOf(bb);
    expect(moves).toHaveLength(1);
    expect(moves[0]).toMatchObject({ type: "in", delta: 20, after: 23, day: DAY, purchaseId: "p-photo-1" });
    expect((await day()).expenses).toEqual([{ id: "p-p-photo-1", amount: 180_000, type: "Nhập hàng", purchaseId: "p-photo-1" }]);
  });

  it("same id twice (double tap) → stock +20 once, one expense", async () => {
    const { bb } = await seed();
    const p = { id: "p-dup", day: DAY, source: "photo" as const, total: 180_000, lines: [{ itemId: bb, qty: 5, unit: "bịch", qtyBase: 20 }] };
    expect(await applyPurchase(db, p)).toBe(true);
    expect(await applyPurchase(db, p)).toBe(false);
    expect((await item(bb)).stock).toBe(23);
    expect((await day()).expenses).toHaveLength(1);
    expect(await movesOf(bb)).toHaveLength(1);
  });

  it("two taps at the same moment → still applied once", async () => {
    const { bb } = await seed();
    const p = { id: "p-race", day: DAY, source: "photo" as const, total: 180_000, lines: [{ itemId: bb, qty: 5, unit: "bịch", qtyBase: 20 }] };
    const results = await Promise.all([applyPurchase(db, p), applyPurchase(db, p)]);
    expect(results.filter(Boolean)).toHaveLength(1);
    expect((await item(bb)).stock).toBe(23);
    expect((await day()).expenses).toHaveLength(1);
  });

  it("AC-23 manual: Dừa 10 + Cam 20, total 320.000 → stock up, lastCost unchanged, expense 320.000", async () => {
    const { dua, cam } = await seed();
    await applyPurchase(db, {
      id: "p-manual",
      day: DAY,
      source: "manual",
      total: 320_000,
      lines: [
        { itemId: dua, qty: 10, unit: "trái", qtyBase: 10, unitPrice: 99_999 },
        { itemId: cam, qty: 20, unit: "trái", qtyBase: 20 },
      ],
    });
    const [d, c] = [await item(dua), await item(cam)];
    expect(d.stock).toBe(10);
    expect(c.stock).toBe(20);
    expect(d.lastCost).toBeUndefined();
    expect(c.lastCost).toBeUndefined();
    const p = (await getDoc(doc(db, "purchases", "p-manual"))).data();
    expect(p?.source).toBe("manual");
    expect((await day()).expenses).toMatchObject([{ amount: 320_000, type: "Nhập hàng" }]);
  });

  it("keeps money already entered for that day", async () => {
    const { dua } = await seed();
    await saveDay(db, DAY, { cash: 1_650_000, transfer: 800_000, expenses: [{ id: "x", amount: 50_000, type: "Khác" }] });
    await applyPurchase(db, { id: "p2", day: DAY, source: "manual", total: 100_000, lines: [{ itemId: dua, qty: 5, unit: "trái", qtyBase: 5 }] });
    const d = await day();
    expect(d.cash).toBe(1_650_000);
    expect(d.expenses.map((e) => e.amount)).toEqual([50_000, 100_000]);
  });

  it("AC-07: creates a new item in the same purchase", async () => {
    await applyPurchase(db, {
      id: "p-new",
      day: DAY,
      source: "photo",
      total: 60_000,
      lines: [{ newItem: { name: "Chanh dây", group: "Trái cây", unit: "kg", red: 1 }, read: "chanh day", qty: 2, unit: "kg", qtyBase: 2, unitPrice: 30_000 }],
    });
    const all = (await getDocs(collection(db, "items"))).docs.map(itemFrom);
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ name: "Chanh dây", stock: 2, lastCost: 30_000, hidden: false, countMode: "daily" });
  });

  it("two lines of the same item add up", async () => {
    const { bb } = await seed();
    await applyPurchase(db, {
      id: "p-2lines",
      day: DAY,
      source: "manual",
      total: 0,
      lines: [
        { itemId: bb, qty: 1, unit: "bịch", qtyBase: 4 },
        { itemId: bb, qty: 2, unit: "cái", qtyBase: 2 },
      ],
    });
    expect((await item(bb)).stock).toBe(9);
    expect((await day()).expenses).toHaveLength(0);
  });

  it("AC-08: an invalid purchase writes nothing", async () => {
    const { bb } = await seed();
    await expect(
      applyPurchase(db, { id: "p-bad", day: DAY, source: "photo", total: 1.5, lines: [{ itemId: bb, qty: 1, unit: "cái", qtyBase: 1 }] }),
    ).rejects.toThrow();
    await expect(
      applyPurchase(db, { id: "p-bad2", day: DAY, source: "photo", total: 10, lines: [{ itemId: "missing", qty: 1, unit: "cái", qtyBase: 1 }] }),
    ).rejects.toThrow(/Không tìm thấy/);
    expect((await item(bb)).stock).toBe(3);
    expect((await getDocs(collection(db, "purchases"))).size).toBe(0);
    expect((await getDocs(collection(db, "moves"))).size).toBe(0);
  });
});

describe("applyCount (AC-13, Review Focus 5)", () => {
  it("stock becomes the counted value; delta = value − stock", async () => {
    const { bb, cam } = await seed();
    await applyCount(db, DAY, [
      { itemId: bb, value: 1 },
      { itemId: cam, value: 0 },
    ]);
    expect((await item(bb)).stock).toBe(1);
    expect((await item(cam)).stock).toBe(0);
    expect((await movesOf(bb))[0]).toMatchObject({ type: "count", delta: -2, after: 1, day: DAY });
  });
  it("records a count even when nothing changed", async () => {
    const { bb } = await seed();
    await applyCount(db, DAY, [{ itemId: bb, value: 3 }]);
    expect((await movesOf(bb))[0]).toMatchObject({ type: "count", delta: 0, after: 3 });
  });
  it("adjust with a note", async () => {
    const { bb } = await seed();
    await applyCount(db, DAY, [{ itemId: bb, value: 2 }], "adjust", "Hư 1 cái");
    expect((await movesOf(bb))[0]).toMatchObject({ type: "adjust", delta: -1, note: "Hư 1 cái" });
  });
  it("negative count is rejected before writing", async () => {
    const { bb } = await seed();
    await expect(applyCount(db, DAY, [{ itemId: bb, value: -1 }])).rejects.toThrow(/âm/);
    expect((await item(bb)).stock).toBe(3);
  });
});

describe("saveDay (AC-12, AC-19)", () => {
  it("patches one field and keeps the rest", async () => {
    await saveDay(db, DAY, { cash: 1_650_000, transfer: 800_000 });
    await saveDay(db, DAY, { note: "Mưa, vắng khách" });
    expect(await day()).toMatchObject({ cash: 1_650_000, transfer: 800_000, note: "Mưa, vắng khách", expenses: [] });
  });
  it("another device (new context) sees the same data", async () => {
    await saveDay(db, DAY, { cash: 500_000 });
    const other = env.authenticatedContext("another-phone").firestore() as unknown as Firestore;
    expect(dayFrom(await getDoc(doc(other, "days", DAY))).cash).toBe(500_000);
  });
  it("negative money → rejected by Rules", async () => {
    await expect(saveDay(db, DAY, { cash: -1 })).rejects.toMatchObject({ code: "permission-denied" });
  });
  it("bad day key → rejected by Rules", async () => {
    await expect(saveDay(db, "5-12-2026", { cash: 1 })).rejects.toMatchObject({ code: "permission-denied" });
  });
});

describe("settings & group thresholds (AC-21)", () => {
  it("defaults when missing; patch merges", async () => {
    expect(settingsFrom(await getDoc(doc(db, "settings", "main"))).orangeFactor).toBe(1.5);
    await saveSettings(db, { orangeFactor: 2, daysLeftOn: false });
    const s = settingsFrom(await getDoc(doc(db, "settings", "main")));
    expect(s).toMatchObject({ orangeFactor: 2, daysLeftOn: false, daysLeft: 2, avgWindow: 14 });
  });
  it("bulkScaleGroup ×1.3 rounds up to one decimal", async () => {
    const { dua } = await seed();
    await bulkScaleGroup(db, "Trái cây", 1.3);
    expect((await item(dua)).red).toBe(6.5);
  });
  it("renameGroup moves items and renames it in settings", async () => {
    const { dua, cam, bb } = await seed();
    await saveSettings(db, { groups: ["Bánh bao", "Trái cây"] });
    expect(await renameGroup(db, "Trái cây", "Hoa quả")).toBe(2);
    expect((await item(dua)).group).toBe("Hoa quả");
    expect((await item(cam)).group).toBe("Hoa quả");
    expect((await item(bb)).group).toBe("Bánh bao");
    expect(settingsFrom(await getDoc(doc(db, "settings", "main"))).groups).toEqual(["Bánh bao", "Hoa quả"]);
  });
  it("bulkScaleGroup ×2 doubles red and own orange of that group only", async () => {
    const { bb, dua, cam } = await seed();
    expect(await bulkScaleGroup(db, "Trái cây", 2)).toBe(2);
    expect((await item(dua)).red).toBe(10);
    expect(await item(cam)).toMatchObject({ red: 20, orange: 40 });
    expect((await item(bb)).red).toBe(5);
  });
});

describe("sổ nợ (AC-24, AC-25, AC-26)", () => {
  const debtor = async (id: string) => debtorFrom(await getDoc(doc(db, "debtors", id)));
  const D1 = "2026-12-04";
  const D2 = "2026-12-05";

  it("new person, two credit sales on two days → owes 65.000; Thu of each day includes its sale", async () => {
    const { debtorId: ba } = await addDebt(db, { id: "s1", newDebtor: { name: " Chú Ba " }, kind: "sale", amount: 25_000, day: D1, items: "2 cà phê" });
    await addDebt(db, { id: "s2", debtorId: ba, kind: "sale", amount: 40_000, day: D2, items: "bánh bao" });
    expect(await debtor(ba)).toMatchObject({ name: "Chú Ba", balance: 65_000, lastDay: D2 });
    expect((await day(D1)).creditSold).toBe(25_000);
    expect((await day(D2)).creditSold).toBe(40_000);
    const lines = (await getDocs(query(collection(db, "debts"), where("debtorId", "==", ba)))).size;
    expect(lines).toBe(2);
  });

  it("repayment 50.000 → owes 15.000; creditPaid on the day received; cash already entered is kept", async () => {
    const { debtorId: ba } = await addDebt(db, { id: "s1", newDebtor: { name: "Chú Ba" }, kind: "sale", amount: 65_000, day: D1 });
    await saveDay(db, D2, { cash: 1_000_000, transfer: 0 });
    await addDebt(db, { id: "p1", debtorId: ba, kind: "pay", amount: 50_000, day: D2, method: "cash" });
    expect((await debtor(ba)).balance).toBe(15_000);
    expect(await day(D2)).toMatchObject({ cash: 1_000_000, creditPaid: 50_000 });
  });

  it("same id twice (double tap) → one line, one balance change", async () => {
    const p = { id: "dup", newDebtor: { name: "Cô Tư" }, kind: "sale" as const, amount: 30_000, day: D1 };
    const a = await addDebt(db, p);
    const b = await addDebt(db, p);
    expect(a.applied).toBe(true);
    expect(b).toEqual({ applied: false, debtorId: a.debtorId });
    expect((await debtor(a.debtorId)).balance).toBe(30_000);
    expect((await getDocs(collection(db, "debtors"))).size).toBe(1);
    expect((await day(D1)).creditSold).toBe(30_000);
  });

  it("deleting a mistaken line restores the balance and the day", async () => {
    const { debtorId } = await addDebt(db, { id: "s1", newDebtor: { name: "Anh Năm" }, kind: "sale", amount: 20_000, day: D1 });
    await addDebt(db, { id: "s2", debtorId, kind: "sale", amount: 99_000, day: D1 });
    await deleteDebt(db, "s2");
    expect((await debtor(debtorId)).balance).toBe(20_000);
    expect((await day(D1)).creditSold).toBe(20_000);
    expect((await getDoc(doc(db, "debts", "s2"))).exists()).toBe(false);
  });

  it("rejects 0 đ and a missing person before writing", async () => {
    await expect(addDebt(db, { id: "x", newDebtor: { name: "A" }, kind: "sale", amount: 0, day: D1 })).rejects.toThrow(/lớn hơn 0/);
    await expect(addDebt(db, { id: "y", kind: "sale", amount: 1000, day: D1 })).rejects.toThrow(/Chưa chọn/);
    expect((await getDocs(collection(db, "debts"))).size).toBe(0);
  });
});

describe("voice (Task 14)", () => {
  it("addExpense appends without touching money or other expenses, and is idempotent by id", async () => {
    await saveDay(db, DAY, { cash: 1_000_000, expenses: [{ id: "x", amount: 50_000, type: "Khác" }] });
    expect(await addExpense(db, DAY, { id: "v-1-a1", amount: 30_000, type: "Nguyên liệu lặt vặt", note: "đá" })).toBe(true);
    expect(await addExpense(db, DAY, { id: "v-1-a1", amount: 30_000, type: "Nguyên liệu lặt vặt", note: "đá" })).toBe(false);
    const d = await day();
    expect(d.cash).toBe(1_000_000);
    expect(d.expenses.map((e) => e.amount)).toEqual([50_000, 30_000]);
  });

  it("a voice stock-in is stored with source 'voice' and passes the Rules", async () => {
    const { bb } = await seed();
    await applyPurchase(db, { id: "v-2-a2", day: DAY, source: "voice", total: 180_000, lines: [{ itemId: bb, qty: 5, unit: "bịch", qtyBase: 20 }] });
    expect((await item(bb)).stock).toBe(23);
    expect((await getDoc(doc(db, "purchases", "v-2-a2"))).data()?.source).toBe("voice");
  });
});
