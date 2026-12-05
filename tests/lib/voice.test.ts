import { describe, expect, it } from "vitest";
import { buildVoicePrompt, parseVoice } from "../../src/lib/voice";
import { DEFAULT_SETTINGS, type Debtor, type Item } from "../../src/lib/types";

const items: Item[] = [
  { id: "bbtm", name: "Bánh bao trứng muối", group: "Bánh bao", unit: "cái", pack: { unit: "bịch", size: 4 }, stock: 7, red: 5, countMode: "daily", hidden: false },
  { id: "cam", name: "Cam sành", group: "Trái cây", unit: "trái", stock: 18, red: 10, countMode: "daily", hidden: false },
  { id: "old", name: "Ổi", group: "Trái cây", unit: "trái", stock: 0, red: 1, countMode: "daily", hidden: true },
];
const debtors: Debtor[] = [{ id: "ba", name: "Chú Ba xe ôm", balance: 25_000, hidden: false }];
const types = DEFAULT_SETTINGS.expenseTypes;
const parse = (o: unknown) => parseVoice(JSON.stringify(o), items, debtors, types);

describe("buildVoicePrompt", () => {
  it("lists visible items with packs, expense types, debtor names and Vietnamese money slang", () => {
    const p = buildVoicePrompt(items, types, ["Chú Ba xe ôm"]);
    expect(p).toContain("- Bánh bao trứng muối (đếm theo cái; 1 bịch = 4 cái)");
    expect(p).not.toContain("Ổi");
    expect(p).toContain("Nguyên liệu lặt vặt");
    expect(p).toContain("Chú Ba xe ôm");
    expect(p).toContain("\"một triệu sáu\" = 1600000");
  });
});

describe("parseVoice (AC-28…AC-31)", () => {
  it("money + expense in one sentence", () => {
    const d = parse({
      heard: "tiền mặt một triệu sáu, chuyển khoản tám trăm, mua đá ba chục nghìn",
      actions: [
        { kind: "money", cash: 1_600_000, transfer: 800_000 },
        { kind: "expense", amount: 30_000, expenseType: "nguyen lieu lat vat", note: "đá" },
      ],
    });
    expect(d.heard).toContain("một triệu sáu");
    expect(d.actions).toEqual([
      { key: "a0", kind: "money", cash: 1_600_000, transfer: 800_000 },
      { key: "a1", kind: "expense", amount: 30_000, type: "Nguyên liệu lặt vặt", note: "đá" },
    ]);
    expect(d.problems).toEqual([]);
  });

  it("only the money part that was said", () => {
    expect(parse({ actions: [{ kind: "money", cash: null, transfer: 500_000 }] }).actions).toEqual([{ key: "a0", kind: "money", transfer: 500_000 }]);
  });

  it("stock-in converts packs and matches loosely; unknown item becomes a problem, not a line", () => {
    const d = parse({
      actions: [{ kind: "stock_in", total: 180_000, items: [{ name: "bánh bao trứng muối", qty: 5, unit: "bịch" }, { name: "sữa đặc", qty: 2, unit: "hộp" }] }],
    });
    expect(d.actions).toEqual([
      { key: "a0", kind: "stockIn", total: 180_000, lines: [{ itemId: "bbtm", name: "Bánh bao trứng muối", qty: 5, unit: "bịch", qtyBase: 20, label: "5 bịch × 4 = +20 cái" }] },
    ]);
    expect(d.problems).toEqual(["“sữa đặc” chưa có trong kho, chưa ghi"]);
  });

  it("count uses the counting unit; 0 is a valid count; hidden items are not matched", () => {
    const d = parse({ actions: [{ kind: "count", items: [{ name: "cam sanh", qty: 0, unit: "trái" }, { name: "bánh bao trứng muối", qty: 3 }, { name: "Ổi", qty: 2 }] }] });
    expect(d.actions).toEqual([
      { key: "a0", kind: "count", counts: [{ itemId: "cam", name: "Cam sành", value: 0, unit: "trái" }, { itemId: "bbtm", name: "Bánh bao trứng muối", value: 3, unit: "cái" }] },
    ]);
    expect(d.problems).toEqual(["“Ổi” chưa có trong kho, chưa ghi"]);
  });

  it("debts: existing person matched without accents, new person for a sale, unknown payer is a problem", () => {
    const d = parse({
      actions: [
        { kind: "debt_sale", person: "chu ba", amount: 25_000, note: "2 cà phê" },
        { kind: "debt_sale", person: "Cô Tư", amount: 40_000 },
        { kind: "debt_pay", person: "Anh Năm", amount: 10_000 },
        { kind: "debt_pay", person: "Chú Ba xe ôm", amount: 20_000, method: "transfer" },
      ],
    });
    expect(d.actions).toEqual([
      { key: "a0", kind: "debt", debt: "sale", debtorId: "ba", name: "Chú Ba xe ôm", amount: 25_000, items: "2 cà phê" },
      { key: "a1", kind: "debt", debt: "sale", name: "Cô Tư", amount: 40_000 },
      { key: "a3", kind: "debt", debt: "pay", debtorId: "ba", name: "Chú Ba xe ôm", amount: 20_000, method: "transfer" },
    ]);
    expect(d.problems).toEqual(["Chưa có “Anh Năm” trong sổ nợ, chưa ghi trả nợ"]);
  });

  it("ignores negative, fractional-free nonsense and unknown kinds; broken JSON throws", () => {
    expect(parse({ actions: [{ kind: "money", cash: -5 }, { kind: "expense", amount: 0 }, { kind: "dance" }] }).actions).toEqual([]);
    expect(() => parseVoice("oops", items, debtors, types)).toThrow(/JSON/);
  });
});
