import { daysBetween } from "./dates";
import type { Day, Item, Move, Settings } from "./types";

export type Status = "red" | "orange" | "ok";

/** Sold between two counts = previous count + stock-in in between − this count; never negative (AC-14). */
export function estimateSold(prevCount: number, inBetween: number, nowCount: number): number {
  return Math.max(0, prevCount + inBetween - nowCount);
}

/**
 * Average sold per day for one item, from its count moves within the last `window` days (spec 8.4).
 * `moves` are that item's moves (any type, any order). Null until there are at least 2 counts.
 */
export function avgPerDay(moves: Move[], window: number, today: string): number | null {
  const sorted = [...moves].sort((a, b) => a.at.getTime() - b.at.getTime());
  const inWindow = sorted.filter((m) => daysBetween(m.day, today) < window && daysBetween(m.day, today) >= 0);
  const counts = inWindow.filter((m) => m.type === "count");
  if (counts.length < 2) return null;
  const first = counts[0]!;
  const last = counts[counts.length - 1]!;
  let sold = 0;
  let prev = first;
  let received = 0;
  for (const m of inWindow) {
    if (m.at <= first.at) continue;
    if (m.type === "in") received += m.delta;
    if (m.type === "count") {
      sold += estimateSold(prev.after, received, m.after);
      prev = m;
      received = 0;
    }
  }
  const span = Math.max(1, daysBetween(first.day, last.day));
  return sold / span;
}

/** Red ≤ red threshold; orange ≤ own orange (or red × factor) or ≤ N days of stock left (spec 8.4). */
export function itemStatus(
  item: Pick<Item, "stock" | "red" | "orange">,
  s: Pick<Settings, "orangeFactor" | "daysLeftOn" | "daysLeft">,
  avg: number | null = null,
): Status {
  if (item.stock <= item.red) return "red";
  const orangeAt = item.orange ?? item.red * s.orangeFactor;
  if (item.stock <= orangeAt) return "orange";
  if (s.daysLeftOn && avg !== null && avg > 0 && item.stock / avg <= s.daysLeft) return "orange";
  return "ok";
}

const RANK: Record<Status, number> = { red: 0, orange: 1, ok: 2 };

/** Red first, then orange, then by name (AC-15). */
export function sortByStatus<R extends { item: { name: string }; status: Status }>(rows: R[]): R[] {
  return [...rows].sort((a, b) => RANK[a.status] - RANK[b.status] || a.item.name.localeCompare(b.item.name, "vi"));
}

/**
 * Thu = cash + transfer + credit sold − repayments received; Chi = sum of expenses; Lời = Thu − Chi
 * (spec 7.4 v1.5, AC-12, AC-25). Repayments are already inside the counted cash/transfer, so they are taken out.
 */
export function dayTotals(
  day: Pick<Day, "cash" | "transfer" | "expenses" | "creditSold" | "creditPaid">,
): { thu: number; chi: number; loi: number } {
  const thu = day.cash + day.transfer + (day.creditSold ?? 0) - (day.creditPaid ?? 0);
  const chi = day.expenses.reduce((sum, e) => sum + e.amount, 0);
  return { thu, chi, loi: thu - chi };
}
