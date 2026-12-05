import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router";
import { ClipboardList, PackageOpen, Plus, Search } from "lucide-react";
import { normalizeName } from "../lib/match";
import { useStockRows, type StockRow } from "../data/stockRows";
import type { Item } from "../lib/types";
import { TopBar } from "../ui/TopBar";
import { StatusChip } from "../ui/StatusChip";
import { EmptyState, ErrorBox, Skeleton, btnPrimary, btnSecondary } from "../ui/States";
import { formatQty } from "../ui/format";
import { ItemSheet } from "./ItemSheet";
import { Toast } from "../ui/Toast";

const ALL = "Tất cả";

export default function Stock() {
  const { rows, items, settings, loading, error } = useStockRows();
  const toast = (useLocation().state as { toast?: string } | null)?.toast;
  const [group, setGroup] = useState(ALL);
  const [q, setQ] = useState("");
  const [showHidden, setShowHidden] = useState(false);
  const [editing, setEditing] = useState<{ item?: Item; avg?: number | null } | null>(null);

  const groups = useMemo(() => [ALL, ...new Set([...settings.groups, ...items.filter((i) => !i.hidden).map((i) => i.group)])], [settings.groups, items]);
  const hidden = items.filter((i) => i.hidden);
  const needle = normalizeName(q);
  const visible = rows.filter(
    (r) => (group === ALL || r.item.group === group) && (!needle || normalizeName(r.item.name).includes(needle)),
  );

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

        <label className="relative block">
          <span className="sr-only">Tìm món</span>
          <Search size={20} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm món…"
            className="h-12 w-full rounded-control border border-border bg-card pr-3 pl-10 text-body"
          />
        </label>

        <div role="group" aria-label="Lọc theo nhóm" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {groups.map((g) => (
            <button
              key={g}
              type="button"
              aria-pressed={group === g}
              onClick={() => setGroup(g)}
              className="h-10 shrink-0 rounded-full border border-border bg-card px-4 text-caption font-medium aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary"
            >
              {g}
            </button>
          ))}
        </div>

        {error ? (
          <ErrorBox message="Không tải được kho. Kiểm tra mạng." onRetry={() => location.reload()} />
        ) : loading ? (
          <Skeleton rows={5} />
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
        ) : visible.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground">Không có món nào khớp.</p>
        ) : (
          <ul aria-label="Danh sách món" className="flex flex-col gap-2">
            {visible.map((r) => (
              <Row key={r.item.id} row={r} factor={settings.orangeFactor} onOpen={() => setEditing({ item: r.item, avg: r.avg })} />
            ))}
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
      {editing && (
        <ItemSheet
          item={editing.item}
          avg={editing.avg ?? null}
          items={items}
          settings={settings}
          defaultGroup={group === ALL ? undefined : group}
          onClose={() => setEditing(null)}
        />
      )}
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
