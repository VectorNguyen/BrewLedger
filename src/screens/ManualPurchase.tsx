import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { ChevronDown, PackagePlus, Plus, Search, X } from "lucide-react";
import { addDays, dayKey } from "../lib/dates";
import { normalizeName } from "../lib/match";
import { toBase } from "../lib/units";
import type { Item } from "../lib/types";
import type { NewItemDraft } from "../lib/receipt";
import { applyPurchase, useItems, useSettings, type PurchaseLineInput } from "../data/repo";
import { TopBar } from "../ui/TopBar";
import { Stepper } from "../ui/Stepper";
import { Sheet } from "../ui/Sheet";
import { MoneyInput } from "../ui/MoneyInput";
import { ErrorBox, btnPrimary, btnSecondary } from "../ui/States";

type Line = { key: string; itemId?: string; newItem?: NewItemDraft; qty: number; unit: string };

const labelCls = "mb-1 block text-caption font-medium text-muted-foreground";
const field = "h-12 w-full rounded-control border border-border bg-card px-3";
let seq = 0;
const blank = (): Line => ({ key: `m${++seq}`, qty: 1, unit: "" });

/**
 * Nhập hàng không hoá đơn (spec 8.1b, AC-23): item + quantity + unit per line and one order total.
 * Deliberately no unit-price field, so lastCost is never touched.
 */
export default function ManualPurchase() {
  const navigate = useNavigate();
  return (
    <>
      <TopBar title="Nhập không hoá đơn" showBack showSettings={false} />
      <ManualPurchaseForm onDone={(toast) => navigate("/nhap", { replace: true, state: { toast } })} onCancel={() => navigate("/nhap", { replace: true })} />
    </>
  );
}

type FormProps = { onDone: (message: string) => void; onCancel: () => void; /** Inside a sheet on the 3D cart (spec 8.9). */ embedded?: boolean };

