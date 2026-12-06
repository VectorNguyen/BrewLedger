import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Check, CloudOff, EyeOff, Loader2, Pencil, Plus, X } from "lucide-react";
import { normalizeName } from "../lib/match";
import { PURCHASE_EXPENSE, type Settings as S } from "../lib/types";
import { bulkScaleGroup, renameGroup, saveSettings, useItems, useSettings } from "../data/repo";
import { TopBar } from "../ui/TopBar";
import { Stepper } from "../ui/Stepper";
import { Sheet } from "../ui/Sheet";
import { ErrorBox, Skeleton, btnPrimary, btnSecondary } from "../ui/States";
import { formatQty } from "../ui/format";

const FACTORS = [0.5, 0.8, 1.2, 1.5, 2, 3];
type SaveState = "idle" | "saving" | "saved" | "error";

/** Cài đặt (spec 8.5 v2, AC-21). Every change saves by itself; no Save button. */
export default function Settings() {
  const settings = useSettings();
  const items = useItems();
  const [edits, setEdits] = useState<Partial<S>>({});
  const [save, setSave] = useState<SaveState>("idle");
  const pending = useRef<Partial<S>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    const patch = pending.current;
    if (!Object.keys(patch).length) return;
    pending.current = {};
    setSave("saving");
    try {
      await saveSettings(patch);
      setSave("saved");
    } catch {
      pending.current = { ...patch, ...pending.current };
      setSave("error");
    }
  }, []);
  useEffect(() => () => void flush(), [flush]);

  const change = (patch: Partial<S>, delay = 500) => {
    setEdits((e) => ({ ...e, ...patch }));
    pending.current = { ...pending.current, ...patch };
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), delay);
  };

  const s: S = { ...settings.data, ...edits };
  const clamp = (v: number, lo: number, hi: number, int = true) => Math.min(hi, Math.max(lo, int ? Math.round(v) : Math.round(v * 10) / 10));

  return (
    <>
      <TopBar title="Cài đặt" showBack showSettings={false} />
      <div className="flex flex-col gap-4 px-4 pt-1 pb-6">
        <p className="flex min-h-6 items-center justify-end gap-1 text-caption text-muted-foreground" aria-live="polite">
          {save === "saving" && <><Loader2 size={14} className="animate-spin" aria-hidden /> Đang lưu…</>}
          {save === "saved" && <><Check size={14} className="text-success" aria-hidden /> Đã lưu</>}
          {save === "error" && (
            <button type="button" className="flex min-h-11 items-center gap-1 text-danger" onClick={() => void flush()}>
              <CloudOff size={14} aria-hidden /> Chưa lưu được · Thử lại
            </button>
          )}
        </p>

        {settings.error ? (
          <ErrorBox message="Không tải được cài đặt. Kiểm tra mạng." onRetry={() => location.reload()} />
        ) : settings.loading ? (
          <Skeleton rows={4} />
        ) : (
          <>
            <Card title="Ngưỡng cảnh báo">
              <Stepper
                label="Hệ số mức cam"
                value={s.orangeFactor}
                step={0.1}
                min={1}
                onChange={(v) => change({ orangeFactor: clamp(v, 1, 5, false) })}
                hint={`Món không đặt mức cam riêng: cam khi còn ≤ đỏ × ${formatQty(s.orangeFactor)}`}
              />
              <Toggle label="Báo khi chỉ còn đủ bán vài ngày" checked={s.daysLeftOn} onChange={(daysLeftOn) => change({ daysLeftOn }, 0)} />
              {s.daysLeftOn && (
                <Stepper label="Số ngày" value={s.daysLeft} min={1} onChange={(v) => change({ daysLeft: clamp(v, 1, 14) })} hint={`Cam khi ước tính còn đủ ≤ ${s.daysLeft} ngày`} />
              )}
              <Stepper
                label="Tính trung bình bán trên"
                value={s.avgWindow}
                min={3}
                onChange={(v) => change({ avgWindow: clamp(v, 3, 60) })}
                hint={`${s.avgWindow} ngày gần nhất (cần ít nhất 2 lần đếm)`}
              />
              <Toggle label="Cảnh báo lệch doanh thu" checked={s.deviationOn} onChange={(deviationOn) => change({ deviationOn }, 0)} />
              {s.deviationOn && (
                <Stepper
                  label="Mức lệch (%)"
                  value={s.deviationPct}
                  min={1}
                  onChange={(v) => change({ deviationPct: clamp(v, 1, 100) })}
                  hint="Doanh thu ước tính từ đếm kho so với tiền thu thực tế"
                />
              )}
            </Card>

            <GroupScale groups={[...new Set([...s.groups, ...items.data.map((i) => i.group)])]} items={items.data} />

            <ListEditor
              title="Nhóm món"
              values={s.groups}
              locked={[]}
              counts={Object.fromEntries(s.groups.map((g) => [g, items.data.filter((i) => i.group === g && !i.hidden).length]))}
              onChange={(groups) => change({ groups }, 0)}
              onRename={async (from, to) => {
                setEdits((e) => ({ ...e, groups: s.groups.map((g) => (g === from ? to : g)) }));
                await renameGroup(from, to);
              }}
              hideNote="Ẩn nhóm khỏi danh sách chọn. Món trong nhóm vẫn giữ nguyên."
            />
            <ListEditor
              title="Loại chi"
              values={s.expenseTypes}
              locked={[PURCHASE_EXPENSE]}
              onChange={(expenseTypes) => change({ expenseTypes }, 0)}
              hideNote="Ẩn loại chi khỏi danh sách chọn. Khoản chi cũ vẫn giữ tên cũ."
            />

            <p className="text-center text-caption text-muted-foreground">Sổ Quán 007 · quán Cà Phê 007 · dữ liệu lưu trên Firebase</p>
          </>
        )}
      </div>
    </>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-card bg-card px-4 py-3 shadow-card">
      <h2 className="mb-1 text-section font-semibold">{title}</h2>
      <div className="flex flex-col divide-y divide-border">{children}</div>
    </section>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-12 items-center justify-between gap-3 py-2">
      <span className="text-body">{label}</span>
      <input type="checkbox" role="switch" className="size-6 accent-primary" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

/** "Ngưỡng theo nhóm": multiply red/orange of every item in a group (hot season ×2). */
function GroupScale({ groups, items }: { groups: string[]; items: { group: string; name: string; red: number; hidden: boolean }[] }) {
  const [group, setGroup] = useState(groups.find((g) => g === "Trái cây") ?? groups[0] ?? "");
  const [factor, setFactor] = useState(2);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const inGroup = items.filter((i) => i.group === group && !i.hidden);
  const sample = inGroup[0];
  return (
    <Card title="Ngưỡng theo nhóm">
      <div className="flex flex-col gap-3 py-2">
        <p className="text-caption text-muted-foreground">Ví dụ mùa nắng: cả nhóm Trái cây ×2. Nhân mức đỏ và mức cam riêng của mọi món trong nhóm.</p>
        <label className="block">
          <span className="mb-1 block text-caption font-medium text-muted-foreground">Nhóm</span>
          <select aria-label="Nhóm cần đổi ngưỡng" value={group} onChange={(e) => { setGroup(e.target.value); setMsg(null); }} className="h-12 w-full rounded-control border border-border bg-card px-3">
            {groups.map((g) => <option key={g}>{g}</option>)}
          </select>
        </label>
        <div role="group" aria-label="Hệ số" className="grid grid-cols-6 gap-1">
          {FACTORS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={factor === f}
              onClick={() => { setFactor(f); setMsg(null); }}
              className="h-11 rounded-control border border-border text-caption font-semibold aria-pressed:border-gold aria-pressed:bg-coal aria-pressed:text-gold-soft"
            >
              ×{formatQty(f)}
            </button>
          ))}
        </div>
        {sample && (
          <p className="text-caption text-muted-foreground">
            {inGroup.length} món · ví dụ {sample.name}: đỏ {formatQty(sample.red)} → {formatQty(Math.ceil(Math.round(sample.red * factor * 1000) / 100) / 10)}
          </p>
        )}
        {msg && <p role={msg.ok ? "status" : "alert"} className={`text-caption ${msg.ok ? "text-success" : "text-danger"}`}>{msg.text}</p>}
        <button
          type="button"
          className={btnSecondary}
          disabled={busy || inGroup.length === 0}
          onClick={async () => {
            setBusy(true);
            try {
              const n = await bulkScaleGroup(group, factor);
              setMsg({ ok: true, text: `Đã đổi ngưỡng ${n} món nhóm ${group} ×${formatQty(factor)}` });
            } catch {
              setMsg({ ok: false, text: "Chưa áp dụng được, thử lại" });
            }
            setBusy(false);
          }}
        >
          Áp dụng cho nhóm {group}
        </button>
      </div>
    </Card>
  );
}

