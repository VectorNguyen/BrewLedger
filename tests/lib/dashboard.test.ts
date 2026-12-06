import { describe, expect, it } from "vitest";
import { byExpenseType, cumulative, dailyStack, dailyTotals, deviationPct, fetchFrom, kpis, monthly, pctChange, soldEstimate } from "../../src/lib/dashboard";
import type { Day, Item, Move } from "../../src/lib/types";

const day = (d: string, cash: number, transfer = 0, expenses: Day["expenses"] = [], extra: Partial<Day> = {}): Day => ({ day: d, cash, transfer, expenses, ...extra });

describe("kpis", () => {
  it("previous period with Thu 0 → delta null, never Infinity/NaN", () => {
    const k = kpis([day("2026-12-05", 1_000_000)], [day("2026-12-04", 0)]);
    expect(k.thu).toBe(1_000_000);
    expect(k.delta.thu).toBeNull();
    expect(k.delta.loi).toBeNull();
  });
  it("+12% vs yesterday; credit sales counted (Sổ nợ)", () => {
    const k = kpis([day("2026-12-05", 2_000_000, 240_000, [{ id: "a", amount: 600_000, type: "Khác" }], { creditSold: 0 })], [day("2026-12-04", 2_000_000)]);
    expect(k).toMatchObject({ thu: 2_240_000, chi: 600_000, loi: 1_640_000 });
    expect(k.delta.thu).toBe(12);
    expect(pctChange(-50, 100)).toBe(-150);
  });
});

describe("dailyTotals", () => {
  it("Thu, Chi, Lời per day of the range, zeros for empty days", () => {
    const r = dailyTotals([day("2026-12-02", 500_000, 300_000, [{ id: "a", amount: 200_000, type: "Đá" }])], ["2026-12-01", "2026-12-02"]);
    expect(r).toEqual([
      { day: "2026-12-01", thu: 0, chi: 0, loi: 0 },
      { day: "2026-12-02", thu: 800_000, chi: 200_000, loi: 600_000 },
    ]);
  });
});

describe("dailyStack", () => {
  it("one row per day, zeros for empty days", () => {
    expect(dailyStack([day("2026-12-02", 5, 3)], ["2026-12-01", "2026-12-02"])).toEqual([
      { day: "2026-12-01", cash: 0, transfer: 0 },
      { day: "2026-12-02", cash: 5, transfer: 3 },
    ]);
  });
});

describe("cumulative", () => {
  it("December (31 days) vs November (30 days): last month's line stops at 30; this month stops today", () => {
    const days = [day("2026-11-01", 100), day("2026-11-30", 50), day("2026-12-01", 70), day("2026-12-05", 30)];
    const c = cumulative(days, "2026-12-05", "2026-12-05");
    expect(c).toHaveLength(31);
    expect(c[0]).toEqual({ dom: 1, thisMonth: 70, lastMonth: 100 });
    expect(c[4]).toEqual({ dom: 5, thisMonth: 100, lastMonth: 100 });
    expect(c[5]?.thisMonth).toBeNull();
    expect(c[29]?.lastMonth).toBe(150);
    expect(c[30]).toEqual({ dom: 31, thisMonth: null, lastMonth: null });
  });
  it("March vs February (28 days)", () => {
    const c = cumulative([day("2026-02-28", 10)], "2026-03-31", "2026-03-31");
    expect(c).toHaveLength(31);
    expect(c[27]?.lastMonth).toBe(10);
    expect(c[28]?.lastMonth).toBeNull();
  });
});

describe("monthly / byExpenseType", () => {
  it("6 months oldest first, across the year boundary", () => {
    const m = monthly([day("2026-12-05", 100), day("2026-07-10", 40)], "2026-12-05");
    expect(m.map((x) => x.month)).toEqual(["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"]);
    expect(m[0]?.thu).toBe(40);
    expect(m[5]?.thu).toBe(100);
    expect(monthly([], "2027-02-01", 3).map((x) => x.month)).toEqual(["2026-12", "2027-01", "2027-02"]);
  });
  it("expenses by type, biggest first", () => {
    const d = [day("x", 0, 0, [{ id: "1", amount: 30, type: "Đá" }, { id: "2", amount: 450, type: "Nhập hàng" }]), day("y", 0, 0, [{ id: "3", amount: 40, type: "Đá" }])];
    expect(byExpenseType(d)).toEqual([{ type: "Nhập hàng", amount: 450 }, { type: "Đá", amount: 70 }]);
  });
  it("fetchFrom covers 6 months and the previous week", () => {
    expect(fetchFrom("week", "2026-12-05")).toBe("2026-07-01");
    expect(fetchFrom("day", "2026-07-01")).toBe("2026-02-01");
  });
});

describe("soldEstimate (AC-14)", () => {
  const cam: Item = { id: "cam", name: "Cam", group: "Trái cây", unit: "trái", stock: 0, red: 5, price: 25_000, countMode: "daily", hidden: false };
  const da: Item = { id: "da", name: "Đá", group: "Khác", unit: "bao", stock: 0, red: 1, countMode: "daily", hidden: false };
  const mv = (itemId: string, d: string, h: number, type: Move["type"], delta: number, after: number): Move => ({
    id: `${itemId}${d}${h}`, itemId, type, delta, after, day: d, at: new Date(`${d}T${String(h).padStart(2, "0")}:00:00+07:00`),
  });
  const moves = [
    mv("cam", "2026-12-04", 21, "count", 0, 30), // baseline before the period
    mv("cam", "2026-12-05", 9, "in", 20, 50),
    mv("cam", "2026-12-05", 21, "count", -40, 10), // 30 + 20 − 10 = 40
    mv("da", "2026-12-05", 21, "count", 0, 3), // no baseline → no estimate
  ];
  it("uses the count before the period as the start and adds stock-in", () => {
    const s = soldEstimate(moves, [cam, da], "2026-12-05", "2026-12-05");
    expect(s.perItem.map((p) => [p.item.id, p.sold])).toEqual([["cam", 40]]);
    expect(s.revenueEst).toBe(1_000_000);
    expect(s.hasData).toBe(true);
  });
  it("nothing counted → no data (empty state, no NaN)", () => {
    expect(soldEstimate([], [cam], "2026-12-05", "2026-12-05")).toEqual({ perItem: [], revenueEst: 0, hasData: false });
  });
});

describe("deviationPct", () => {
  it("2.980.000 estimated vs 2.450.000 real → ≈ 21.6%", () => {
    expect(deviationPct(2_980_000, 2_450_000)).toBeCloseTo(21.6, 1);
  });
  it("no takings → null", () => expect(deviationPct(100, 0)).toBeNull());
});
