import type { Item } from "./types";

// Shorthand seen on handwritten receipts / typed by the owner.
const ABBR: Record<string, string> = { bb: "banh bao", cf: "ca phe", cafe: "ca phe", caphe: "ca phe", tm: "trung muoi" };

/** "BB  Trứng-Muối" → "banh bao trung muoi" */
export function normalizeName(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .map((w) => ABBR[w] ?? w)
    .join(" ");
}

function bigrams(s: string): Map<string, number> {
  const m = new Map<string, number>();
  const t = s.replace(/ /g, "");
  for (let i = 0; i < t.length - 1; i++) {
    const g = t.slice(i, i + 2);
    m.set(g, (m.get(g) ?? 0) + 1);
  }
  return m;
}

function dice(a: Map<string, number>, b: Map<string, number>, sizeA: number, sizeB: number): number {
  if (!sizeA || !sizeB) return 0;
  let common = 0;
  for (const [g, n] of a) common += Math.min(n, b.get(g) ?? 0);
  return (2 * common) / (sizeA + sizeB);
}

/** Similarity 0..1 of two names: half word overlap, half character bigrams (tolerates typos). */
export function similarity(a: string, b: string): number {
  const na = normalizeName(a);
  const nb = normalizeName(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const wa = na.split(" ");
  const wb = nb.split(" ");
  const ca = new Map(wa.map((w) => [w, 1]));
  const cb = new Map(wb.map((w) => [w, 1]));
  const words = dice(ca, cb, ca.size, cb.size);
  const ga = bigrams(na);
  const gb = bigrams(nb);
  const chars = dice(ga, gb, na.replace(/ /g, "").length - 1, nb.replace(/ /g, "").length - 1);
  return (words + chars) / 2;
}

export const MATCH_THRESHOLD = 0.55;

/** Best visible item for a name read from a receipt; item is null below the threshold (→ "món mới"). */
export function matchItem<T extends Pick<Item, "name" | "hidden">>(read: string, items: T[]): { item: T | null; score: number } {
  let best: T | null = null;
  let score = 0;
  for (const it of items) {
    if (it.hidden) continue;
    const s = similarity(read, it.name);
    if (s > score) {
      score = s;
      best = it;
    }
  }
  return score >= MATCH_THRESHOLD ? { item: best, score } : { item: null, score };
}
