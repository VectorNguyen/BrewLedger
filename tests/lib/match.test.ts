import { describe, expect, it } from "vitest";
import { matchItem, normalizeName } from "../../src/lib/match";

const items = [
  { name: "Bánh bao trứng muối", hidden: false },
  { name: "Bánh bao trứng cút", hidden: false },
  { name: "Cam sành", hidden: false },
  { name: "Dừa xiêm", hidden: false },
  { name: "Chanh dây", hidden: true },
];

describe("normalizeName", () => {
  it("strips accents, case, punctuation; expands BB", () => {
    expect(normalizeName("BB  Trứng-Muối")).toBe("banh bao trung muoi");
    expect(normalizeName("Đường")).toBe("duong");
  });
});

describe("matchItem (Review Focus 3)", () => {
  it("'BB trứng muối' → Bánh bao trứng muối, not trứng cút", () => {
    expect(matchItem("BB trứng muối", items).item?.name).toBe("Bánh bao trứng muối");
  });
  it("no accents from AI still matches", () => {
    expect(matchItem("banh bao trung cut", items).item?.name).toBe("Bánh bao trứng cút");
  });
  it("small typo still matches", () => {
    expect(matchItem("Dua xiem", items).item?.name).toBe("Dừa xiêm");
    expect(matchItem("cam sanh loai 1", items).item?.name).toBe("Cam sành");
  });
  it("unknown product → null (món mới)", () => {
    expect(matchItem("Sữa đặc Ông Thọ", items).item).toBeNull();
  });
  it("hidden items are not suggested", () => {
    expect(matchItem("Chanh dây", items).item).toBeNull();
  });
});
