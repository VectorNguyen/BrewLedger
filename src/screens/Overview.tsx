import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { ArrowDownRight, ArrowUpRight, BarChart3, ChevronLeft, ChevronRight, ClipboardList, Mic, PencilLine, TriangleAlert } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ComposedChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { addDays, dayKey, periodRange, shiftPeriod, type PeriodKind } from "../lib/dates";
import { formatMoney } from "../lib/money";
import { byExpenseType, cumulative, dailyStack, deviationPct, fetchFrom, hasMoney, inRange, kpis, monthly, previousRange, soldEstimate } from "../lib/dashboard";
import { useDays, useMoves } from "../data/repo";
import { useStockRows } from "../data/stockRows";
import { TopBar } from "../ui/TopBar";
import { StatusChip } from "../ui/StatusChip";
import { EmptyState, ErrorBox, Skeleton, btnPrimary } from "../ui/States";
import { formatQty } from "../ui/format";

const KINDS: [PeriodKind, string][] = [
  ["day", "Hôm nay"],
  ["week", "Tuần"],
  ["month", "Tháng"],
];
const PREV_LABEL: Record<PeriodKind, string> = { day: "hôm trước", week: "tuần trước", month: "tháng trước" };
const C = { cash: "var(--color-cash)", transfer: "var(--color-transfer)", ink: "var(--color-foreground)", muted: "var(--color-muted-foreground)", grid: "var(--color-border)" };

const dm = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;
/** Axis ticks: 1.650.000 → "1,6tr", 800.000 → "800k". */
export function shortMoney(n: number): string {
  const a = Math.abs(n);
  if (a >= 1_000_000) return `${formatQty(Math.round(n / 100_000) / 10)}tr`;
  if (a >= 1_000) return `${Math.round(n / 1000)}k`;
  return String(n);
}

function periodLabel(kind: PeriodKind, anchor: string, today: string): string {
  const r = periodRange(kind, anchor);
  if (kind === "day") return anchor === today ? `Hôm nay, ${dm(anchor)}` : anchor === addDays(today, -1) ? `Hôm qua, ${dm(anchor)}` : dm(anchor);
  if (kind === "week") return `${dm(r.from)} – ${dm(r.to)}`;
  return `Tháng ${anchor.slice(5, 7)}/${anchor.slice(0, 4)}`;
}

