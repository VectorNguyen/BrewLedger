import { describe, expect, it } from "vitest";
import { avgPerDay, dayTotals, estimateSold, itemStatus, sortByStatus } from "../../src/lib/stock";
import { DEFAULT_SETTINGS, type Move } from "../../src/lib/types";

describe("estimateSold (AC-14, Review Focus 5)", () => {
  it("30 → 3 with nothing in = 27", () => expect(estimateSold(30, 0, 3)).toBe(27));
  it("30 + 20 in → 10 = 40", () => expect(estimateSold(30, 20, 10)).toBe(40));
  it("count went up without stock-in → 0, never negative", () => expect(estimateSold(5, 0, 8)).toBe(0));
});

describe("itemStatus (spec 8.4, AC-15, AC-21)", () => {
  const s = DEFAULT_SETTINGS;
  it("stock = red → red", () => expect(itemStatus({ stock: 5, red: 5 }, s)).toBe("red"));
  it("0 stock → red", () => expect(itemStatus({ stock: 0, red: 0 }, s)).toBe("red"));
  it("7 ≤ 5 × 1.5 → orange", () => expect(itemStatus({ stock: 7, red: 5 }, s)).toBe("orange"));
  it("own orange 6 overrides the factor → ok", () => expect(itemStatus({ stock: 7, red: 5, orange: 6 }, s)).toBe("ok"));
  it("8 left at 4/day = 2 days → orange", () => expect(itemStatus({ stock: 8, red: 5 }, s, 4)).toBe("orange"));
  it("days-left rule can be switched off", () =>
    expect(itemStatus({ stock: 8, red: 5 }, { ...s, daysLeftOn: false }, 4)).toBe("ok"));
  it("changing the factor changes the colour immediately", () =>
    expect(itemStatus({ stock: 9, red: 5 }, { ...s, orangeFactor: 2 })).toBe("orange"));
  it("no average yet → only thresholds count", () => expect(itemStatus({ stock: 8, red: 5 }, s, null)).toBe("ok"));
});

describe("sortByStatus", () => {
  it("red first, then orange, then ok; by name inside", () => {
    const rows = sortByStatus([
      { item: { name: "Dừa" }, status: "ok" as const },
      { item: { name: "Cam" }, status: "orange" as const },
      { item: { name: "Bánh bao" }, status: "red" as const },
      { item: { name: "Bánh bao chay" }, status: "orange" as const },
    ]);
    expect(rows.map((r) => r.item.name)).toEqual(["Bánh bao", "Bánh bao chay", "Cam", "Dừa"]);
  });
});

const mv = (day: string, hour: number, type: Move["type"], delta: number, after: number): Move => ({
  id: `${day}-${hour}`,
  itemId: "cam",
  type,
  delta,
  after,
  day,
  at: new Date(`${day}T${String(hour).padStart(2, "0")}:00:00+07:00`),
});

describe("avgPerDay", () => {
  it("needs at least 2 counts", () => {
    expect(avgPerDay([mv("2026-12-01", 21, "count", 0, 30)], 14, "2026-12-04")).toBeNull();
  });
  it("(30 + 20 − 10) + (10 − 4) over 3 days = 46/3", () => {
    const moves = [
      mv("2026-12-04", 21, "count", -6, 4),
      mv("2026-12-01", 21, "count", 0, 30),
      mv("2026-12-02", 9, "in", 20, 50),
      mv("2026-12-03", 21, "count", -40, 10),
    ];
    expect(avgPerDay(moves, 14, "2026-12-04")).toBeCloseTo(46 / 3);
  });
  it("ignores counts outside the window", () => {
    const moves = [mv("2026-11-01", 21, "count", 0, 100), mv("2026-12-03", 21, "count", 0, 30), mv("2026-12-04", 21, "count", -10, 20)];
    expect(avgPerDay(moves, 14, "2026-12-04")).toBe(10);
  });
});

describe("dayTotals (AC-12)", () => {
  it("thu = cash + transfer, chi = expenses, lời = thu − chi", () => {
    const d = {
      cash: 1_650_000,
      transfer: 800_000,
      expenses: [
        { id: "a", amount: 320_000, type: "Nhập hàng" },
        { id: "b", amount: 50_000, type: "Nguyên liệu lặt vặt" },
      ],
    };
    expect(dayTotals(d)).toEqual({ thu: 2_450_000, chi: 370_000, loi: 2_080_000 });
  });
  it("Sổ nợ: credit sold adds, repayments received are taken out (AC-25)", () => {
    expect(dayTotals({ cash: 1_000_000, transfer: 0, creditSold: 25_000, creditPaid: 50_000, expenses: [] }).thu).toBe(975_000);
  });
  it("loss is negative", () => {
    expect(dayTotals({ cash: 0, transfer: 0, expenses: [{ id: "a", amount: 10_000, type: "Khác" }] }).loi).toBe(-10_000);
  });
});
