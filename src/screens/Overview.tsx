import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { ArrowDownRight, ArrowUpRight, BarChart3, ChevronLeft, ChevronRight, PencilLine, TriangleAlert } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ComposedChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { addDays, dayKey, periodRange, shiftPeriod, type PeriodKind } from "../lib/dates";
import { formatMoney } from "../lib/money";
import { byExpenseType, cumulative, dailyStack, dailyTotals, deviationPct, fetchFrom, hasMoney, inRange, kpis, monthly, previousRange, soldEstimate } from "../lib/dashboard";
import { useDays, useMoves } from "../data/repo";
import { useStockRows } from "../data/stockRows";
import { TopBar } from "../ui/TopBar";
import { EmptyState, ErrorBox, Skeleton, btnPrimary } from "../ui/States";
import { formatQty } from "../ui/format";

// v1.9 (spec 8.10): a charts screen, by week or by month. Today's numbers live on the cart.
const KINDS: [PeriodKind, string][] = [
  ["week", "Tuần"],
  ["month", "Tháng"],
];
const PREV_LABEL: Record<PeriodKind, string> = { day: "hôm trước", week: "tuần trước", month: "tháng trước" };
// v1.10: chart palette in the logo colours — gold, black, and ash grey for the second series.
const C = { cash: "var(--color-coal)", transfer: "var(--color-gold)", ink: "var(--color-foreground)", muted: "var(--color-muted-foreground)", grid: "var(--color-border)", thu: "var(--color-gold)", chi: "var(--color-ash)" };
/** Opens the Tiền sheet on the cart (spec 8.9), where today's money is entered. */
const TO_MONEY = { pathname: "/", state: { zone: "tien" } } as const;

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

