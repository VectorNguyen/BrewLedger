import { describe, expect, it } from "vitest";
import { addDays, dayKey, daysBetween, periodRange, shiftPeriod } from "../../src/lib/dates";

describe("dayKey in Vietnam time (Review Focus 1)", () => {
  it("00:30 VN on 5/12 is 17:30 UTC on 4/12 → 2026-12-05", () => {
    expect(dayKey(new Date("2026-12-04T17:30:00Z"))).toBe("2026-12-05");
  });
  it("23:30 VN stays on the same day", () => {
    expect(dayKey(new Date("2026-12-04T16:30:00Z"))).toBe("2026-12-04");
  });
  it("midnight VN exactly rolls over", () => {
    expect(dayKey(new Date("2026-12-04T16:59:59Z"))).toBe("2026-12-04");
    expect(dayKey(new Date("2026-12-04T17:00:00Z"))).toBe("2026-12-05");
  });
});

describe("periodRange", () => {
  it("week starts Monday: Fri 2026-12-04 → 30/11..06/12", () => {
    const r = periodRange("week", "2026-12-04");
    expect(r.from).toBe("2026-11-30");
    expect(r.to).toBe("2026-12-06");
    expect(r.days).toHaveLength(7);
  });
  it("Sunday belongs to the week before it", () => {
    expect(periodRange("week", "2026-12-06").from).toBe("2026-11-30");
  });
  it("month covers the whole month incl. February in a leap year", () => {
    expect(periodRange("month", "2026-12-04")).toMatchObject({ from: "2026-12-01", to: "2026-12-31" });
    expect(periodRange("month", "2028-02-10").days).toHaveLength(29);
  });
  it("day is a single day", () => {
    expect(periodRange("day", "2026-12-04").days).toEqual(["2026-12-04"]);
  });
  it("shifts to the previous / next period", () => {
    expect(shiftPeriod("month", "2026-12-04", -1)).toBe("2026-11-30");
    expect(shiftPeriod("week", "2026-12-04", 1)).toBe("2026-12-07");
    expect(shiftPeriod("day", "2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("addDays / daysBetween", () => {
  it("crosses month and year boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(daysBetween("2026-11-30", "2026-12-04")).toBe(4);
  });
  it("rejects malformed keys", () => {
    expect(() => addDays("04-12-2026", 1)).toThrow(/Ngày không hợp lệ/);
  });
});
