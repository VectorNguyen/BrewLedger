// Spec 8.8 (v1.7): how full the fruit crates on the 3D cart look, from real stock.
import { normalizeName } from "./match";
import type { Item } from "./types";

export type Fruit = "cam" | "chanhDay" | "chanh" | "dua";
export type FruitLevels = Record<Fruit, number>;

/** First word(s) of the normalized item name that pick each crate. "Chanh dây" must not count as "Chanh". */
const MATCH: Record<Fruit, (n: string) => boolean> = {
  cam: (n) => n === "cam" || n.startsWith("cam "),
  chanhDay: (n) => n.startsWith("chanh day"),
  chanh: (n) => (n === "chanh" || n.startsWith("chanh ")) && !n.startsWith("chanh day"),
  dua: (n) => n === "dua" || n.startsWith("dua "),
};

/** Stock at or above this many times the red level reads as a full crate. */
const FULL_AT = 3;
const MIN = 0.1;

/**
 * 0.1…1 per crate. A crate with no matching item is shown full (1) so a shop without
 * that fruit still sees a nice cart; several matching items (Cam sành + Cam xoàn) add up.
 */
export function fruitLevels(items: Pick<Item, "name" | "stock" | "red" | "hidden">[]): FruitLevels {
  const out = {} as FruitLevels;
  for (const f of Object.keys(MATCH) as Fruit[]) {
    const hits = items.filter((it) => !it.hidden && MATCH[f](normalizeName(it.name)));
    if (!hits.length) {
      out[f] = 1;
      continue;
    }
    const stock = hits.reduce((s, it) => s + Math.max(0, it.stock), 0);
    const full = hits.reduce((s, it) => s + Math.max(1, it.red) * FULL_AT, 0);
    out[f] = Math.min(1, Math.max(MIN, stock / full));
  }
  return out;
}