/** Tổng quan (spec §9, v1.9 §8.10): a stand-alone charts screen opened from the cart. */
export default function Overview() {
  const today = dayKey();
  const [kind, setKind] = useState<PeriodKind>("week");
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
      // The Lời line skips days with nothing entered (and days still to come) instead of dropping to 0.
      daily: dailyTotals(cur, range.days).map((r) => ({ ...r, loiLine: r.thu || r.chi ? r.loi : null })),
      cum: cumulative(days.data, anchor, today),
      months: monthly(days.data, anchor, 6),
      expenses: byExpenseType(cur),
      sold,
      dev: deviationPct(sold.revenueEst, k.thu),
    };
  }, [days.data, moves.data, stock.items, range.from, range.to, range.days, prev.from, prev.to, anchor, today]);

  const todayEntered = days.data.some((d) => d.day === today && hasMoney(d));
  const devOn = stock.settings.deviationOn && data.dev !== null && Math.abs(data.dev) > stock.settings.deviationPct;
  const atLatest = shiftPeriod(kind, anchor, 1) > today;

  return (
    <>
      <TopBar title="Tổng quan" />
      <div className="flex flex-col gap-3 px-4 pt-1 pb-4">
        <div role="tablist" aria-label="Khoảng thời gian" className="grid grid-cols-2 gap-1 rounded-control bg-border/60 p-1">
          {KINDS.map(([k, label]) => (
            <button
              key={k}
              role="tab"
              aria-selected={kind === k}
              onClick={() => {
                setKind(k);
                setAnchor(today);
              }}
              className="h-11 rounded-[10px] text-body font-semibold text-muted-foreground aria-selected:bg-coal aria-selected:text-gold-soft aria-selected:shadow-card"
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
          <Link to={TO_MONEY.pathname} state={TO_MONEY.state} className="flex items-center gap-3 rounded-card bg-primary-soft p-4 text-primary">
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
          <EmptyState icon={BarChart3} text="Kỳ này chưa có số liệu. Ghi tiền ở hũ tiền trên xe để xem biểu đồ." action={<Link to={TO_MONEY.pathname} state={TO_MONEY.state} className={btnPrimary}>Ghi tiền trên xe</Link>} />
        ) : (
          <>
            <section aria-label="Thu chi lời" className="grid grid-cols-2 gap-2">
              <Kpi label="Thu" value={data.k.thu} delta={data.k.delta.thu} prev={PREV_LABEL[kind]} />
              <Kpi label="Chi" value={data.k.chi} delta={data.k.delta.chi} prev={PREV_LABEL[kind]} />
              <Kpi big label="Lời" value={data.k.loi} delta={data.k.delta.loi} prev={PREV_LABEL[kind]} tone={data.k.loi < 0 ? "text-danger" : "text-foreground"} />
            </section>

            <Card title="Thu, chi và lời theo ngày" legend={[["Thu", C.thu], ["Chi", C.chi], ["Lời", C.ink]]}>
              <ResponsiveContainer width="100%" height={220}>
                <ComposedChart data={data.daily} margin={{ top: 4, right: 4, left: -8, bottom: 0 }} barGap={1} barCategoryGap={kind === "week" ? "22%" : "12%"}>
                  <CartesianGrid vertical={false} stroke={C.grid} />
                  <XAxis dataKey="day" tickFormatter={(d: string) => (kind === "week" ? dm(d) : String(Number(d.slice(8))))} tick={{ fontSize: 12, fill: C.muted }} tickLine={false} axisLine={false} interval={kind === "month" ? 4 : 0} />
                  <YAxis tickFormatter={shortMoney} tick={{ fontSize: 12, fill: C.muted }} tickLine={false} axisLine={false} width={52} />
                  <Tooltip formatter={(v) => formatMoney(Number(v))} labelFormatter={(d) => dm(String(d))} cursor={{ fill: "var(--color-primary-soft)" }} />
                  <Bar isAnimationActive={false} dataKey="thu" name="Thu" fill={C.thu} radius={[3, 3, 0, 0]} />
                  <Bar isAnimationActive={false} dataKey="chi" name="Chi" fill={C.chi} radius={[3, 3, 0, 0]} />
                  <Line isAnimationActive={false} dataKey="loiLine" name="Lời" stroke={C.ink} strokeWidth={2} connectNulls={false} dot={{ r: kind === "week" ? 3 : 2, fill: C.ink, stroke: "var(--color-card)", strokeWidth: 1 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </Card>

            {(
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
              <Card title="Thu cộng dồn: tháng này so với tháng trước" legend={[["Tháng này", C.thu], ["Tháng trước", C.muted]]}>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={data.cum} margin={{ top: 4, right: 8, left: -8, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke={C.grid} />
                    <XAxis dataKey="dom" tick={{ fontSize: 12, fill: C.muted }} tickLine={false} axisLine={false} interval={4} />
                    <YAxis tickFormatter={shortMoney} tick={{ fontSize: 12, fill: C.muted }} tickLine={false} axisLine={false} width={52} />
                    <Tooltip formatter={(v) => formatMoney(Number(v))} labelFormatter={(d) => `Ngày ${d}`} />
                    <Line isAnimationActive={false} dataKey="lastMonth" name="Tháng trước" stroke={C.muted} strokeWidth={2} strokeDasharray="4 4" dot={false} connectNulls={false} />
                    <Line isAnimationActive={false} dataKey="thisMonth" name="Tháng này" stroke={C.thu} strokeWidth={3} dot={false} connectNulls={false} activeDot={{ r: 5 }} />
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
                        <div className="h-2 rounded-full bg-gold" style={{ width: `${Math.max(2, (e.amount / data.expenses[0]!.amount) * 100)}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </>
        )}

        {!days.loading && data.months.some((m) => m.thu || m.chi) && (
          <Card title="Thu, chi và lời 6 tháng" legend={[["Thu", C.thu], ["Chi", C.chi], ["Lời", C.ink]]}>
            <ResponsiveContainer width="100%" height={210}>
              <ComposedChart data={data.months} margin={{ top: 4, right: 4, left: -8, bottom: 0 }} barGap={2}>
                <CartesianGrid vertical={false} stroke={C.grid} />
                <XAxis dataKey="month" tickFormatter={(m: string) => `T${Number(m.slice(5))}`} tick={{ fontSize: 12, fill: C.muted }} tickLine={false} axisLine={false} />
                <YAxis tickFormatter={shortMoney} tick={{ fontSize: 12, fill: C.muted }} tickLine={false} axisLine={false} width={52} />
                <Tooltip formatter={(v) => formatMoney(Number(v))} labelFormatter={(m) => `Tháng ${String(m).slice(5)}/${String(m).slice(0, 4)}`} cursor={{ fill: "var(--color-primary-soft)" }} />
                <Bar isAnimationActive={false} dataKey="thu" name="Thu" fill={C.thu} radius={[4, 4, 0, 0]} />
                <Bar isAnimationActive={false} dataKey="chi" name="Chi" fill={C.chi} radius={[4, 4, 0, 0]} />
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
              <ul aria-label="Đã bán ước tính" className="flex flex-col gap-2">
                {data.sold.perItem.slice(0, 6).map((p) => (
                  <li key={p.item.id}>
                    <div className="flex justify-between gap-2 text-caption">
                      <span className="truncate">{p.item.name}</span>
                      <span className="shrink-0 tabular">bán ~<b>{formatQty(p.sold)}</b> {p.item.unit}</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-border/60">
                      <div className="h-2 rounded-full bg-coal" style={{ width: `${Math.max(2, (p.sold / Math.max(1, data.sold.perItem[0]!.sold)) * 100)}%` }} />
                    </div>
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

      </div>
    </>
  );
}

function Kpi({ label, value, delta, prev, tone = "", big = false }: { label: string; value: number; delta: number | null; prev: string; tone?: string; big?: boolean }) {
  const up = (delta ?? 0) >= 0;
  return (
    // The headline figure (Lời) is a black card with a gold number, like the logo (v1.10).
    <div data-kpi={label} className={`min-w-0 rounded-card p-3 shadow-card ${big ? "col-span-2 bg-coal" : "bg-card"}`}>
      <p className={`text-caption ${big ? "text-white/70" : "text-muted-foreground"}`}>{label}</p>
      <p className={`font-bold tabular ${big ? `text-big ${value < 0 ? "text-[#ff8a80]" : "text-gold-soft"}` : `text-section ${tone}`}`}>{formatMoney(value)}</p>
      <p className={`mt-0.5 text-caption tabular ${big ? "text-white/70" : "text-muted-foreground"}`}>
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
