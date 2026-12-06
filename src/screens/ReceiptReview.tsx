import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { AlertTriangle, ReceiptText, Sparkles, X } from "lucide-react";
import { dayKey } from "../lib/dates";
import { formatMoney } from "../lib/money";
import { linesTotal, totalMismatch, type DraftLine, type ReceiptDraft } from "../lib/receipt";
import { toBase } from "../lib/units";
import type { Item } from "../lib/types";
import { applyPurchase, useItems, useSettings, type PurchaseLineInput } from "../data/repo";
import { TopBar } from "../ui/TopBar";
import { MoneyInput } from "../ui/MoneyInput";
import { EmptyState, ErrorBox, btnPrimary, btnSecondary } from "../ui/States";
import { formatQty } from "../ui/format";

const NEW = "__new__";
const field = "h-11 w-full rounded-control border border-border bg-card px-3 text-body";
const labelCls = "mb-1 block text-caption font-medium text-muted-foreground";

type Line = DraftLine & { qtyText: string };

/** Target for conversion: the matched item, or the new item being created. */
function target(l: Line, items: Item[]): Pick<Item, "unit" | "pack"> | undefined {
  if (l.itemId) return items.find((i) => i.id === l.itemId);
  return l.newItem;
}

/** Màn soát lại (spec 8.1 step 4). Nothing is written until Xác nhận (AC-08). */
export default function ReceiptReview() {
  const navigate = useNavigate();
  const draft = (useLocation().state as { draft?: ReceiptDraft } | null)?.draft;
  if (!draft) {
    return (
      <>
        <TopBar title="Soát hoá đơn" showBack />
        <div className="px-4">
          <EmptyState icon={ReceiptText} text="Chưa có hoá đơn để soát." action={<Link to="/nhap" className={btnPrimary}>Chụp hoá đơn</Link>} />
        </div>
      </>
    );
  }
  return (
    <>
      <TopBar title="Soát hoá đơn" showBack showSettings={false} />
      <ReceiptReviewForm draft={draft} onDone={(toast) => navigate("/nhap", { replace: true, state: { toast } })} onCancel={() => navigate("/nhap", { replace: true })} />
    </>
  );
}

type FormProps = { draft: ReceiptDraft; onDone: (message: string) => void; onCancel: () => void; /** Inside the Kho sheet on the 3D cart (spec 8.9). */ embedded?: boolean };

