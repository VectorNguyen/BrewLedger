// AC-18: Firestore Rules reject unauthenticated access and malformed writes.
// Runs against the Firestore emulator: `npm run test:rules`.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";

let env: RulesTestEnvironment;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-cafe007",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});

beforeEach(async () => {
  await env.clearFirestore();
});

afterAll(async () => {
  await env.cleanup();
});

const anon = () => env.authenticatedContext("anon-user", { firebase: { sign_in_provider: "anonymous" } }).firestore();
const nobody = () => env.unauthenticatedContext().firestore();

const goodItem = {
  name: "Bánh bao trứng muối",
  group: "Bánh bao",
  unit: "cái",
  pack: { unit: "bịch", size: 4 },
  stock: 20,
  red: 5,
  orange: 10,
  price: 15000,
  countMode: "daily",
  hidden: false,
};

const goodDay = { cash: 1_650_000, transfer: 800_000, note: "", expenses: [] as unknown[] };

const goodSettings = {
  orangeFactor: 1.5,
  daysLeftOn: true,
  daysLeft: 2,
  avgWindow: 14,
  deviationOn: true,
  deviationPct: 15,
  groups: ["Bánh bao", "Trái cây", "Cà phê"],
  expenseTypes: ["Nhập hàng", "Mặt bằng", "Điện nước", "Lương", "Nguyên liệu lặt vặt", "Khác"],
};

describe("access", () => {
  it("unauthenticated read items → denied", async () => {
    await assertFails(getDoc(doc(nobody(), "items/x")));
  });

  it("unauthenticated write days → denied", async () => {
    await assertFails(setDoc(doc(nobody(), "days/2026-12-04"), goodDay));
  });

  it("anonymous read items → allowed", async () => {
    await assertSucceeds(getDoc(doc(anon(), "items/x")));
  });

  it("write to unknown collection → denied", async () => {
    await assertFails(setDoc(doc(anon(), "secrets/x"), { a: 1 }));
  });
});

describe("days", () => {
  it("valid day → allowed", async () => {
    await assertSucceeds(setDoc(doc(anon(), "days/2026-12-04"), { ...goodDay, updatedAt: serverTimestamp() }));
  });

  it("negative cash → denied", async () => {
    await assertFails(setDoc(doc(anon(), "days/2026-12-04"), { ...goodDay, cash: -1 }));
  });

  it("fractional money → denied", async () => {
    await assertFails(setDoc(doc(anon(), "days/2026-12-04"), { ...goodDay, transfer: 1000.5 }));
  });

  it("bad day id → denied", async () => {
    await assertFails(setDoc(doc(anon(), "days/04-12-2026"), goodDay));
  });

  it("unknown field → denied", async () => {
    await assertFails(setDoc(doc(anon(), "days/2026-12-04"), { ...goodDay, hack: true }));
  });

  it("delete → denied", async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "days/2026-12-04"), goodDay));
    await assertFails(deleteDoc(doc(anon(), "days/2026-12-04")));
  });
});

describe("items", () => {
  it("valid item → allowed", async () => {
    await assertSucceeds(setDoc(doc(anon(), "items/bb-tm"), goodItem));
  });

  it("stock as string → denied", async () => {
    await assertFails(setDoc(doc(anon(), "items/bb-tm"), { ...goodItem, stock: "abc" }));
  });

  it("negative red threshold → denied", async () => {
    await assertFails(setDoc(doc(anon(), "items/bb-tm"), { ...goodItem, red: -2 }));
  });

  it("pack size 0 → denied", async () => {
    await assertFails(setDoc(doc(anon(), "items/bb-tm"), { ...goodItem, pack: { unit: "bịch", size: 0 } }));
  });

  it("delete item → denied (items are hidden, not deleted)", async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "items/bb-tm"), goodItem));
    await assertFails(deleteDoc(doc(anon(), "items/bb-tm")));
  });

  it("update stock to a valid number → allowed", async () => {
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "items/bb-tm"), goodItem));
    await assertSucceeds(updateDoc(doc(anon(), "items/bb-tm"), { stock: 3 }));
  });
});

