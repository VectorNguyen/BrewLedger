import { describe, expect, it } from "vitest";
import { fruitLevels } from "../../src/lib/cart";

const it_ = (name: string, stock: number, red: number, hidden = false) => ({ name, stock, red, hidden });

describe("fruitLevels (AC-36)", () => {
  it("low orange stock → nearly empty crate, restock → full", () => {
    expect(fruitLevels([it_("Cam sành", 2, 15)]).cam).toBe(0.1);
    expect(fruitLevels([it_("Cam sành", 22, 15)]).cam).toBeCloseTo(22 / 45);
    expect(fruitLevels([it_("Cam sành", 60, 15)]).cam).toBe(1);
  });
  it("no matching item → crate shown full", () => {
    expect(fruitLevels([])).toEqual({ cam: 1, chanhDay: 1, chanh: 1, dua: 1 });
  });
  it("'Chanh dây' is not counted as 'Chanh', and accents / case do not matter", () => {
    const l = fruitLevels([it_("CHANH DÂY", 3, 10), it_("chanh", 30, 10), it_("Dừa xiêm", 15, 5)]);
    expect(l.chanhDay).toBe(0.1);
    expect(l.chanh).toBe(1);
    expect(l.dua).toBe(1);
  });
  it("hidden items are ignored; 'Cà phê' and 'Bánh cam' do not match Cam", () => {
    const l = fruitLevels([it_("Cam", 0, 10, true), it_("Cà phê", 0, 1), it_("Bánh cam", 0, 5)]);
    expect(l.cam).toBe(1);
  });
  it("several items of the same fruit add up", () => {
    expect(fruitLevels([it_("Cam sành", 10, 10), it_("Cam xoàn", 5, 5)]).cam).toBeCloseTo(15 / 45);
  });
});