/** Soát hoá đơn (spec 8.1): used by the full screen and by the Kho sheet on the cart. */
export function ReceiptReviewForm({ draft, onDone, onCancel, embedded = false }: FormProps) {
  const items = useItems().data.filter((i) => !i.hidden);
  const { groups } = useSettings().data;
  const today = dayKey();

  const [id] = useState(() => crypto.randomUUID());
  const [lines, setLines] = useState<Line[]>(() => draft.lines.map((l) => ({ ...l, qtyText: l.qty === null ? "" : formatQty(l.qty) })));
  const [total, setTotal] = useState(draft?.total ?? linesTotal(draft.lines) ?? 0);
  const [supplier, setSupplier] = useState(draft.supplier ?? "");
  const [day, setDay] = useState(draft.date ?? today);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bad, setBad] = useState<Set<string>>(new Set());

  const update = (key: string, patch: Partial<Line>) => {
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch, unsure: false } : l)));
    setBad((b) => {
      const n = new Set(b);
      n.delete(key);
      return n;
    });
  };

  const mismatch = totalMismatch(lines, total);
  const sum = linesTotal(lines);

  async function confirm() {
    setError(null);
    const invalid = new Set<string>();
    const payload: PurchaseLineInput[] = [];
    for (const l of lines) {
      const t = target(l, items);
      const conv = l.qty && t ? toBase(l.qty, l.unit, t) : null;
      if (!conv || !(conv.qtyBase > 0) || (!l.itemId && !l.newItem?.name.trim())) {
        invalid.add(l.key);
        continue;
      }
      payload.push({
        ...(l.itemId
          ? { itemId: l.itemId }
          : { newItem: { name: l.newItem!.name.trim(), group: l.newItem!.group, unit: l.newItem!.unit.trim(), red: 0, ...(l.newItem!.pack ? { pack: l.newItem!.pack } : {}) } }),
        read: l.read,
        qty: l.qty!,
        unit: l.unit,
        qtyBase: conv.qtyBase,
        ...(l.unitPrice !== undefined ? { unitPrice: l.unitPrice } : {}),
      });
    }
    if (!lines.length) return setError("Không còn dòng hàng nào");
    if (invalid.size) {
      setBad(invalid);
      return setError("Còn dòng chưa đủ thông tin (món, số lượng hoặc đơn vị)");
    }
    setBusy(true);
    try {
      await applyPurchase({ id, day, source: "photo", total, lines: payload, ...(supplier.trim() ? { supplier: supplier.trim() } : {}) });
      onDone(`Đã nhập kho ${payload.length} dòng`);
    } catch {
      setError("Chưa lưu được, kiểm tra mạng rồi bấm Xác nhận lại");
      setBusy(false);
    }
  }

  return (
    <>
      <div className={`flex flex-col gap-3 ${embedded ? "pb-2" : "px-4 pt-1 pb-28"}`}>
        <section className="flex items-center gap-2 rounded-card bg-primary-soft p-3 text-primary">
          <Sparkles size={20} aria-hidden />
          <p className="font-semibold">
            Đã đọc {draft.lines.length} dòng{draft.total !== undefined ? ` · Tổng ${formatMoney(draft.total)}` : ""}
          </p>
        </section>

        <section className="grid grid-cols-2 gap-2">
          <div className="col-span-2">
            <label htmlFor="rv-supplier" className={labelCls}>Nơi mua</label>
            <input id="rv-supplier" className={field} value={supplier} maxLength={120} onChange={(e) => setSupplier(e.target.value)} placeholder="Không bắt buộc" />
          </div>
          {[...new Set([today, draft.date ?? today])].map((d) => (
            <button key={d} type="button" aria-pressed={day === d} onClick={() => setDay(d)} className="h-11 rounded-control border border-border bg-card text-caption font-medium aria-pressed:border-gold aria-pressed:bg-coal aria-pressed:text-gold-soft">
              {d === today ? "Hôm nay" : `Ngày trên hoá đơn ${d.slice(8)}/${d.slice(5, 7)}`}
            </button>
          ))}
        </section>

        <ul aria-label="Dòng hàng" className="flex flex-col gap-2">
          {lines.map((l) => (
            <LineCard key={l.key} line={l} items={items} groups={groups} invalid={bad.has(l.key)} onChange={(p) => update(l.key, p)} onRemove={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} />
          ))}
        </ul>

        <section className="rounded-card bg-card p-4 shadow-card">
          <MoneyInput big label="Tổng tiền hoá đơn" value={total} onChange={setTotal} />
          {mismatch && sum !== null && (
            <p role="note" className="mt-2 flex items-start gap-2 rounded-control bg-warning-soft p-2 text-caption text-warning">
              <AlertTriangle size={18} className="shrink-0" aria-hidden />
              Tổng các dòng là {formatMoney(sum)}, khác tổng hoá đơn {formatMoney(total)}. Kiểm tra lại số lượng hoặc đơn giá.
            </p>
          )}
          <p className="mt-2 text-caption text-muted-foreground">Sẽ tạo khoản chi "Nhập hàng" bằng tổng tiền này.</p>
        </section>
        {error && <ErrorBox message={error} />}
      </div>

      <div className={embedded ? "sticky -bottom-3 z-10 -mx-4 grid grid-cols-[1fr_2fr] gap-2 border-t border-border bg-card px-4 py-3" : "fixed inset-x-0 bottom-0 z-10 mx-auto grid max-w-[480px] grid-cols-[1fr_2fr] gap-2 border-t border-border bg-background px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]"}>
        <button type="button" className={btnSecondary} disabled={busy} onClick={onCancel}>Huỷ</button>
        <button type="button" className={btnPrimary} disabled={busy} onClick={confirm}>{busy ? "Đang nhập kho…" : "Xác nhận nhập kho"}</button>
      </div>
    </>
  );
}