describe("purchases", () => {
  const goodPurchase = {
    day: "2026-12-04",
    source: "manual",
    supplier: "Chợ Bến Thành",
    lines: [{ itemId: "dua", qty: 10, unit: "trái", qtyBase: 10 }],
    total: 320_000,
    createdAt: serverTimestamp(),
  };

  it("valid purchase → allowed", async () => {
    await assertSucceeds(setDoc(doc(anon(), "purchases/p1"), goodPurchase));
  });

  it("total not an integer → denied", async () => {
    await assertFails(setDoc(doc(anon(), "purchases/p1"), { ...goodPurchase, total: 1.5 }));
  });

  it("voice source → allowed (spec v1.6)", async () => {
    await assertSucceeds(setDoc(doc(anon(), "purchases/p1"), { ...goodPurchase, source: "voice" }));
  });

  it("unknown source → denied", async () => {
    await assertFails(setDoc(doc(anon(), "purchases/p1"), { ...goodPurchase, source: "import" }));
  });

  it("second write with the same id (double tap) → denied", async () => {
    await assertSucceeds(setDoc(doc(anon(), "purchases/p1"), goodPurchase));
    await assertFails(setDoc(doc(anon(), "purchases/p1"), goodPurchase));
  });
});

describe("moves", () => {
  const goodMove = { itemId: "bb-tm", type: "count", delta: -27, after: 3, day: "2026-12-04", at: serverTimestamp() };

  it("valid move → allowed", async () => {
    await assertSucceeds(setDoc(doc(anon(), "moves/m1"), goodMove));
  });

  it("negative stock after → denied", async () => {
    await assertFails(setDoc(doc(anon(), "moves/m1"), { ...goodMove, after: -1 }));
  });

  it("moves are append-only", async () => {
    await assertSucceeds(setDoc(doc(anon(), "moves/m1"), goodMove));
    await assertFails(updateDoc(doc(anon(), "moves/m1"), { note: "sửa" }));
  });
});

describe("settings", () => {
  it("settings/main valid → allowed", async () => {
    await assertSucceeds(setDoc(doc(anon(), "settings/main"), goodSettings));
  });

  it("other settings doc → denied", async () => {
    await assertFails(setDoc(doc(anon(), "settings/other"), goodSettings));
  });

  it("orangeFactor out of range → denied", async () => {
    await assertFails(setDoc(doc(anon(), "settings/main"), { ...goodSettings, orangeFactor: 9 }));
  });
});

describe("sổ nợ", () => {
  const debt = { debtorId: "ba", kind: "sale", amount: 25_000, day: "2026-12-05", items: "2 cà phê", at: serverTimestamp() };

  it("valid debtor and debt → allowed", async () => {
    await assertSucceeds(setDoc(doc(anon(), "debtors/ba"), { name: "Chú Ba", balance: 25_000, hidden: false, lastDay: "2026-12-05" }));
    await assertSucceeds(setDoc(doc(anon(), "debts/d1"), debt));
  });
  it("amount 0, negative or fractional → denied", async () => {
    await assertFails(setDoc(doc(anon(), "debts/d1"), { ...debt, amount: 0 }));
    await assertFails(setDoc(doc(anon(), "debts/d1"), { ...debt, amount: -5 }));
    await assertFails(setDoc(doc(anon(), "debts/d1"), { ...debt, amount: 1.5 }));
  });
  it("unknown kind or method → denied", async () => {
    await assertFails(setDoc(doc(anon(), "debts/d1"), { ...debt, kind: "gift" }));
    await assertFails(setDoc(doc(anon(), "debts/d1"), { ...debt, kind: "pay", method: "crypto" }));
  });
  it("debt lines cannot be edited, only deleted (undo)", async () => {
    await assertSucceeds(setDoc(doc(anon(), "debts/d1"), debt));
    await assertFails(updateDoc(doc(anon(), "debts/d1"), { amount: 1 }));
    await assertSucceeds(deleteDoc(doc(anon(), "debts/d1")));
  });
  it("debtor needs a name and an integer balance; no delete", async () => {
    await assertFails(setDoc(doc(anon(), "debtors/x"), { name: "", balance: 0, hidden: false }));
    await assertFails(setDoc(doc(anon(), "debtors/x"), { name: "A", balance: 1.5, hidden: false }));
    await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "debtors/x"), { name: "A", balance: 0, hidden: false }));
    await assertFails(deleteDoc(doc(anon(), "debtors/x")));
  });
  it("day credit totals must be non-negative integers", async () => {
    await assertSucceeds(setDoc(doc(anon(), "days/2026-12-05"), { ...goodDay, creditSold: 25_000, creditPaid: 0 }));
    await assertFails(setDoc(doc(anon(), "days/2026-12-05"), { ...goodDay, creditSold: -1 }));
  });
});
