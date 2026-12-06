import { useMemo, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { Apple, ChevronRight, ClipboardList, Coffee, Croissant, CupSoda, Milk, Package, PackageOpen, Plus, Search, type LucideIcon } from "lucide-react";
import { normalizeName } from "../lib/match";
import { useStockRows, type StockRow } from "../data/stockRows";
import type { Item } from "../lib/types";
import { TopBar } from "../ui/TopBar";
import { StatusChip } from "../ui/StatusChip";
import { EmptyState, ErrorBox, Skeleton, btnPrimary, btnSecondary } from "../ui/States";
import { formatQty } from "../ui/format";
import { ItemSheet } from "./ItemSheet";
import { Toast } from "../ui/Toast";

const ICONS: [RegExp, LucideIcon][] = [
  [/trai cay|hoa qua|cam|dua/, Apple],
  [/banh/, Croissant],
  [/ca phe|cafe|coffee/, Coffee],
  [/sua/, Milk],
  [/nuoc|do uong|nuoc ngot/, CupSoda],
];
const groupIcon = (g: string) => ICONS.find(([re]) => re.test(normalizeName(g)))?.[1] ?? Package;

/**
 * Kho (spec 8.4, v1.9 §8.10): a stand-alone screen opened from the cart. The first view is the
 * categories only; tapping one lists its items (`/kho?nhom=…`, so "back" returns to the categories).
 */
export default function Stock() {
  const { rows, items, settings, loading, error } = useStockRows();
  const toast = (useLocation().state as { toast?: string } | null)?.toast;
  const [params] = useSearchParams();
  const group = params.get("nhom");
  const [q, setQ] = useState("");
  const [showHidden, setShowHidden] = useState(false);
  const [editing, setEditing] = useState<{ item?: Item; avg?: number | null } | null>(null);

  const groups = useMemo(() => {
    const names = [...new Set([...settings.groups, ...items.filter((i) => !i.hidden).map((i) => i.group)])];
    return names.map((name) => {
      const inGroup = rows.filter((r) => r.item.group === name);
      return { name, count: inGroup.length, red: inGroup.filter((r) => r.status === "red").length, orange: inGroup.filter((r) => r.status === "orange").length };
    });
  }, [settings.groups, items, rows]);
  const hidden = items.filter((i) => i.hidden);
  const needle = normalizeName(q);
  const visible = rows.filter((r) => r.item.group === group && (!needle || normalizeName(r.item.name).includes(needle)));

  const sheet = editing && (
    <ItemSheet item={editing.item} avg={editing.avg ?? null} items={items} settings={settings} defaultGroup={group ?? undefined} onClose={() => setEditing(null)} />
  );

  if (group !== null) {
    return (
      <>
        <TopBar title={group} backTo="/kho" />
        <div className="flex flex-col gap-3 px-4 pt-1 pb-4">
          <button type="button" className={btnSecondary} onClick={() => setEditing({})}>
            <Plus size={20} aria-hidden /> Thêm món vào {group}
          </button>
          {visible.length > 5 || q ? (
            <label className="relative block">
              <span className="sr-only">Tìm món</span>
              <Search size={20} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm món…" className="h-12 w-full rounded-control border border-border bg-card pr-3 pl-10 text-body" />
            </label>
          ) : null}
          {error ? (
            <ErrorBox message="Không tải được kho. Kiểm tra mạng." onRetry={() => location.reload()} />
          ) : loading ? (
            <Skeleton rows={4} />
          ) : visible.length === 0 ? (
            <p className="py-8 text-center text-muted-foreground">{q ? "Không có món nào khớp." : "Danh mục này chưa có món."}</p>
          ) : (
            <ul aria-label="Danh sách món" className="flex flex-col gap-2">
              {visible.map((r) => (
                <Row key={r.item.id} row={r} factor={settings.orangeFactor} onOpen={() => setEditing({ item: r.item, avg: r.avg })} />
              ))}
            </ul>
          )}
        </div>
        {toast && <Toast message={toast} />}
        {sheet}
      </>
    );
  }

  return (
    <>
      <TopBar title="Kho" />
      <div className="flex flex-col gap-3 px-4 pt-1 pb-4">
        <div className="grid grid-cols-2 gap-2">
          <Link to="/kho/dem" className={btnPrimary}>
            <ClipboardList size={20} aria-hidden /> Đếm kho
          </Link>
          <button type="button" className={btnSecondary} onClick={() => setEditing({})}>
            <Plus size={20} aria-hidden /> Thêm món
          </button>
        </div>

        {error ? (
          <ErrorBox message="Không tải được kho. Kiểm tra mạng." onRetry={() => location.reload()} />
        ) : loading ? (
          <Skeleton rows={4} />
        ) : items.length === 0 ? (
          <EmptyState
            icon={PackageOpen}
            text="Chưa có món nào"
            action={
              <button type="button" className={btnPrimary} onClick={() => setEditing({})}>
                <Plus size={20} aria-hidden /> Thêm món đầu tiên
              </button>
            }
          />
        ) : (
          <ul aria-label="Danh mục" className="grid grid-cols-2 gap-2">
            {groups.map((g) => {
              const Icon = groupIcon(g.name);
              return (
                <li key={g.name}>
                  <Link
                    to={`/kho?nhom=${encodeURIComponent(g.name)}`}
                    data-group={g.name}
                    className="flex h-full min-h-32 flex-col gap-2 rounded-card bg-card p-3 shadow-card ring-1 ring-gold/25 active:bg-primary-soft"
                  >
                    <span className="flex items-center justify-between">
                      <span className="grid size-11 place-items-center rounded-full bg-coal text-gold-soft" aria-hidden>
                        <Icon size={22} />
                      </span>
                      <ChevronRight size={20} className="text-muted-foreground" aria-hidden />
                    </span>
                    <span className="text-section font-semibold leading-tight">{g.name}</span>
                    <span className="text-caption text-muted-foreground tabular">{g.count} món</span>
                    <span className="mt-auto flex flex-wrap gap-1">
                      {g.red > 0 && <span className="rounded-full bg-danger-soft px-2 text-caption font-semibold text-danger tabular">{g.red} sắp hết</span>}
                      {g.orange > 0 && <span className="rounded-full bg-warning-soft px-2 text-caption font-semibold text-warning tabular">{g.orange} nên nhập</span>}
                      {!g.red && !g.orange && g.count > 0 && <span className="rounded-full bg-success/10 px-2 text-caption font-semibold text-success">Đủ hàng</span>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {hidden.length > 0 && (
          <div>
            <button type="button" className="h-11 text-caption font-medium text-muted-foreground underline" onClick={() => setShowHidden((v) => !v)}>
              {showHidden ? "Ẩn danh sách món đã ẩn" : `Món đã ẩn (${hidden.length})`}
            </button>
            {showHidden && (
              <ul className="flex flex-col gap-1">
                {hidden.map((it) => (
                  <li key={it.id}>
                    <button type="button" onClick={() => setEditing({ item: it })} className="flex h-11 w-full items-center justify-between rounded-control px-3 text-muted-foreground active:bg-primary-soft">
                      <span>{it.name}</span>
                      <span className="text-caption">{it.group}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {toast && <Toast message={toast} />}
      {sheet}
    </>
  );
}

function Row({ row: { item, status }, factor, onOpen }: { row: StockRow; factor: number; onOpen: () => void }) {
  const orange = item.orange ?? item.red * factor;
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        data-item={item.name}
        className="flex w-full items-center gap-3 rounded-card bg-card p-3 text-left shadow-card active:bg-primary-soft"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body font-semibold">{item.name}</span>
          <span className="block text-body">
            còn <b className="tabular">{formatQty(item.stock)}</b> {item.unit}
          </span>
          <span className="block text-caption text-muted-foreground tabular">
            Đỏ ≤ {formatQty(item.red)} · Cam ≤ {formatQty(orange)}
          </span>
        </span>
        <StatusChip status={status} />
      </button>
    </li>
  );
}
