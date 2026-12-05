import { describe, expect, it } from "vitest";
import { buildPrompt, linesTotal, parseReceipt, totalMismatch } from "../../src/lib/receipt";
import type { Item } from "../../src/lib/types";

const items: Item[] = [
  { id: "bbtm", name: "Bánh bao trứng muối", group: "Bánh bao", unit: "cái", pack: { unit: "bịch", size: 4 }, stock: 0, red: 5, countMode: "daily", hidden: false },
  { id: "bbtc", name: "Bánh bao trứng cút", group: "Bánh bao", unit: "cái", pack: { unit: "bịch", size: 4 }, stock: 0, red: 5, countMode: "daily", hidden: false },
  { id: "cam", name: "Cam sành", group: "Trái cây", unit: "trái", stock: 0, red: 10, countMode: "daily", hidden: false },
  { id: "cdg", name: "Chanh dây", group: "Trái cây", unit: "kg", stock: 0, red: 1, countMode: "daily", hidden: false },
  { id: "old", name: "Ổi", group: "Trái cây", unit: "trái", stock: 0, red: 1, countMode: "daily", hidden: true },
];
const groups = ["Cà phê", "Trái cây", "Bánh bao", "Khác"];
const TODAY = "2026-12-05";
const json = (o: unknown) => JSON.stringify(o);

describe("buildPrompt", () => {
  it("lists visible items with units and packs, and the groups", () => {
    const p = buildPrompt(items, groups);
    expect(p).toContain("- Bánh bao trứng muối | nhóm Bánh bao | đếm theo cái | 1 bịch = 4 cái");
    expect(p).toContain("[Cà phê, Trái cây, Bánh bao, Khác]");
    expect(p).not.toContain("Ổi");
  });
});

describe("parseReceipt", () => {
  it("'5 bịch BB trứng muối' matches by fuzzy name, keeps qty/unit, derives unit price from the line total", () => {
    const d = parseReceipt(json({ total: 180000, lines: [{ name: "BB trứng muối", qty: "5", unit: "bịch", lineTotal: 180000, confident: true }] }), items, groups, TODAY);
    expect(d.total).toBe(180000);
    expect(d.lines[0]).toMatchObject({ read: "BB trứng muối", qty: 5, unit: "bịch", unitPrice: 36000, itemId: "bbtm", unsure: false });
  });

  it("AI's exact matchName wins over fuzzy matching", () => {
    const d = parseReceipt(json({ lines: [{ name: "banh bao", qty: "2", unit: "bịch", matchName: "Bánh bao trứng cút", confident: true }] }), items, groups, TODAY);
    expect(d.lines[0]?.itemId).toBe("bbtc");
  });

  it("AI says new (matchName \"\") → a loose fuzzy match does not override it", () => {
    const withSua = [...items, { ...items[2]!, id: "sua", name: "Sữa đặc", group: "Khác", unit: "hộp" }];
    const d = parseReceipt(json({ lines: [{ name: "Sữa đặc Ông Thọ", qty: "2", unit: "lon", matchName: "", confident: true }] }), withSua, groups, TODAY);
    expect(d.lines[0]?.itemId).toBeUndefined();
    expect(d.lines[0]?.newItem?.name).toBe("Sữa đặc Ông Thọ");
  });

  it("'1,5 kg' chanh dây parses the decimal", () => {
    const d = parseReceipt(json({ lines: [{ name: "Chanh day", qty: "1,5", unit: "kg", unitPrice: 30000, confident: true }] }), items, groups, TODAY);
    expect(d.lines[0]).toMatchObject({ itemId: "cdg", qty: 1.5, unitPrice: 30000, unsure: false });
  });

  it("unknown product → new item with the suggested group, unit and pack", () => {
    const d = parseReceipt(
      json({ lines: [{ name: "Sữa đặc Ông Thọ", qty: "2", unit: "thùng", newGroup: "cà phê", newUnit: "lon", packUnit: "thùng", packSize: 48, confident: true }] }),
      items,
      groups,
      TODAY,
    );
    expect(d.lines[0]?.itemId).toBeUndefined();
    expect(d.lines[0]?.newItem).toEqual({ name: "Sữa đặc Ông Thọ", group: "Cà phê", unit: "lon", pack: { unit: "thùng", size: 48 } });
  });

  it("unsure when the AI says so, the quantity is missing, or the unit can't be converted", () => {
    const d = parseReceipt(
      json({
        lines: [
          { name: "Cam sành", qty: "20", unit: "trái", confident: false },
          { name: "Cam sành", qty: null, unit: "trái", confident: true },
          { name: "Cam sành", qty: "1", unit: "thùng", confident: true },
          { name: "Cam sành", qty: "20", unit: "trái", confident: true },
        ],
      }),
      items,
      groups,
      TODAY,
    );
    expect(d.lines.map((l) => l.unsure)).toEqual([true, true, true, false]);
  });

  it("drops a future date, empty lines and keeps a valid receipt date", () => {
    expect(parseReceipt(json({ date: "2027-01-01", lines: [] }), items, groups, TODAY).date).toBeUndefined();
    expect(parseReceipt(json({ date: "2026-12-04", lines: [{ name: " ", qty: "1" }] }), items, groups, TODAY)).toEqual({
      date: "2026-12-04",
      lines: [],
      supplier: undefined,
      total: undefined,
    });
  });

  it("broken JSON or missing lines → throws", () => {
    expect(() => parseReceipt("```json oops", items, groups, TODAY)).toThrow(/JSON/);
    expect(() => parseReceipt(json({ total: 1 }), items, groups, TODAY)).toThrow(/lines/);
  });
});

describe("totals", () => {
  it("linesTotal needs every line priced", () => {
    expect(linesTotal([{ qty: 5, unitPrice: 36000 }, { qty: 1.5, unitPrice: 30000 }])).toBe(225000);
    expect(linesTotal([{ qty: 5, unitPrice: undefined }])).toBeNull();
  });
  it("warns only above 1 % / 1.000 đ", () => {
    expect(totalMismatch([{ qty: 5, unitPrice: 36000 }], 180000)).toBe(false);
    expect(totalMismatch([{ qty: 5, unitPrice: 36000 }], 180500)).toBe(false);
    expect(totalMismatch([{ qty: 5, unitPrice: 36000 }], 240000)).toBe(true);
  });
});