function LineCard({ line: l, items, groups, invalid, onChange, onRemove }: { line: Line; items: Item[]; groups: string[]; invalid: boolean; onChange: (p: Partial<Line>) => void; onRemove: () => void }) {
  const item = l.itemId ? items.find((i) => i.id === l.itemId) : undefined;
  const t = item ?? l.newItem;
  const conv = l.qty && t ? toBase(l.qty, l.unit, t) : null;
  const units = [...new Set([t?.unit, t?.pack?.unit, l.unit].filter((u): u is string => !!u && !!u.trim()))];
  const perBase = conv && l.unitPrice !== undefined && l.qty ? Math.round((l.unitPrice * l.qty) / conv.qtyBase) : undefined;
  const tone = invalid ? "border-2 border-danger bg-card" : l.unsure ? "border border-warning bg-warning-soft" : "bg-card";

  return (
    <li data-line={l.read} className={`rounded-card p-3 shadow-card ${tone}`}>
      <div className="flex items-start gap-2">
        <p className="min-w-0 flex-1 text-caption text-muted-foreground">
          Đọc được: <span className="font-medium text-foreground">{l.read}</span>
        </p>
        {!item && <span className="rounded-full bg-primary-soft px-2 text-caption font-semibold text-primary">Món mới</span>}
        <button type="button" aria-label={`Bỏ dòng ${l.read}`} onClick={onRemove} className="-mt-2 -mr-2 grid size-11 place-items-center rounded-control text-muted-foreground active:bg-primary-soft">
          <X size={20} aria-hidden />
        </button>
      </div>
      {l.unsure && (
        <p className="mb-1 flex items-center gap-1 text-caption font-medium text-warning">
          <AlertTriangle size={16} aria-hidden /> AI chưa chắc, kiểm tra lại
        </p>
      )}

      <label className={labelCls}>
        Món trong kho
        <select
          aria-label={`Món cho dòng ${l.read}`}
          className={`${field} mt-1`}
          value={l.itemId ?? NEW}
          onChange={(e) => {
            const v = e.target.value;
            if (v === NEW) onChange({ itemId: undefined, newItem: l.newItem ?? { name: l.read.slice(0, 60), group: groups.at(-1) ?? "Khác", unit: l.unit || "cái" } });
            else onChange({ itemId: v, newItem: undefined });
          }}
        >
          {items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          <option value={NEW}>＋ Món mới</option>
        </select>
      </label>

      {!item && l.newItem && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className={`${labelCls} col-span-2`}>
            Tên món mới
            <input className={`${field} mt-1`} value={l.newItem.name} maxLength={60} onChange={(e) => onChange({ newItem: { ...l.newItem!, name: e.target.value } })} />
          </label>
          <label className={labelCls}>
            Nhóm
            <select className={`${field} mt-1`} value={l.newItem.group} onChange={(e) => onChange({ newItem: { ...l.newItem!, group: e.target.value } })}>
              {[...new Set([...groups, l.newItem.group])].map((g) => <option key={g}>{g}</option>)}
            </select>
          </label>
          <label className={labelCls}>
            Đơn vị đếm
            <input className={`${field} mt-1`} value={l.newItem.unit} maxLength={20} onChange={(e) => onChange({ newItem: { ...l.newItem!, unit: e.target.value } })} />
          </label>
        </div>
      )}

      <div className="mt-2 grid grid-cols-2 gap-2">
        <label className={labelCls}>
          Số lượng
          <input
            aria-label={`Số lượng dòng ${l.read}`}
            inputMode="decimal"
            className={`${field} mt-1 tabular`}
            value={l.qtyText}
            onChange={(e) => {
              const n = Number(e.target.value.replace(",", "."));
              onChange({ qtyText: e.target.value, qty: e.target.value.trim() && Number.isFinite(n) && n > 0 ? n : null });
            }}
          />
        </label>
        <label className={labelCls}>
          Đơn vị
          <select aria-label={`Đơn vị dòng ${l.read}`} className={`${field} mt-1`} value={l.unit} onChange={(e) => onChange({ unit: e.target.value })}>
            {units.map((u) => <option key={u}>{u}</option>)}
          </select>
        </label>
      </div>

      <p data-conv className={`mt-2 text-body font-semibold tabular ${conv ? "text-success" : "text-danger"}`}>
        {conv ? `${item ? `${item.name} · ` : ""}${conv.label}` : l.qty ? `Chưa quy đổi được “${l.unit}” sang ${t?.unit ?? "đơn vị đếm"}` : "Nhập số lượng"}
        {perBase !== undefined && conv && <span className="font-normal text-muted-foreground"> · {formatMoney(perBase)}/{t!.unit}</span>}
      </p>

      <div className="mt-2">
        <MoneyInput label={`Đơn giá / ${l.unit || "đơn vị"}`} value={l.unitPrice ?? 0} onChange={(v) => onChange({ unitPrice: v || undefined })} />
      </div>
    </li>
  );
}
