import { Link } from "react-router";
import { ChevronRight, HandCoins, Loader2, Mic, Package, Square } from "lucide-react";
import { dayKey } from "../lib/dates";
import { formatMoney } from "../lib/money";
import { dayTotals } from "../lib/stock";
import { useDay, useDebtors } from "../data/repo";
import { useStockRows } from "../data/stockRows";
import { useVoiceCapture } from "../ui/useVoiceCapture";
import { dayLabel } from "./Money";

const EXAMPLES = [
  "Tiền mặt một triệu sáu, chuyển khoản tám trăm",
  "Mua đá ba chục nghìn",
  "Nhập 5 bịch bánh bao trứng muối, hết 180 nghìn",
  "Còn 3 bánh bao, 10 trái cam",
  "Chú Ba nợ 25 nghìn, 2 cà phê",
];

/** Màn "Nói để ghi" (spec 8.7), ở `/noi` từ v1.7: một nút micro lớn, số hôm nay, Quản lý ở dưới cùng. */
export default function Home() {
  const today = dayKey();
  const day = useDay(today);
  const stock = useStockRows();
  const debtors = useDebtors();
  const v = useVoiceCapture();

  const t = dayTotals(day.data);
  const owed = debtors.data.filter((d) => !d.hidden && d.balance > 0).reduce((s, d) => s + d.balance, 0);
  const low = stock.rows.filter((r) => r.status !== "ok").length;

  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-4 pt-[calc(env(safe-area-inset-top)+12px)] pb-[calc(env(safe-area-inset-bottom)+12px)]">
      <header className="flex items-baseline justify-between">
        <h1 className="text-title font-bold">Sổ Quán 007</h1>
        <p className="text-body text-muted-foreground">{dayLabel(today, today)}</p>
      </header>

      <section aria-label="Hôm nay" className="mt-3 grid grid-cols-3 gap-2 rounded-card bg-card p-3 shadow-card">
        <Num label="Thu" value={formatMoney(t.thu)} />
        <Num label="Chi" value={formatMoney(t.chi)} />
        <Num label="Lời" value={formatMoney(t.loi)} tone={t.loi < 0 ? "text-danger" : "text-foreground"} />
      </section>
      <div className="mt-2 grid grid-cols-2 gap-2 text-caption">
        <Link to="/no" className="flex min-h-11 items-center gap-2 rounded-control bg-card px-3 shadow-card">
          <HandCoins size={18} className="text-primary" aria-hidden /> Khách nợ <b className="ml-auto tabular">{formatMoney(owed)}</b>
        </Link>
        <Link to="/kho" className="flex min-h-11 items-center gap-2 rounded-control bg-card px-3 shadow-card">
          <Package size={18} className="text-primary" aria-hidden /> Sắp hết <b className={`ml-auto tabular ${low ? "text-danger" : ""}`}>{low} món</b>
        </Link>
      </div>

      <section className="flex flex-1 flex-col items-center justify-center gap-4 py-6">
        <button
          type="button"
          aria-label={v.recording ? "Bấm để dừng" : "Bấm để nói"}
          disabled={v.disabled}
          onClick={v.toggle}
          className={`relative grid size-44 place-items-center rounded-full shadow-lg transition-colors disabled:opacity-50 ${v.recording ? "bg-danger text-on-primary" : "bg-coal text-gold-soft ring-4 ring-gold"}`}
        >
          {v.recording && <span className="absolute inset-0 animate-ping rounded-full bg-danger/40" aria-hidden />}
          {v.busy ? <Loader2 size={64} className="animate-spin" aria-hidden /> : v.recording ? <Square size={56} fill="currentColor" aria-hidden /> : <Mic size={72} aria-hidden />}
        </button>
        <p role="status" className="min-h-14 text-center text-section font-semibold">
          {v.status}
        </p>

        {v.alerts}

        {v.phase.kind === "idle" && !v.recording && (
          <div className="w-full">
            <p className="mb-1 text-caption text-muted-foreground">Mẹ có thể nói như:</p>
            <ul className="flex flex-col gap-1 text-body text-muted-foreground">
              {EXAMPLES.map((e) => (
                <li key={e}>“{e}”</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <Link to="/tong-quan" className="mx-auto flex min-h-11 items-center gap-1 text-caption font-medium text-muted-foreground">
        Quản lý <ChevronRight size={16} aria-hidden />
      </Link>

      {v.overlay}
    </div>
  );
}

function Num({ label, value, tone = "" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="min-w-0 text-center">
      <p className="text-caption text-muted-foreground">{label}</p>
      <p data-today={label} className={`truncate text-body font-bold tabular ${tone}`}>{value}</p>
    </div>
  );
}
