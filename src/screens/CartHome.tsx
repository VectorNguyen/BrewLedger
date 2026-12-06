import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { Camera, ChartColumn, ChevronRight, Hand, HandCoins, LayoutGrid, Loader2, Mic, Plus, Settings, Square, Wallet } from "lucide-react";
import { fruitLevels } from "../lib/cart";
import { dayKey } from "../lib/dates";
import { formatMoney } from "../lib/money";
import type { ReceiptDraft } from "../lib/receipt";
import type { Debtor } from "../lib/types";
import { dayTotals } from "../lib/stock";
import { useDay, useDebtors } from "../data/repo";
import { useStockRows } from "../data/stockRows";
import { formatQty } from "../ui/format";
import { Sheet } from "../ui/Sheet";
import { StatusChip } from "../ui/StatusChip";
import { Skeleton, btnPrimary, btnSecondary } from "../ui/States";
import { Toast } from "../ui/Toast";
import { useReceiptCapture } from "../ui/useReceiptCapture";
import { useVoiceCapture } from "../ui/useVoiceCapture";
import type { CartScene, Zone } from "./cart/CartScene";
import { DayEditor, dayLabel } from "./Money";
import { DebtSheet } from "./DebtSheet";
import { ManualPurchaseForm } from "./ManualPurchase";
import { ReceiptReviewForm } from "./ReceiptReview";

const ZONES: { zone: Zone; label: string; hint: string }[] = [
  { zone: "tongquan", label: "Tổng quan", hint: "chiếc xe" },
  { zone: "kho", label: "Kho", hint: "thùng trái cây" },
  { zone: "tien", label: "Tiền & Sổ nợ", hint: "hũ tiền" },
];

