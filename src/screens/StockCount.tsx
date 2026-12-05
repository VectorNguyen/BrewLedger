import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ClipboardCheck, PackageOpen } from "lucide-react";
import { dayKey } from "../lib/dates";
import { estimateSold } from "../lib/stock";
import type { Item } from "../lib/types";
import { applyCount, useItems } from "../data/repo";
import { TopBar } from "../ui/TopBar";
import { Stepper } from "../ui/Stepper";
import { EmptyState, ErrorBox, Skeleton, btnPrimary } from "../ui/States";
import { formatQty } from "../ui/format";

/** "hệ thống: 30 → bán ~27" (spec 8.3). Stock already includes stock-in since the last count. */
function diffHint(item: Item, value: number): string {
  const sys = `hệ thống: ${formatQty(item.stock)}`;
  if (value === item.stock) return `${sys} · không đổi`;
  if (value < item.stock) return `${sys} → bán ~${formatQty(estimateSold(item.stock, 0, value))}`;
  return `${sys} → dư ${formatQty(value - item.stock)} so với hệ thống`;
}

export default function StockCount() {
  const navigate = useNavigate();
  const { data: items, loading, error } = useItems();
  const [weekly, setWeekly] = useState(false);
  const [draft, setDraft] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const today = dayKey();

  const list = useMemo(
    () =>
      items
        .filter((i) => !i.hidden && (weekly || i.countMode === "daily"))
        .sort((a, b) => a.group.localeCompare(b.group, "vi") || a.name.localeCompare(b.name, "vi")),
    [items, weekly],
  );
  const weeklyCount = items.filter((i) => !i.hidden && i.countMode === "weekly").length;
  const changed = list.filter((i) => draft[i.id] !== undefined && draft[i.id] !== i.stock).length;

  async function save() {
    setBusy(true);
    setSaveError(null);
    try {
      await applyCount(
        today,
        list.map((i) => ({ itemId: i.id, value: draft[i.id] ?? i.stock })),
      );
      navigate("/kho", { replace: true, state: { toast: `Đã lưu số đếm ${list.length} món` } });
    } catch {
      setSaveError("Chưa lưu được, kiểm tra mạng rồi bấm lưu lại");
      setBusy(false);
    }
  }

  const [, m, d] = today.split("-");
  return (
    <>
      <TopBar title={`Đếm kho · ${d}/${m}`} showBack />
      <div className="flex flex-col gap-3 px-4 pt-1 pb-24">
        {weeklyCount > 0 && (
          <label className="flex min-h-12 items-center justify-between gap-3 rounded-card bg-card px-4 shadow-card">
            <span className="text-body">Đếm cả món theo tuần ({weeklyCount})</span>
            <input type="checkbox" role="switch" className="size-6 accent-primary" checked={weekly} onChange={(e) => setWeekly(e.target.checked)} />
          </label>
        )}

        {error ? (
          <ErrorBox message="Không tải được kho. Kiểm tra mạng." onRetry={() => location.reload()} />
        ) : loading ? (
          <Skeleton rows={6} />
        ) : list.length === 0 ? (
          <EmptyState
            icon={PackageOpen}
            text="Chưa có món nào cần đếm hằng ngày"
            action={<Link to="/kho" className={btnPrimary}>Về Kho</Link>}
          />
        ) : (
          <ul aria-label="Danh sách đếm" className="flex flex-col divide-y divide-border rounded-card bg-card px-4 shadow-card">
            {list.map((item, i) => {
              const value = draft[item.id] ?? item.stock;
              const newGroup = i === 0 || list[i - 1]!.group !== item.group;
              return (
                <li key={item.id}>
                  {newGroup && <p className="pt-3 text-caption font-semibold text-muted-foreground uppercase">{item.group}</p>}
                  <Stepper
                    label={`${item.name} (${item.unit})`}
                    value={value}
                    onChange={(v) => setDraft((s) => ({ ...s, [item.id]: v }))}
                    hint={diffHint(item, value)}
                  />
                </li>
              );
            })}
          </ul>
        )}
        {saveError && <ErrorBox message={saveError} />}
      </div>

      {list.length > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 mx-auto max-w-[480px] border-t border-border bg-background px-4 py-3">
          <button type="button" className={`${btnPrimary} w-full`} disabled={busy} onClick={save}>
            <ClipboardCheck size={20} aria-hidden />
            {busy ? "Đang lưu…" : changed ? `Lưu số đếm (${changed} món đổi)` : "Lưu số đếm"}
          </button>
        </div>
      )}
    </>
  );
}