/** Add / rename / hide entries of a category list. */
function ListEditor({
  title,
  values,
  locked,
  counts,
  onChange,
  onRename,
  hideNote,
}: {
  title: string;
  values: string[];
  locked: string[];
  counts?: Record<string, number>;
  onChange: (v: string[]) => void;
  onRename?: (from: string, to: string) => Promise<void>;
  hideNote: string;
}) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const exists = (v: string, except?: string) => values.some((x) => x !== except && normalizeName(x) === normalizeName(v));

  const add = () => {
    const v = draft.trim();
    if (!v) return;
    if (exists(v)) return setError(`“${v}” đã có`);
    onChange([...values, v]);
    setDraft("");
    setError(null);
  };

  return (
    <Card title={title}>
      <ul aria-label={title} className="flex flex-col divide-y divide-border">
        {values.map((v) => (
          <li key={v} className="flex min-h-12 items-center gap-2">
            <span className="min-w-0 flex-1 truncate">
              {v}
              {counts?.[v] !== undefined && <span className="ml-1 text-caption text-muted-foreground">· {counts[v]} món</span>}
              {locked.includes(v) && <span className="ml-1 text-caption text-muted-foreground">· tự tạo từ hoá đơn</span>}
            </span>
            {!locked.includes(v) && (
              <>
                <button type="button" aria-label={`Đổi tên ${v}`} onClick={() => setEditing(v)} className="grid size-11 place-items-center rounded-control text-muted-foreground active:bg-primary-soft">
                  <Pencil size={18} aria-hidden />
                </button>
                <button type="button" aria-label={`Ẩn ${v}`} title={hideNote} onClick={() => onChange(values.filter((x) => x !== v))} className="grid size-11 place-items-center rounded-control text-muted-foreground active:bg-primary-soft">
                  <EyeOff size={18} aria-hidden />
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2 py-3">
        <div className="flex gap-2">
          <input
            aria-label={`Thêm ${title.toLowerCase()}`}
            value={draft}
            maxLength={40}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
            placeholder={`Thêm ${title.toLowerCase()}…`}
            className="h-12 min-w-0 flex-1 rounded-control border border-border bg-card px-3"
          />
          <button type="button" aria-label={`Thêm vào ${title}`} onClick={add} className="grid size-12 shrink-0 place-items-center rounded-control bg-coal text-gold-soft ring-1 ring-gold/70">
            <Plus size={22} aria-hidden />
          </button>
        </div>
        {error && <p role="alert" className="text-caption text-danger">{error}</p>}
        <p className="text-caption text-muted-foreground">{hideNote}</p>
      </div>
      {editing && (
        <RenameSheet
          from={editing}
          exists={(v) => exists(v, editing)}
          onClose={() => setEditing(null)}
          onSave={async (to) => {
            if (onRename) await onRename(editing, to);
            else onChange(values.map((x) => (x === editing ? to : x)));
            setEditing(null);
          }}
        />
      )}
    </Card>
  );
}

function RenameSheet({ from, exists, onSave, onClose }: { from: string; exists: (v: string) => boolean; onSave: (to: string) => Promise<void>; onClose: () => void }) {
  const [v, setV] = useState(from);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Sheet
      title={`Đổi tên “${from}”`}
      onClose={onClose}
      footer={
        <div className="flex gap-2">
          <button type="button" className={btnSecondary} onClick={onClose}><X size={20} aria-hidden /> Huỷ</button>
          <button
            type="button"
            className={`${btnPrimary} flex-1`}
            disabled={busy}
            onClick={async () => {
              const to = v.trim();
              if (!to) return setError("Tên không được trống");
              if (to === from) return onClose();
              if (exists(to)) return setError(`“${to}” đã có`);
              setBusy(true);
              try {
                await onSave(to);
              } catch {
                setError("Chưa đổi được, thử lại");
                setBusy(false);
              }
            }}
          >
            Lưu
          </button>
        </div>
      }
    >
      {error && <ErrorBox message={error} />}
      <label className="mt-2 block">
        <span className="mb-1 block text-caption font-medium text-muted-foreground">Tên mới</span>
        <input value={v} maxLength={40} onChange={(e) => setV(e.target.value)} className="h-12 w-full rounded-control border border-border bg-card px-3" autoFocus />
      </label>
    </Sheet>
  );
}