function canWebGL(): boolean {
  if (typeof window === "undefined" || typeof WebGLRenderingContext === "undefined") return false;
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Màn hình chính v1.7 (spec 8.8): chiếc xe cà phê 3D, chạm đồ vật để mở bảng. */
export default function CartHome() {
  // "Ghi tiền trên xe" from Tổng quan opens the Tiền sheet straight away (spec 8.10).
  const asked = (useLocation().state as { zone?: Zone } | null)?.zone ?? null;
  const [zone, setZone] = useState<Zone | null>(asked);
  const [mode, setMode] = useState<"loading" | "3d" | "flat">(() => (canWebGL() ? "loading" : "flat"));
  const [touched, setTouched] = useState(asked !== null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<CartScene | null>(null);
  const tags = useRef<Partial<Record<Zone, HTMLElement | null>>>({});
  const stock = useStockRows();

  const pick = (z: Zone | null) => {
    setZone(z);
    if (z) setTouched(true);
  };
  const pickRef = useRef(pick);
  useEffect(() => {
    pickRef.current = pick;
  });

  useEffect(() => {
    if (mode === "flat" || !canvas.current) return;
    let alive = true;
    const el = canvas.current;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    import("./cart/CartScene")
      .then(({ mountCartScene }) => {
        if (!alive) return;
        scene.current = mountCartScene(el, {
          onPick: (z) => pickRef.current(z),
          tags: () => tags.current,
          sheetOffset: () => document.querySelector<HTMLElement>('[role="dialog"][aria-modal="false"]')?.offsetHeight ?? 0,
          reducedMotion,
        });
        setMode("3d");
      })
      .catch(() => alive && setMode("flat"));
    return () => {
      alive = false;
      scene.current?.dispose();
      scene.current = null;
    };
    // Mount once; the flat fallback never comes back to 3D.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => scene.current?.setZone(zone), [zone, mode]);
  useEffect(() => {
    if (mode === "3d") scene.current?.setFruit(fruitLevels(stock.items));
  }, [stock.items, mode]);

  return (
    <div className="fixed inset-0 overflow-hidden bg-[radial-gradient(110%_65%_at_50%_40%,#33261a_0%,#15110d_55%,#0b0907_100%)]">
      {mode !== "flat" && (
        <canvas
          ref={canvas}
          aria-label="Xe cà phê 3D. Chạm vào xe để xem tổng quan, thùng trái cây để vào kho, hũ tiền để ghi tiền và sổ nợ."
          className="absolute inset-0 size-full touch-none"
        />
      )}

      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between bg-gradient-to-b from-black/80 to-transparent px-4 pt-[calc(env(safe-area-inset-top)+12px)] pb-6">
        <div>
          <h1 className="text-title font-bold text-gold-soft">Sổ Quán 007</h1>
          <p className="text-body text-[#CDB98F]">{mode === "flat" ? "Chọn việc cần làm" : "Chạm vào xe để bắt đầu"}</p>
        </div>
        <Link to="/cai-dat" aria-label="Cài đặt" className="pointer-events-auto grid size-11 place-items-center rounded-full bg-black/60 text-gold-soft ring-1 ring-gold/60">
          <Settings size={20} aria-hidden />
        </Link>
      </header>

      {mode === "flat" ? (
        <nav aria-label="Việc cần làm" className="absolute inset-x-0 top-1/2 mx-auto flex max-w-[480px] -translate-y-1/2 flex-col gap-3 px-4">
          {ZONES.map(({ zone: z, label }) => (
            <button key={z} type="button" onClick={() => pick(z)} className="flex h-16 w-full items-center justify-center rounded-control bg-coal text-section font-semibold text-gold-soft ring-2 ring-gold">
              {label}
            </button>
          ))}
        </nav>
      ) : (
        ZONES.map(({ zone: z, label }) => (
          <button
            key={z}
            ref={(el) => {
              tags.current[z] = el;
            }}
            type="button"
            aria-label={label}
            onClick={() => pick(z)}
            className={`absolute top-0 left-0 z-[5] flex min-h-11 items-center gap-2 rounded-full transition-opacity duration-300 ${mode === "loading" || zone ? "pointer-events-none opacity-0" : ""} ${touched ? "min-w-11 justify-center" : "bg-black/75 py-1.5 pr-3.5 pl-2.5 text-body font-semibold text-[#F1D58A] ring-1 ring-gold/60 shadow-[0_2px_12px_rgb(0_0_0/0.4)]"}`}
            style={{ transform: "translate(-200px,-200px)" }}
          >
            <span className="size-3 animate-pulse rounded-full bg-[#E8C468] ring-4 ring-gold/30" aria-hidden />
            {!touched && <span aria-hidden>{label}</span>}
          </button>
        ))
      )}

      {mode === "loading" && (
        <p role="status" className="absolute inset-0 grid place-items-center text-section font-medium text-[#CDB98F]">
          Đang dựng xe cà phê…
        </p>
      )}
      {mode === "3d" && !touched && (
        <p className="pointer-events-none absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+20px)] px-6 text-center text-body font-medium text-[#CDB98F]">
          Chạm vào chiếc xe, thùng trái cây hoặc hũ tiền
        </p>
      )}

      {zone === "tongquan" && <OverviewSheet onClose={() => pick(null)} />}
      {zone === "kho" && <StockSheet onClose={() => pick(null)} />}
      {zone === "tien" && <MoneySheet onClose={() => pick(null)} />}
    </div>
  );
}

function Big({ label, value, tone = "", data }: { label: string; value: string; tone?: string; data: string }) {
  return (
    <div className="min-w-0 rounded-card border border-border bg-background p-2.5">
      <p className="text-caption text-muted-foreground">{label}</p>
      <p data-sum={data} className={`truncate text-body font-bold tabular ${tone}`}>
        {value}
      </p>
    </div>
  );
}

function OverviewSheet({ onClose }: { onClose: () => void }) {
  const today = dayKey();
  const day = useDay(today);
  const debtors = useDebtors();
  const stock = useStockRows();
  const t = dayTotals(day.data);
  const owed = debtors.data.filter((d) => !d.hidden && d.balance > 0).reduce((s, d) => s + d.balance, 0);
  const low = stock.rows.filter((r) => r.status !== "ok").slice(0, 5);
  return (
    <Sheet overlay={false} title="Tổng quan" onClose={onClose}>
      <p className="text-caption text-muted-foreground">{dayLabel(today, today)}</p>
      {day.loading ? (
        <Skeleton rows={2} />
      ) : (
        <>
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-1 rounded-card border border-border bg-background p-3">
            <span className="text-body text-muted-foreground">Lời hôm nay</span>
            <b data-sum="loi" className={`text-big font-bold tabular ${t.loi < 0 ? "text-danger" : "text-success"}`}>
              {formatMoney(t.loi)}
            </b>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <Big label="Thu" value={formatMoney(t.thu)} data="thu" />
            <Big label="Chi" value={formatMoney(t.chi)} data="chi" />
            <Big label="Khách nợ" value={formatMoney(owed)} data="no" tone={owed ? "text-danger" : ""} />
          </div>
        </>
      )}
      <h3 className="mt-4 mb-1 text-section font-semibold">Sắp hết hàng</h3>
      {stock.loading ? (
        <Skeleton rows={2} />
      ) : low.length ? (
        <StockList rows={low} />
      ) : (
        <p className="text-body text-muted-foreground">Kho đang đủ hàng.</p>
      )}
      <Link to="/tong-quan" className={`${btnPrimary} mt-3 w-full`}>
        <ChartColumn size={20} aria-hidden /> Xem biểu đồ tuần, tháng <ChevronRight size={18} aria-hidden />
      </Link>
    </Sheet>
  );
}

function StockList({ rows }: { rows: ReturnType<typeof useStockRows>["rows"] }) {
  return (
    <ul className="flex flex-col divide-y divide-border">
      {rows.map(({ item, status }) => (
        <li key={item.id} className="flex min-h-14 items-center justify-between gap-3 py-2">
          <span className="min-w-0">
            <span className="block truncate font-medium">{item.name}</span>
            <span className="block text-caption text-muted-foreground tabular">
              còn {formatQty(item.stock)} {item.unit}
            </span>
          </span>
          <StatusChip status={status} />
        </li>
      ))}
    </ul>
  );
}

function Round({ children, label }: { children: ReactNode; label: string }) {
  return (
    <span className="flex min-w-24 flex-col items-center gap-1.5 text-body font-semibold">
      <span className="grid size-[68px] place-items-center rounded-full bg-coal text-gold-soft ring-2 ring-gold/70">{children}</span>
      {label}
    </span>
  );
}

function MicStatus({ v }: { v: ReturnType<typeof useVoiceCapture> }) {
  const active = v.recording || v.busy;
  return (
    <>
      {active && (
        <p role="status" className="mt-2 text-center text-body font-semibold">
          {v.status}
        </p>
      )}
      <div className="mt-2 flex flex-col gap-2 empty:hidden">{v.alerts}</div>
    </>
  );
}

type StockView = { k: "home" } | { k: "manual" } | { k: "review"; draft: ReceiptDraft };

function StockSheet({ onClose }: { onClose: () => void }) {
  const stock = useStockRows();
  const [view, setView] = useState<StockView>({ k: "home" });
  const [toast, setToast] = useState<{ n: number; text: string } | null>(null);
  const cap = useReceiptCapture({ onDraft: (draft) => setView({ k: "review", draft }) });
  const v = useVoiceCapture();
  const home = () => setView({ k: "home" });
  const done = (text: string) => {
    home();
    setToast((t) => ({ n: (t?.n ?? 0) + 1, text }));
  };

  if (view.k !== "home") {
    return (
      <Sheet overlay={false} tall title={view.k === "manual" ? "Nhập bằng tay" : "Soát hoá đơn"} onClose={home}>
        {view.k === "manual" ? <ManualPurchaseForm embedded onDone={done} onCancel={home} /> : <ReceiptReviewForm embedded draft={view.draft} onDone={done} onCancel={home} />}
      </Sheet>
    );
  }

  return (
    <Sheet overlay={false} title="Kho" onClose={onClose}>
      <div className="flex flex-col items-center pt-1">
        <button type="button" onClick={() => setView({ k: "manual" })} className="flex flex-col items-center gap-1.5 text-section font-semibold">
          <span className="grid size-24 place-items-center rounded-full bg-coal text-gold-soft shadow-lg ring-2 ring-gold" aria-hidden>
            <Hand size={44} />
          </span>
          Nhập bằng tay
        </button>
        <div className="mt-4 flex justify-center gap-7">
          <label className="cursor-pointer has-disabled:cursor-wait has-disabled:opacity-50">
            <Round label="Chụp hoá đơn">{cap.busy ? <Loader2 size={30} className="animate-spin" aria-hidden /> : <Camera size={30} aria-hidden />}</Round>
            <input type="file" accept="image/*" capture="environment" className="sr-only" aria-label="Chụp hoá đơn" disabled={!cap.listReady || cap.busy} onChange={(e) => cap.onFile(e.target.files?.[0])} />
          </label>
          <button type="button" onClick={v.toggle} disabled={v.disabled} aria-label={v.recording ? "Bấm để dừng" : "Nói"} className="disabled:opacity-50">
            <Round label={v.recording ? "Dừng" : "Nói"}>
              {v.busy ? <Loader2 size={30} className="animate-spin" aria-hidden /> : v.recording ? <Square size={26} fill="currentColor" className="text-danger" aria-hidden /> : <Mic size={30} aria-hidden />}
            </Round>
          </button>
        </div>
      </div>
      {cap.busy && (
        <p role="status" className="mt-3 text-center text-body font-semibold">
          Đang đọc hoá đơn… thường mất 5–15 giây
        </p>
      )}
      {cap.phase.kind === "error" && (
        <div role="alert" className="mt-3 flex flex-col gap-2 rounded-card bg-danger-soft p-3">
          <p className="font-semibold text-danger">Chưa đọc được hoá đơn</p>
          <p className="text-body">{cap.phase.message} Thử lại, hoặc nhập tay các dòng hàng.</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={btnSecondary} disabled={!cap.phase.canRetry} onClick={cap.retry}>
              Thử lại
            </button>
            <button type="button" className={btnPrimary} onClick={() => setView({ k: "manual" })}>
              Nhập tay
            </button>
          </div>
        </div>
      )}
      <MicStatus v={v} />
      <h3 className="mt-4 mb-1 text-section font-semibold">Trong kho</h3>
      {stock.loading ? <Skeleton rows={3} /> : stock.rows.length ? <StockList rows={stock.rows} /> : <p className="text-body text-muted-foreground">Chưa có món nào.</p>}
      <Link to="/kho" className={`${btnSecondary} mt-3 w-full`}>
        <LayoutGrid size={20} aria-hidden /> Xem kho theo danh mục
      </Link>
      {v.overlay}
      {toast && <Toast key={toast.n} message={toast.text} />}
    </Sheet>
  );
}

function MoneySheet({ onClose }: { onClose: () => void }) {
  const today = dayKey();
  const debtors = useDebtors();
  const v = useVoiceCapture();
  const [tab, setTab] = useState<"tien" | "no">("tien");
  const [openId, setOpenId] = useState<string | null>(null);
  const [debt, setDebt] = useState<{ kind: "sale" | "pay"; debtor?: Debtor } | null>(null);
  const shown = debtors.data.filter((d) => !d.hidden);
  const owing = shown.filter((d) => d.balance > 0).sort((a, b) => b.balance - a.balance);
  const owed = owing.reduce((s, d) => s + d.balance, 0);
  return (
    <Sheet overlay={false} tall title="Tiền & Sổ nợ" onClose={onClose}>
      <button
        type="button"
        onClick={v.toggle}
        disabled={v.disabled}
        aria-label={v.recording ? "Bấm để dừng" : "Nói để ghi"}
        className="flex w-full items-center gap-3.5 rounded-card bg-primary-soft p-3 text-left disabled:opacity-50"
      >
        <span className={`grid size-14 shrink-0 place-items-center rounded-full ${v.recording ? "bg-danger text-on-primary" : "bg-coal text-gold-soft ring-2 ring-gold"}`} aria-hidden>
          {v.busy ? <Loader2 size={26} className="animate-spin" /> : v.recording ? <Square size={22} fill="currentColor" /> : <Mic size={26} />}
        </span>
        <span className="min-w-0">
          <b className="block text-section">{v.recording ? "Bấm để dừng" : "Nói để ghi"}</b>
          <span className="block text-caption text-muted-foreground">“Tiền mặt một triệu sáu, chuyển khoản tám trăm” · “Chú Ba nợ 25 nghìn”</span>
        </span>
      </button>
      <MicStatus v={v} />

      <div role="tablist" aria-label="Tiền và sổ nợ" className="mt-3 mb-3 grid grid-cols-2 gap-1 rounded-control border border-border bg-background p-1">
        {(
          [
            ["tien", "Tiền hôm nay", Wallet],
            ["no", "Sổ nợ", HandCoins],
          ] as const
        ).map(([k, label, Icon]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className="flex h-11 items-center justify-center gap-1.5 rounded-[10px] font-semibold text-muted-foreground aria-selected:bg-coal aria-selected:text-gold-soft aria-selected:shadow-card"
          >
            <Icon size={18} aria-hidden /> {label}
          </button>
        ))}
      </div>

      {tab === "tien" ? (
        <DayEditor key={today} day={today} embedded />
      ) : (
        <section aria-label="Sổ nợ" className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between">
            <span className="text-body text-muted-foreground">Khách còn nợ</span>
            <b data-sum="no" className={`text-big font-bold tabular ${owed ? "text-danger" : ""}`}>
              {formatMoney(owed)}
            </b>
          </div>
          <button type="button" className={btnPrimary} onClick={() => setDebt({ kind: "sale" })}>
            <Plus size={20} aria-hidden /> Ghi bán thiếu
          </button>
          {debtors.loading ? (
            <Skeleton rows={3} />
          ) : owing.length === 0 ? (
            <p className="py-2 text-center text-muted-foreground">Không còn ai nợ.</p>
          ) : (
            <ul aria-label="Đang nợ" className="flex flex-col divide-y divide-border">
              {owing.map((d) => (
                <li key={d.id}>
                  <button type="button" aria-expanded={openId === d.id} onClick={() => setOpenId(openId === d.id ? null : d.id)} className="flex min-h-14 w-full items-center justify-between gap-2 text-left">
                    <span className="truncate font-medium">{d.name}</span>
                    <b className="text-danger tabular">{formatMoney(d.balance)}</b>
                  </button>
                  {openId === d.id && (
                    <div className="grid grid-cols-2 gap-2 pb-3">
                      <button type="button" className={btnSecondary} onClick={() => setDebt({ kind: "sale", debtor: d })}>
                        Bán thiếu thêm
                      </button>
                      <button type="button" className={btnPrimary} onClick={() => setDebt({ kind: "pay", debtor: d })}>
                        Trả tiền
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {debt && <DebtSheet kind={debt.kind} debtors={shown} debtor={debt.debtor} onClose={() => setDebt(null)} />}
      {v.overlay}
    </Sheet>
  );
}