/** Tab Tổng quan (spec §9, AC-16, AC-17). */
export default function Overview() {
  const today = dayKey();
  const [kind, setKind] = useState<PeriodKind>("day");
  const [anchor, setAnchor] = useState(today);
  const range = periodRange(kind, anchor);
  const prev = previousRange(kind, anchor);
  const days = useDays(fetchFrom(kind, anchor), range.to);
  const moves = useMoves(addDays(range.from, -14), range.to);
  const stock = useStockRows();

  const data = useMemo(() => {
    const cur = inRange(days.data, range.from, range.to);
    const k = kpis(cur, inRange(days.data, prev.from, prev.to));
    const sold = soldEstimate(moves.data, stock.items, range.from, range.to);
    return {
      cur,
      k,
      any: cur.some(hasMoney),
      stack: dailyStack(cur, range.days),
      cum: cumulative(days.data, anchor, today),
      months: monthly(days.data, anchor, 6),
      expenses: byExpenseType(cur),
      sold,
      dev: deviationPct(sold.revenueEst, k.thu),
    };
  }, [days.data, moves.data, stock.items, range.from, range.to, range.days, prev.from, prev.to, anchor, today]);

  const todayEntered = days.data.some((d) => d.day === today && hasMoney(d));
  const low = stock.rows.filter((r) => r.status !== "ok").slice(0, 5);
  const devOn = stock.settings.deviationOn && data.dev !== null && Math.abs(data.dev) > stock.settings.deviationPct;
  const atLatest = shiftPeriod(kind, anchor, 1) > today;

  return (
    <>
      <TopBar title="Tổng quan" />
      <div className="flex flex-col gap-3 px-4 pt-1 pb-4">
        <Link to="/" className="flex min-h-11 items-center gap-2 self-start rounded-full bg-primary-soft px-4 text-caption font-semibold text-primary">
          <Mic size={16} aria-hidden /> Màn hình nói để ghi
        </Link>
        <div role="tablist" aria-label="Khoảng thời gian" className="grid grid-cols-3 gap-1 rounded-control bg-border/60 p-1">
          {KINDS.map(([k, label]) => (
            <button
              key={k}
              role="tab"
              aria-selected={kind === k}
              onClick={() => {
                setKind(k);
                setAnchor(today);
              }}
              className="h-10 rounded-[10px] text-caption font-semibold text-muted-foreground aria-selected:bg-card aria-selected:text-foreground aria-selected:shadow-card"
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between">
          <button type="button" aria-label="Kỳ trước" onClick={() => setAnchor(shiftPeriod(kind, anchor, -1))} className="grid size-11 place-items-center rounded-control active:bg-primary-soft">
            <ChevronLeft size={24} aria-hidden />
          </button>
          <p className="text-section font-semibold" aria-live="polite">{periodLabel(kind, anchor, today)}</p>
          <button type="button" aria-label="Kỳ sau" disabled={atLatest} onClick={() => setAnchor(shiftPeriod(kind, anchor, 1))} className="grid size-11 place-items-center rounded-control active:bg-primary-soft disabled:opacity-30">
            <ChevronRight size={24} aria-hidden />
          </button>
        </div>

        {!days.loading && !todayEntered && range.from <= today && today <= range.to && (
          <Link to="/tien" className="flex items-center gap-3 rounded-card bg-primary-soft p-4 text-primary">
            <PencilLine size={22} aria-hidden />
            <span className="flex-1 font-semibold">Chưa ghi tiền hôm nay</span>
            <span className="font-semibold underline">Ghi ngay</span>
          </Link>
        )}

        {days.error ? (
          <ErrorBox message="Không tải được số liệu. Kiểm tra mạng." onRetry={() => location.reload()} />
        ) : days.loading ? (
          <Skeleton rows={4} />
        ) : !data.any ? (
          <EmptyState icon={BarChart3} text="Kỳ này chưa có số liệu. Ghi tiền ở tab Tiền để xem tổng quan." action={<Link to="/tien" className={btnPrimary}>Mở tab Tiền</Link>} />
        ) : (
          <>
            <section aria-label="Thu chi lời" className="grid grid-cols-2 gap-2">
              <Kpi label="Thu" value={data.k.thu} delta={data.k.delta.thu} prev={PREV_LABEL[kind]} />
              <Kpi label="Chi" value={data.k.chi} delta={data.k.delta.chi} prev={PREV_LABEL[kind]} />
              <Kpi big label="Lời" value={data.k.loi} delta={data.k.delta.loi} prev={PREV_LABEL[kind]} tone={data.k.loi < 0 ? "text-danger" : "text-success"} />
            </section>

            {kind !== "day" && (
              <Card title="Tiền mặt và chuyển khoản theo ngày" legend={[["Tiền mặt", C.cash], ["Chuyển khoản", C.transfer]]}>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={data.stack} margin={{ top: 4, right: 4, left: -8, bottom: 0 }} barCategoryGap={kind === "week" ? "25%" : "15%"}>
                    <CartesianGrid vertical={false} stroke={C.grid} />
                    <XAxis dataKey="day" tickFormatter={(d: string) => (kind === "week" ? dm(d) : String(Number(d.slice(8))))} tick={{ fontSize: 12, fill: C.muted }} tickLine={false} axisLine={false} interval={kind === "month" ? 4 : 0} />
                    <YAxis tickFormatter={shortMoney} tick={{ fontSize: 12, fill: C.muted }} tickLine={false} axisLine={false} width={52} />
                    <Tooltip formatter={(v) => formatMoney(Number(v))} labelFormatter={(d) => dm(String(d))} cursor={{ fill: "var(--color-primary-soft)" }} />
                    <Bar isAnimationActive={false} dataKey="cash" name="Tiền mặt" stackId="a" fill={C.cash} stroke="var(--color-card)" strokeWidth={1} />
                    <Bar isAnimationActive={false} dataKey="transfer" name="Chuyển khoản" stackId="a" fill={C.transfer} stroke="var(--color-card)" strokeWidth={1} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Card>
            )}

            {kind === "month" && (
              <Card title="Thu cộng dồn: tháng này so với tháng trước" legend={[["Tháng này", C.cash], ["Tháng trước", C.muted]]}>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={data.cum} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke={C.grid} />
                    <XAxis dataKey="dom" tick={{ fontSize: 12, fill: C.muted }} tickLine={false} axisLine={false} interval={4} />
                    <YAxis tickFormatter={shortMoney} tick={{ fontSize: 12, fill: C.muted }} tickLine={false} axisLine={false} width={52} />
                    <Tooltip formatter={(v) => formatMoney(Number(v))} labelFormatter={(d) => `Ngày ${d}`} />
                    <Line isAnimationActive={false} dataKey="lastMonth" name="Tháng trước" stroke={C.muted} strokeWidth={2} strokeDasharray="4 4" dot={false} connectNulls={false} />
                    <Line isAnimationActive={false} dataKey="thisMonth" name="Tháng này" stroke={C.cash} strokeWidth={2} dot={false} connectNulls={false} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </Card>
            )}

            {data.expenses.length > 0 && (
              <Card title="Chi vào đâu">
                <ul aria-label="Chi theo loại" className="flex flex-col gap-2">
                  {data.expenses.map((e) => (
                    <li key={e.type}>
                      <div className="flex justify-between text-caption">
                        <span>{e.type}</span>
                        <b className="tabular">{formatMoney(e.amount)}</b>
                      </div>
                      <div className="mt-1 h-2 rounded-full bg-border/60">
                        <div className="h-2 rounded-full bg-primary" style={{ width: `${Math.max(2, (e.amount / data.expenses[0]!.amount) * 100)}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </>
        )}

        {!days.loading && data.months.some((m) => m.thu || m.chi) && (
          <Card title="Thu, chi và lời 6 tháng" legend={[["Thu", C.cash], ["Chi", C.transfer], ["Lời", C.ink]]}>
            <ResponsiveContainer width="100%" height={210}>
              <ComposedChart data={data.months} margin={{ top: 4, right: 4, left: -8, bottom: 0 }} barGap={2}>
                <CartesianGrid vertical={false} stroke={C.grid} />
                <XAxis dataKey="month" tickFormatter={(m: string) => `T${Number(m.slice(5))}`} tick={{ fontSize: 12, fill: C.muted }} tickLine={false} axisLine={false} />
                <YAxis tickFormatter={shortMoney} tick={{ fontSize: 12, fill: C.muted }} tickLine={false} axisLine={false} width={52} />
                <Tooltip formatter={(v) => formatMoney(Number(v))} labelFormatter={(m) => `Tháng ${String(m).slice(5)}/${String(m).slice(0, 4)}`} cursor={{ fill: "var(--color-primary-soft)" }} />
                <Bar isAnimationActive={false} dataKey="thu" name="Thu" fill={C.cash} radius={[4, 4, 0, 0]} />
                <Bar isAnimationActive={false} dataKey="chi" name="Chi" fill={C.transfer} radius={[4, 4, 0, 0]} />
                <Line isAnimationActive={false} dataKey="loi" name="Lời" stroke={C.ink} strokeWidth={2} dot={{ r: 4, fill: C.ink, stroke: "var(--color-card)", strokeWidth: 2 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </Card>
        )}

        <Card title="Ước tính bán ra">
          {moves.loading || stock.loading ? (
            <Skeleton rows={1} />
          ) : !data.sold.hasData ? (
            <p className="text-muted-foreground">
              Cần ít nhất 2 lần đếm kho để ước tính số đã bán.{" "}
              <Link to="/kho/dem" className="font-semibold text-primary underline">Đếm kho</Link>
            </p>
          ) : (
            <>
              <ul aria-label="Đã bán ước tính" className="flex flex-col divide-y divide-border">
                {data.sold.perItem.slice(0, 6).map((p) => (
                  <li key={p.item.id} className="flex min-h-10 items-center justify-between">
                    <span className="truncate">{p.item.name}</span>
                    <span className="tabular">bán ~<b>{formatQty(p.sold)}</b> {p.item.unit}</span>
                  </li>
                ))}
              </ul>
              {data.sold.revenueEst > 0 && (
                <p className="mt-2 text-caption text-muted-foreground tabular">
                  Doanh thu ước tính {formatMoney(data.sold.revenueEst)} · thu thực tế {formatMoney(data.k.thu)}
                </p>
              )}
              {devOn && (
                <p role="note" className="mt-2 flex items-start gap-2 rounded-control bg-warning-soft p-2 text-caption text-warning">
                  <TriangleAlert size={18} className="shrink-0" aria-hidden />
                  Lệch {formatQty(Math.abs(data.dev!))}% so với tiền thu ({data.dev! > 0 ? "ước tính cao hơn" : "ước tính thấp hơn"}). Kiểm tra lại số đếm hoặc tiền đã ghi.
                </p>
              )}
            </>
          )}
        </Card>

        <Link to="/kho" aria-label="Sắp hết hàng, xem kho" className="block rounded-card bg-card p-4 shadow-card active:bg-primary-soft">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-section font-semibold">Sắp hết hàng</h2>
            <span className="flex items-center text-caption font-semibold text-primary">Xem kho <ChevronRight size={16} aria-hidden /></span>
          </div>
          {stock.loading ? (
            <Skeleton rows={1} />
          ) : low.length === 0 ? (
            <p className="flex items-center gap-2 text-muted-foreground"><ClipboardList size={18} aria-hidden /> Không có món nào sắp hết.</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {low.map((r) => (
                <li key={r.item.id} className="flex min-h-10 items-center justify-between gap-2">
                  <span className="min-w-0 truncate">{r.item.name} <span className="text-caption text-muted-foreground tabular">· còn {formatQty(r.item.stock)} {r.item.unit}</span></span>
                  <StatusChip status={r.status} />
                </li>
              ))}
            </ul>
          )}
        </Link>
      </div>
    </>
  );
}

function Kpi({ label, value, delta, prev, tone = "", big = false }: { label: string; value: number; delta: number | null; prev: string; tone?: string; big?: boolean }) {
  const up = (delta ?? 0) >= 0;
  return (
    <div data-kpi={label} className={`min-w-0 rounded-card bg-card p-3 shadow-card ${big ? "col-span-2" : ""}`}>
      <p className="text-caption text-muted-foreground">{label}</p>
      <p className={`font-bold tabular ${big ? "text-big" : "text-section"} ${tone}`}>{formatMoney(value)}</p>
      <p className="mt-0.5 text-caption text-muted-foreground tabular">
        {delta === null ? (
          "chưa có kỳ trước"
        ) : (
          <>
            {up ? <ArrowUpRight size={14} className="inline align-[-2px]" aria-hidden /> : <ArrowDownRight size={14} className="inline align-[-2px]" aria-hidden />}{" "}
            {Math.abs(delta) > 999 ? (up ? "tăng >999" : "giảm >999") : `${up ? "+" : "−"}${formatQty(Math.abs(delta))}`}% so với {prev}
          </>
        )}
      </p>
    </div>
  );
}

function Card({ title, legend, children }: { title: string; legend?: [string, string][]; children: ReactNode }) {
  return (
    <section aria-label={title} className="rounded-card bg-card p-4 shadow-card">
      <h2 className="text-section font-semibold">{title}</h2>
      {legend && (
        <ul className="mt-1 mb-2 flex flex-wrap gap-x-4 gap-y-1 text-caption text-muted-foreground">
          {legend.map(([name, color]) => (
            <li key={name} className="flex items-center gap-1.5">
              <span className="inline-block size-3 rounded-[3px]" style={{ background: color }} aria-hidden />
              {name}
            </li>
          ))}
        </ul>
      )}
      <div className={legend ? "" : "mt-2"}>{children}</div>
    </section>
  );
}
