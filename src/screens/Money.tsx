import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { ChevronLeft, ChevronRight, Plus, Receipt, Trash2, Check, CloudOff, Loader2 } from "lucide-react";
import { addDays, dayKey, periodRange } from "../lib/dates";
import { formatMoney } from "../lib/money";
import { dayTotals } from "../lib/stock";
import { PURCHASE_EXPENSE, type Day, type Expense } from "../lib/types";
import { saveDay, useDay, useDays, useSettings, type DayPatch } from "../data/repo";
import { TopBar } from "../ui/TopBar";
import { MoneyInput } from "../ui/MoneyInput";
import { Sheet } from "../ui/Sheet";
import { ErrorBox, Skeleton, btnPrimary, btnSecondary } from "../ui/States";

const WEEKDAYS = ["Chủ nhật", "Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];

export function dayLabel(day: string, today: string): string {
  const [y, m, d] = day.split("-").map(Number) as [number, number, number];
  const dm = `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}`;
  if (day === today) return `Hôm nay, ${dm}`;
  if (day === addDays(today, -1)) return `Hôm qua, ${dm}`;
  return `${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${dm}`;
}

export default function Money() {
  const today = dayKey();
  const [day, setDay] = useState(today);
  return (
    <>
      <TopBar title="Tiền" />
      <div className="flex items-center justify-between px-2">
        <button type="button" aria-label="Ngày trước" onClick={() => setDay(addDays(day, -1))} className="grid size-12 place-items-center rounded-control active:bg-primary-soft">
          <ChevronLeft size={26} aria-hidden />
        </button>
        <p className="text-section font-semibold" aria-live="polite">{dayLabel(day, today)}</p>
        <button
          type="button"
          aria-label="Ngày sau"
          disabled={day >= today}
          onClick={() => setDay(addDays(day, 1))}
          className="grid size-12 place-items-center rounded-control active:bg-primary-soft disabled:opacity-30"
        >
          <ChevronRight size={26} aria-hidden />
        </button>
      </div>
      <DayEditor key={day} day={day} />
      <MonthBook day={day} today={today} onPick={setDay} />
    </>
  );
}

type SaveState = "idle" | "saving" | "saved" | "error";

/** One day's money. Keyed by day, so switching days resets local edits (after flushing them). */
export function DayEditor({ day, embedded = false }: { day: string; /** Inside the Tiền sheet on the 3D cart (spec 8.9). */ embedded?: boolean }) {
  const server = useDay(day);
  const settings = useSettings();
  const [edits, setEdits] = useState<DayPatch>({});
  const [save, setSave] = useState<SaveState>("idle");
  const [sheet, setSheet] = useState<Expense | "new" | null>(null);
  const pending = useRef<DayPatch>({});
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    const patch = pending.current;
    if (!Object.keys(patch).length) return;
    pending.current = {};
    setSave("saving");
    try {
      await saveDay(day, patch);
      setSave("saved");
    } catch {
      pending.current = { ...patch, ...pending.current };
      setSave("error");
    }
  }, [day]);

  // Save whatever is still pending when leaving this day or the tab.
  useEffect(() => () => void flush(), [flush]);

  const change = (patch: DayPatch, delay = 600) => {
    setEdits((e) => ({ ...e, ...patch }));
    pending.current = { ...pending.current, ...patch };
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), delay);
  };

  const d: Day = { ...server.data, ...(edits as Partial<Day>) };
  const totals = dayTotals(d);

  if (server.error) return <div className={embedded ? "" : "px-4"}><ErrorBox message="Không tải được sổ tiền. Kiểm tra mạng." onRetry={() => location.reload()} /></div>;
  if (server.loading) return <div className={embedded ? "" : "px-4"}><Skeleton rows={3} /></div>;

  const saveExpense = (e: Expense) => {
    const list = d.expenses.some((x) => x.id === e.id) ? d.expenses.map((x) => (x.id === e.id ? e : x)) : [...d.expenses, e];
    change({ expenses: list }, 0);
    setSheet(null);
  };
  const removeExpense = (id: string) => {
    change({ expenses: d.expenses.filter((x) => x.id !== id) }, 0);
    setSheet(null);
  };

  return (
    <div className={`flex flex-col gap-4 ${embedded ? "" : "px-4 pb-4"}`}>
      <section aria-label="Tóm tắt ngày" className={`sticky z-[5] ${embedded ? "-top-3 border border-border" : "top-14"} grid grid-cols-3 gap-2 rounded-card bg-card p-3 shadow-card`}>
        <Total label="Thu" value={totals.thu} />
        <Total label="Chi" value={totals.chi} />
        <Total label="Lời" value={totals.loi} tone={totals.loi < 0 ? "text-danger" : "text-foreground"} />
        {(d.creditSold || d.creditPaid) ? (
          <p data-testid="credit-line" className="col-span-3 text-center text-caption text-muted-foreground tabular">
            Thu gồm{d.creditSold ? ` bán thiếu +${formatMoney(d.creditSold)}` : ""}
            {d.creditSold && d.creditPaid ? " ·" : ""}
            {d.creditPaid ? ` trừ trả nợ −${formatMoney(d.creditPaid)}` : ""}
          </p>
        ) : null}
        <p className="col-span-3 flex items-center justify-end gap-1 text-caption text-muted-foreground" aria-live="polite">
          <SaveBadge state={save} onRetry={() => void flush()} />
        </p>
      </section>

      <section className="flex flex-col gap-3 rounded-card bg-card p-4 shadow-card">
        <MoneyInput big label="Tiền mặt" value={d.cash} onChange={(cash) => change({ cash })} />
        <MoneyInput big label="Chuyển khoản" value={d.transfer} onChange={(transfer) => change({ transfer })} />
      </section>

      <section className="rounded-card bg-card p-4 shadow-card">
        <h2 className="mb-2 text-section font-semibold">Khoản chi</h2>
        {d.expenses.length === 0 ? (
          <p className="py-2 text-muted-foreground">Chưa có khoản chi nào.</p>
        ) : (
          <ul aria-label="Khoản chi" className="flex flex-col divide-y divide-border">
            {d.expenses.map((e) => (
              <li key={e.id}>
                {e.purchaseId ? (
                  <Link to="/nhap" className="flex min-h-14 items-center gap-3 py-2">
                    <Receipt size={20} className="shrink-0 text-muted-foreground" aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{e.type}</span>
                      <span className="block text-caption text-muted-foreground">từ hoá đơn · xem lần nhập</span>
                    </span>
                    <b className="tabular">{formatMoney(e.amount)}</b>
                  </Link>
                ) : (
                  <button type="button" onClick={() => setSheet(e)} className="flex min-h-14 w-full items-center gap-3 py-2 text-left">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{e.note || e.type}</span>
                      {e.note && <span className="block text-caption text-muted-foreground">{e.type}</span>}
                    </span>
                    <b className="tabular">{formatMoney(e.amount)}</b>
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        <button type="button" className={`${btnSecondary} mt-2 w-full`} onClick={() => setSheet("new")}>
          <Plus size={20} aria-hidden /> Thêm khoản chi
        </button>
      </section>

      <section className="rounded-card bg-card p-4 shadow-card">
        <label htmlFor="day-note" className="mb-1 block text-caption font-medium text-muted-foreground">Ghi chú</label>
        <input
          id="day-note"
          maxLength={200}
          value={d.note ?? ""}
          onChange={(e) => change({ note: e.target.value })}
          placeholder="Ví dụ: mưa, vắng khách"
          className="h-12 w-full rounded-control border border-border bg-card px-3"
        />
      </section>

      {sheet && (
        <ExpenseSheet
          expense={sheet === "new" ? undefined : sheet}
          types={settings.data.expenseTypes.filter((t) => t !== PURCHASE_EXPENSE)}
          onSave={saveExpense}
          onDelete={removeExpense}
          onClose={() => setSheet(null)}
        />
      )}
    </div>
  );
}

function Total({ label, value, tone = "" }: { label: string; value: number; tone?: string }) {
  return (
    <div className="min-w-0 text-center">
      <p className="text-caption text-muted-foreground">{label}</p>
      <p data-total={label} className={`truncate text-body font-bold tabular ${tone}`}>{formatMoney(value)}</p>
    </div>
  );
}

function SaveBadge({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  if (state === "saving") return <><Loader2 size={14} className="animate-spin" aria-hidden /> Đang lưu…</>;
  if (state === "saved") return <><Check size={14} className="text-success" aria-hidden /> Đã lưu</>;
  if (state === "error")
    return (
      <button type="button" onClick={onRetry} className="flex min-h-11 items-center gap-1 text-danger">
        <CloudOff size={14} aria-hidden /> Chưa lưu được · Thử lại
      </button>
    );
  return <>Tự lưu khi nhập</>;
}

function ExpenseSheet({
  expense,
  types,
  onSave,
  onDelete,
  onClose,
}: {
  expense?: Expense;
  types: string[];
  onSave: (e: Expense) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState(expense?.amount ?? 0);
  const [type, setType] = useState(expense?.type ?? types[0] ?? "Khác");
  const [note, setNote] = useState(expense?.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const submit = () => {
    if (!(amount > 0)) return setError("Nhập số tiền");
    onSave({ id: expense?.id ?? crypto.randomUUID(), amount, type, ...(note.trim() ? { note: note.trim() } : {}) });
  };
  return (
    <Sheet
      title={expense ? "Sửa khoản chi" : "Thêm khoản chi"}
      onClose={onClose}
      footer={
        <div className="flex gap-2">
          {expense && (
            <button type="button" className={btnSecondary} onClick={() => onDelete(expense.id)}>
              <Trash2 size={20} aria-hidden /> Xoá
            </button>
          )}
          <button type="button" className={`${btnPrimary} flex-1`} onClick={submit}>Lưu</button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {error && <ErrorBox message={error} />}
        <MoneyInput label="Số tiền" value={amount} onChange={setAmount} autoFocus />
        <div>
          <label htmlFor="ex-type" className="mb-1 block text-caption font-medium text-muted-foreground">Loại chi</label>
          <select id="ex-type" value={type} onChange={(e) => setType(e.target.value)} className="h-12 w-full rounded-control border border-border bg-card px-3">
            {[...new Set([...types, type])].map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="ex-note" className="mb-1 block text-caption font-medium text-muted-foreground">Ghi chú (tuỳ chọn)</label>
          <input id="ex-note" maxLength={100} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Đá viên" className="h-12 w-full rounded-control border border-border bg-card px-3" />
        </div>
      </div>
    </Sheet>
  );
}

/** "Sổ theo ngày" for the month being viewed. */
function MonthBook({ day, today, onPick }: { day: string; today: string; onPick: (d: string) => void }) {
  const { from, to } = periodRange("month", day);
  const days = useDays(from, to);
  const rows = useMemo(
    () => days.data.map((d) => ({ day: d.day, ...dayTotals(d) })).filter((r) => r.thu || r.chi).sort((a, b) => b.day.localeCompare(a.day)),
    [days.data],
  );
  const sum = rows.reduce((s, r) => ({ thu: s.thu + r.thu, chi: s.chi + r.chi, loi: s.loi + r.loi }), { thu: 0, chi: 0, loi: 0 });
  const m = from.slice(5, 7);
  const y = from.slice(0, 4);
  return (
    <section className="mx-4 mb-4 rounded-card bg-card p-4 shadow-card">
      <h2 className="mb-2 text-section font-semibold">Sổ theo ngày · tháng {m}/{y}</h2>
      {days.loading ? (
        <Skeleton rows={2} />
      ) : rows.length === 0 ? (
        <p className="text-muted-foreground">Tháng này chưa ghi ngày nào.</p>
      ) : (
        <table className="w-full text-caption tabular">
          <thead className="text-muted-foreground">
            <tr>
              <th className="py-1 text-left font-medium">Ngày</th>
              <th className="text-right font-medium">Thu</th>
              <th className="text-right font-medium">Chi</th>
              <th className="text-right font-medium">Lời</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.day} className={`border-t border-border ${r.day === day ? "bg-primary-soft" : ""}`}>
                <td className="py-0">
                  <button type="button" className="min-h-11 w-full text-left font-medium" onClick={() => onPick(r.day)}>
                    {r.day === today ? "Hôm nay" : `${r.day.slice(8)}/${r.day.slice(5, 7)}`}
                  </button>
                </td>
                <td className="text-right">{formatMoney(r.thu).replace(" đ", "")}</td>
                <td className="text-right">{formatMoney(r.chi).replace(" đ", "")}</td>
                <td className={`text-right font-semibold ${r.loi < 0 ? "text-danger" : ""}`}>{formatMoney(r.loi).replace(" đ", "")}</td>
              </tr>
            ))}
            <tr className="border-t-2 border-border font-bold">
              <td className="py-2">Cả tháng</td>
              <td className="text-right">{formatMoney(sum.thu).replace(" đ", "")}</td>
              <td className="text-right">{formatMoney(sum.chi).replace(" đ", "")}</td>
              <td className="text-right">{formatMoney(sum.loi).replace(" đ", "")}</td>
            </tr>
          </tbody>
        </table>
      )}
    </section>
  );
}
