import { describe, expect, it } from "vitest";
import { formatMoney, parseMoney, parseQty } from "../../src/lib/money";

describe("formatMoney", () => {
  it.each([
    [1_650_000, "1.650.000 đ"],
    [0, "0 đ"],
    [15_000, "15.000 đ"],
    [-50_000, "-50.000 đ"],
  ])("%d → %s", (n, s) => expect(formatMoney(n)).toBe(s));
});

describe("parseMoney (Review Focus 4)", () => {
  it.each([
    ["1650000", 1_650_000],
    ["1.650.000 đ", 1_650_000],
    ["1.650.000₫", 1_650_000],
    ["1,650,000", 1_650_000],
    [" 800.000 VND ", 800_000],
    ["50k", 50_000],
    ["0", 0],
  ])("%s → %d", (s, n) => expect(parseMoney(s)).toBe(n));

  it.each(["-5", "", "abc", "1.5.x", "12,5đ k", "--1"])("rejects %j", (s) => expect(parseMoney(s)).toBeNull());
});

describe("parseQty (Review Focus 3)", () => {
  it.each([
    ["1,5 kg", 1.5],
    ["10", 10],
    ["2 bịch", 2],
    ["0.5", 0.5],
    [3, 3],
  ] as const)("%j → %d", (s, n) => expect(parseQty(s)).toBe(n));

  it.each(["", "kg", "-2", -1, Number.NaN])("rejects %j", (s) => expect(parseQty(s)).toBeNull());
});