/** Nhập hàng không hoá đơn (spec 8.1b): used by the full screen and by the Kho sheet on the cart. */
export function ManualPurchaseForm({ onDone, onCancel, embedded = false }: FormProps) {
  const items = useItems().data.filter((i) => !i.hidden);
  const { groups } = useSettings().data;
  const today = dayKey();
  const [id] = useState(() => crypto.randomUUID());
  const [day, setDay] = useState(today);
  const [supplier, setSupplier] = useState("");
  const [lines, setLines] = useState<Line[]>(() => [blank()]);
  const [total, setTotal] = useState(0);
  const [picking, setPicking] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bad, setBad] = useState<Set<string>>(new Set());

  const update = (key: string, patch: Partial<Line>) => {
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
    setBad((b) => {
      const n = new Set(b);
      n.delete(key);
      return n;
    });
  };

  async function confirm() {
    setError(null);
    const invalid = new Set<string>();
    const payload: PurchaseLineInput[] = [];
    for (const l of lines) {
      const t = l.itemId ? items.find((i) => i.id === l.itemId) : l.newItem;
      const conv = t && l.qty > 0 ? toBase(l.qty, l.unit, t) : null;
      if (!t || !conv) {
        invalid.add(l.key);
        continue;
      }
      payload.push({
        ...(l.itemId ? { itemId: l.itemId } : { newItem: { ...l.newItem!, red: 0 } }),
        qty: l.qty,
        unit: l.unit,
        qtyBase: conv.qtyBase,
      });
    }
    if (invalid.size) {
      setBad(invalid);
      return setError("Còn dòng chưa chọn món hoặc chưa có số lượng");
    }
    if (!(total > 0)) return setError("Nhập tổng tiền cả đơn");
    setBusy(true);
    try {
      await applyPurchase({ id, day, source: "manual", total, lines: payload, ...(supplier.trim() ? { supplier: supplier.trim() } : {}) });
      onDone(`Đã nhập kho ${payload.length} dòng (nhập tay)`);
    } catch {
      setError("Chưa lưu được, kiểm tra mạng rồi bấm Xác nhận lại");
      setBusy(false);
    }
  }

  const pickingLine = lines.find((l) => l.key === picking);
  return (
    <>
      <div className={`flex flex-col gap-3 ${embedded ? "pb-2" : "px-4 pt-1 pb-28"}`}>
        <section className="grid grid-cols-2 gap-2">
          {[today, addDays(today, -1)].map((d, i) => (
            <button key={d} type="button" aria-pressed={day === d} onClick={() => setDay(d)} className="h-11 rounded-control border border-border bg-card aria-pressed:border-gold aria-pressed:bg-coal aria-pressed:text-gold-soft">
              {i === 0 ? "Hôm nay" : "Hôm qua"}
            </button>
          ))}
          <div className="col-span-2">
            <label htmlFor="mp-supplier" className={labelCls}>Nơi mua (không bắt buộc)</label>
            <input id="mp-supplier" className={field} value={supplier} maxLength={120} onChange={(e) => setSupplier(e.target.value)} placeholder="Chợ Tân Mỹ" />
          </div>
        </section>

        <ul aria-label="Dòng hàng" className="flex flex-col gap-2">
          {lines.map((l, idx) => {
            const item = l.itemId ? items.find((i) => i.id === l.itemId) : undefined;
            const t = item ?? l.newItem;
            const conv = t && l.qty > 0 ? toBase(l.qty, l.unit, t) : null;
            const units = [...new Set([t?.unit, t?.pack?.unit].filter((u): u is string => !!u))];
            const name = item?.name ?? l.newItem?.name;
            return (
              <li key={l.key} data-line={idx + 1} className={`rounded-card bg-card p-3 shadow-card ${bad.has(l.key) ? "border-2 border-danger" : ""}`}>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Chọn món dòng ${idx + 1}`}
                    onClick={() => setPicking(l.key)}
                    className="flex h-12 min-w-0 flex-1 items-center justify-between gap-2 rounded-control border border-border px-3 text-left"
                  >
                    <span className={`truncate ${name ? "font-semibold" : "text-muted-foreground"}`}>{name ?? "Chọn món…"}</span>
                    {l.newItem && <span className="shrink-0 rounded-full bg-primary-soft px-2 text-caption font-semibold text-primary">Món mới</span>}
                    <ChevronDown size={20} className="shrink-0 text-muted-foreground" aria-hidden />
                  </button>
                  {lines.length > 1 && (
                    <button type="button" aria-label={`Bỏ dòng ${idx + 1}`} onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} className="grid size-11 place-items-center rounded-control text-muted-foreground active:bg-primary-soft">
                      <X size={20} aria-hidden />
                    </button>
                  )}
                </div>
                {t && (
                  <>
                    <Stepper label={`Số lượng ${name}`} value={l.qty} min={0} onChange={(qty) => update(l.key, { qty })} hint={conv ? conv.label : "Nhập số lượng"} />
                    {units.length > 1 && (
                      <div role="group" aria-label={`Đơn vị ${name}`} className="flex gap-2">
                        {units.map((u) => (
                          <button key={u} type="button" aria-pressed={l.unit === u} onClick={() => update(l.key, { unit: u })} className="h-10 rounded-full border border-border px-4 text-caption font-medium aria-pressed:border-gold aria-pressed:bg-coal aria-pressed:text-gold-soft">
                            {u}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
        <button type="button" className={btnSecondary} onClick={() => setLines((ls) => [...ls, blank()])}>
          <Plus size={20} aria-hidden /> Thêm dòng
        </button>

        <section className="rounded-card bg-card p-4 shadow-card">
          <MoneyInput big label="Tổng tiền cả đơn" value={total} onChange={setTotal} />
          <p className="mt-2 text-caption text-muted-foreground">Không cần giá từng món. Sẽ tạo khoản chi "Nhập hàng" bằng tổng tiền này.</p>
        </section>
        {error && <ErrorBox message={error} />}
      </div>

      <div className={embedded ? "sticky -bottom-3 z-10 -mx-4 grid grid-cols-[1fr_2fr] gap-2 border-t border-border bg-card px-4 py-3" : "fixed inset-x-0 bottom-0 z-10 mx-auto grid max-w-[480px] grid-cols-[1fr_2fr] gap-2 border-t border-border bg-background px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]"}>
        <button type="button" className={btnSecondary} disabled={busy} onClick={onCancel}>Huỷ</button>
        <button type="button" className={btnPrimary} disabled={busy} onClick={confirm}>{busy ? "Đang nhập kho…" : "Xác nhận nhập kho"}</button>
      </div>

      {pickingLine && (
        <ItemPicker
          items={items}
          groups={groups}
          onClose={() => setPicking(null)}
          onPick={(it) => {
            update(pickingLine.key, { itemId: it.id, newItem: undefined, unit: it.unit });
            setPicking(null);
          }}
          onNew={(n) => {
            update(pickingLine.key, { itemId: undefined, newItem: n, unit: n.unit });
            setPicking(null);
          }}
        />
      )}
    </>
  );
}

function ItemPicker({ items, groups, onPick, onNew, onClose }: { items: Item[]; groups: string[]; onPick: (i: Item) => void; onNew: (n: NewItemDraft) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);
  const [group, setGroup] = useState(groups.find((g) => g === "Trái cây") ?? groups[0] ?? "Khác");
  const [unit, setUnit] = useState("trái");
  const needle = normalizeName(q);
  const found = useMemo(() => items.filter((i) => !needle || normalizeName(i.name).includes(needle)).slice(0, 30), [items, needle]);

  return (
    <Sheet title="Chọn món" onClose={onClose}>
      <label className="relative block">
        <span className="sr-only">Tìm món</span>
        <Search size={20} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm hoặc gõ tên món mới…" className={`${field} pl-10`} />
      </label>

      {!creating ? (
        <>
          <ul aria-label="Kết quả" className="mt-2 flex flex-col divide-y divide-border">
            {found.map((i) => (
              <li key={i.id}>
                <button type="button" onClick={() => onPick(i)} className="flex min-h-12 w-full items-center justify-between px-1 text-left active:bg-primary-soft">
                  <span>{i.name}</span>
                  <span className="text-caption text-muted-foreground">{i.group} · {i.unit}</span>
                </button>
              </li>
            ))}
          </ul>
          {q.trim() && (
            <button type="button" className={`${btnSecondary} mt-3 w-full`} onClick={() => setCreating(true)}>
              <PackagePlus size={20} aria-hidden /> Món mới: “{q.trim()}”
            </button>
          )}
        </>
      ) : (
        <div className="mt-3 flex flex-col gap-3">
          <p className="font-semibold">Món mới: {q.trim()}</p>
          <div className="grid grid-cols-2 gap-2">
            <label className={labelCls}>
              Nhóm
              <select className={`${field} mt-1`} value={group} onChange={(e) => setGroup(e.target.value)}>
                {groups.map((g) => <option key={g}>{g}</option>)}
              </select>
            </label>
            <label className={labelCls}>
              Đơn vị đếm
              <input className={`${field} mt-1`} value={unit} maxLength={20} onChange={(e) => setUnit(e.target.value)} />
            </label>
          </div>
          <button type="button" className={btnPrimary} disabled={!unit.trim()} onClick={() => onNew({ name: q.trim().slice(0, 60), group, unit: unit.trim() })}>
            Thêm món này
          </button>
        </div>
      )}
    </Sheet>
  );
}
