// Pure aggregations for the Tổng quan tab (spec §9). No Firebase, unit-tested.
import { addDays, daysBetween, periodRange, type PeriodKind } from "./dates";
import { dayTotals, estimateSold } from "./stock";
import type { Day, Item, Move } from "./types";

export type Totals = { thu: number; chi: number; loi: number };

const sumTotals = (days: Day[]): Totals =>
  days.reduce(
    (s, d) => {
      const t = dayTotals(d);
      return { thu: s.thu + t.thu, chi: s.chi + t.chi, loi: s.loi + t.loi };
    },
    { thu: 0, chi: 0, loi: 0 },
  );

/** % change vs the previous value; null when there is nothing to compare with (never Infinity / NaN). */
export function pctChange(now: number, before: number): number | null {
  if (!before) return null;
  return Math.round(((now - before) / Math.abs(before)) * 1000) / 10;
}

export function inRange(days: Day[], from: string, to: string): Day[] {
  return days.filter((d) => d.day >= from && d.day <= to);
}

/** A day counts as "entered" when it has any money or expense on it. */
export const hasMoney = (d: Day) => !!(d.cash || d.transfer || d.expenses.length || d.creditSold || d.creditPaid);

export function kpis(days: Day[], prevDays: Day[]): Totals & { delta: { thu: number | null; chi: number | null; loi: number | null } } {
  const now = sumTotals(days);
  const prev = sumTotals(prevDays);
  return { ...now, delta: { thu: pctChange(now.thu, prev.thu), chi: pctChange(now.chi, prev.chi), loi: pctChange(now.loi, prev.loi) } };
}

/** Spec 9 (v1.9): Thu, Chi and Lời for every day of the range (zeros for days without entries). */
export function dailyTotals(days: Day[], range: string[]): ({ day: string } & Totals)[] {
  const byDay = new Map(days.map((d) => [d.day, d]));
  return range.map((day) => {
    const d = byDay.get(day);
    return { day, ...(d ? dayTotals(d) : { thu: 0, chi: 0, loi: 0 }) };
  });
}

/** One row per day of the range (zeros for days without entries) for the stacked bar. */
export function dailyStack(days: Day[], range: string[]): { day: string; cash: number; transfer: number }[] {
  const byDay = new Map(days.map((d) => [d.day, d]));
  return range.map((day) => ({ day, cash: byDay.get(day)?.cash ?? 0, transfer: byDay.get(day)?.transfer ?? 0 }));
}

/**
 * Running Thu by day-of-month, this month vs last month. A month's line stops at its last day
 * (30 vs 31 days) and this month's stops at `today`. null = no point drawn.
 */
export function cumulative(days: Day[], monthAnchor: string, today: string): { dom: number; thisMonth: number | null; lastMonth: number | null }[] {
  const cur = periodRange("month", monthAnchor);
  const prev = periodRange("month", addDays(cur.from, -1));
  const run = (range: string[], stopAt: string) => {
    const byDay = new Map(days.map((d) => [d.day, dayTotals(d).thu]));
    let acc = 0;
    return range.map((day) => {
      acc += byDay.get(day) ?? 0;
      return day <= stopAt ? acc : null;
    });
  };
  const a = run(cur.days, today);
  const b = run(prev.days, prev.to);
  const len = Math.max(a.length, b.length);
  return Array.from({ length: len }, (_, i) => ({ dom: i + 1, thisMonth: a[i] ?? null, lastMonth: b[i] ?? null }));
}

/** Thu / Chi / Lời for the `n` months ending with the month of `anchor`, oldest first. */
export function monthly(days: Day[], anchor: string, n = 6): ({ month: string } & Totals)[] {
  const out: ({ month: string } & Totals)[] = [];
  let a = anchor;
  for (let i = 0; i < n; i++) {
    const r = periodRange("month", a);
    out.unshift({ month: r.from.slice(0, 7), ...sumTotals(inRange(days, r.from, r.to)) });
    a = addDays(r.from, -1);
  }
  return out;
}

/** Expenses grouped by type, biggest first (horizontal bars — never a pie). */
export function byExpenseType(days: Day[]): { type: string; amount: number }[] {
  const m = new Map<string, number>();
  for (const d of days) for (const e of d.expenses) m.set(e.type, (m.get(e.type) ?? 0) + e.amount);
  return [...m].map(([type, amount]) => ({ type, amount })).sort((x, y) => y.amount - x.amount);
}

/**
 * Sold between counts (AC-14) for counts that fall in [from, to]. The count before `from` is the
 * starting point, so pass moves from a bit earlier than `from`. Revenue only for items with a price.
 */
export function soldEstimate(moves: Move[], items: Item[], from: string, to: string): { perItem: { item: Item; sold: number }[]; revenueEst: number; hasData: boolean } {
  const byItem = new Map<string, Move[]>();
  for (const m of moves) if (m.day <= to) byItem.set(m.itemId, [...(byItem.get(m.itemId) ?? []), m]);
  const perItem: { item: Item; sold: number }[] = [];
  let revenueEst = 0;
  let hasData = false;
  for (const item of items) {
    const ms = (byItem.get(item.id) ?? []).sort((a, b) => a.at.getTime() - b.at.getTime());
    let prev: Move | null = null;
    let received = 0;
    let sold = 0;
    let pairs = 0;
    for (const m of ms) {
      if (m.type === "in") {
        if (prev) received += m.delta;
        continue;
      }
      if (m.type !== "count") continue;
      if (prev && m.day >= from) {
        sold += estimateSold(prev.after, received, m.after);
        pairs++;
      }
      prev = m;
      received = 0;
    }
    if (pairs) {
      hasData = true;
      perItem.push({ item, sold: Math.round(sold * 1000) / 1000 });
      if (item.price) revenueEst += sold * item.price;
    }
  }
  perItem.sort((a, b) => b.sold - a.sold);
  return { perItem, revenueEst: Math.round(revenueEst), hasData };
}

/** How far the stock-based revenue estimate is from real takings, in %. null when there is no takings. */
export function deviationPct(revenueEst: number, thu: number): number | null {
  if (!thu) return null;
  return Math.round(((revenueEst - thu) / thu) * 1000) / 10;
}

/** The period just before (same length kind). */
export function previousRange(kind: PeriodKind, anchor: string) {
  const { from } = periodRange(kind, anchor);
  return periodRange(kind, addDays(from, -1));
}

/** First day to fetch so every card has its data: 6 months back and the previous period. */
export function fetchFrom(kind: PeriodKind, anchor: string): string {
  const sixMonths = monthly([], anchor, 6)[0]!.month + "-01";
  const prev = previousRange(kind, anchor).from;
  const lastMonth = periodRange("month", addDays(periodRange("month", anchor).from, -1)).from;
  return [sixMonths, prev, lastMonth].sort()[0]!;
}

export const daysSpan = (from: string, to: string) => daysBetween(from, to) + 1;
