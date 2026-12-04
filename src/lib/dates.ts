// Day keys are YYYY-MM-DD in Vietnam time (Asia/Ho_Chi_Minh, UTC+7, no DST).
// Never use toISOString().slice(0, 10): that is the UTC date.

const vnDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function dayKey(d: Date = new Date()): string {
  return vnDate.format(d);
}

const KEY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Calendar arithmetic on keys is done at UTC midnight, independent of the device time zone. */
function toUtc(key: string): Date {
  const m = KEY.exec(key);
  if (!m) throw new Error(`Ngày không hợp lệ: ${key}`);
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
}

function fromUtc(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(key: string, n: number): string {
  const d = toUtc(key);
  d.setUTCDate(d.getUTCDate() + n);
  return fromUtc(d);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / 86_400_000);
}

export type PeriodKind = "day" | "week" | "month";

/** Range containing `anchor`. Weeks start on Monday. */
export function periodRange(kind: PeriodKind, anchor: string): { from: string; to: string; days: string[] } {
  let from: string;
  let to: string;
  if (kind === "day") {
    from = to = anchor;
  } else if (kind === "week") {
    const dow = (toUtc(anchor).getUTCDay() + 6) % 7; // Monday = 0
    from = addDays(anchor, -dow);
    to = addDays(from, 6);
  } else {
    const d = toUtc(anchor);
    from = fromUtc(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)));
    to = fromUtc(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)));
  }
  const days: string[] = [];
  for (let k = from; k <= to; k = addDays(k, 1)) days.push(k);
  return { from, to, days };
}

/** The same kind of period just before / after the one containing `anchor`. */
export function shiftPeriod(kind: PeriodKind, anchor: string, step: -1 | 1): string {
  const { from, to } = periodRange(kind, anchor);
  return step < 0 ? addDays(from, -1) : addDays(to, 1);
}
