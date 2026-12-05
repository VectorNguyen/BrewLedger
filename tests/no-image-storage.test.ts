// AC-10 / AC-31: receipt photos and voice notes are never uploaded or written to Firestore. Static check over src/.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
}

const src = files("src").map((p) => ({ p, text: readFileSync(p, "utf8") }));

describe("AC-10: no image storage", () => {
  it("no Firebase Storage or upload APIs anywhere", () => {
    for (const { p, text } of src) expect(text, p).not.toMatch(/firebase\/storage|uploadBytes|uploadString|getStorage/);
  });
  it("no localStorage / IndexedDB writes of images", () => {
    for (const { p, text } of src) expect(text, p).not.toMatch(/localStorage\.setItem|indexedDB\.open/);
  });
  it("the Firestore layer never sees base64 / inlineData", () => {
    for (const { p, text } of src.filter((f) => f.p.includes(`${join("src", "data")}`) && !f.p.endsWith("receiptAi.ts") && !f.p.endsWith("voiceAi.ts"))) {
      expect(text, p).not.toMatch(/base64|inlineData/);
    }
  });
});
