import { describe, expect, it } from "vitest";
import { toBase } from "../../src/lib/units";

const banhBao = { unit: "cái", pack: { unit: "bịch", size: 4 } };

describe("toBase (AC-06)", () => {
  it("5 bịch × 4 = +20 cái", () => {
    expect(toBase(5, "bịch", banhBao)).toEqual({ qtyBase: 20, label: "5 bịch × 4 = +20 cái" });
  });
  it("same unit passes through", () => {
    expect(toBase(12, "cái", banhBao)).toEqual({ qtyBase: 12, label: "+12 cái" });
  });
  it("unit match ignores case and accents (AI may drop them)", () => {
    expect(toBase(2, "BICH", banhBao)?.qtyBase).toBe(8);
  });
  it("kg aliases and decimals", () => {
    expect(toBase(1.5, "ký", { unit: "kg" })).toEqual({ qtyBase: 1.5, label: "+1,5 kg" });
  });
  it("empty unit means the counting unit", () => {
    expect(toBase(3, "", { unit: "trái" })?.qtyBase).toBe(3);
  });
  it("unknown unit → null so the review screen asks", () => {
    expect(toBase(1, "thùng", banhBao)).toBeNull();
  });
});
