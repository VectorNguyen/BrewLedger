const fmt = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });

/** 1650000 → "1.650.000 đ" */
export function formatMoney(n: number): string {
  return `${fmt.format(Math.round(n))} đ`;
}

/**
 * Money typed or pasted on an iPhone: "1650000", "1.650.000 đ", "1,650,000", "50k", "1.650.000₫".
 * Returns a non-negative integer of VND, or null when it isn't one.
 */
export function parseMoney(s: string): number | null {
  let t = s.trim().toLowerCase().replace(/\s+/g, "");
  t = t.replace(/(vnđ|vnd|đồng|đ|₫|d)$/u, "");
  let mult = 1;
  if (/k$/.test(t)) {
    mult = 1000;
    t = t.slice(0, -1);
  }
  t = t.replace(/[.,]/g, "");
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t) * mult;
  return Number.isSafeInteger(n) ? n : null;
}

/** "1,5 kg" → 1.5 · "10" → 10 · "2 bịch" → 2 · 3 → 3. Null when there is no non-negative number. */
export function parseQty(s: string | number): number | null {
  if (typeof s === "number") return Number.isFinite(s) && s >= 0 ? s : null;
  const m = s.trim().match(/^\+?(\d+(?:[.,]\d+)?)/);
  if (!m || !m[1]) return null;
  const n = Number(m[1].replace(",", "."));
  return Number.isFinite(n) ? n : null;
}
