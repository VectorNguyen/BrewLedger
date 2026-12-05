// Spec 8.7 voice flow, shared by the /noi screen and the 3D cart sheets (spec 8.8).
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { AlertTriangle, ClipboardList, HandCoins, Mic, MicOff, Package, Receipt, Wallet } from "lucide-react";
import { dayKey } from "../lib/dates";
import { formatMoney } from "../lib/money";
import type { VoiceAction, VoiceDraft } from "../lib/voice";
import { useDay, useDebtors } from "../data/repo";
import { useStockRows } from "../data/stockRows";
import { readVoice, toAudio } from "../data/voiceAi";
import { applyVoice } from "../data/voiceApply";
import { formatQty } from "./format";
import { MAX_SECONDS, useRecorder } from "./useRecorder";
import { Sheet } from "./Sheet";
import { Toast } from "./Toast";
import { btnPrimary, btnSecondary } from "./States";

export type VoicePhase =
  | { kind: "idle" }
  | { kind: "thinking" }
  | { kind: "confirm"; id: string; draft: VoiceDraft }
  | { kind: "saving"; id: string; draft: VoiceDraft }
  | { kind: "error"; message: string };

/**
 * Recorder + AI + confirm card + save. Render `alerts` near the mic and `overlay` once
 * at the end of the screen; `toggle` is the mic button's onClick.
 */
export function useVoiceCapture() {
  const today = dayKey();
  const day = useDay(today);
  const stock = useStockRows();
  const debtors = useDebtors();
  const [phase, setPhase] = useState<VoicePhase>({ kind: "idle" });
  const [toast, setToast] = useState<{ n: number; text: string } | null>(null);

  const onAudio = useCallback(
    async (blob: Blob) => {
      setPhase({ kind: "thinking" });
      try {
        const draft = await readVoice(await toAudio(blob), stock.items, stock.settings.expenseTypes, debtors.data);
        if (!draft.actions.length) {
          return setPhase({ kind: "error", message: draft.problems[0] ?? "Chưa nghe rõ, mẹ nói lại nhé." });
        }
        setPhase({ kind: "confirm", id: crypto.randomUUID(), draft });
      } catch (e) {
        const m = e instanceof Error ? e.message : "";
        setPhase({ kind: "error", message: /timeout/i.test(m) ? "Mạng chậm quá, mẹ nói lại nhé." : "Chưa nghe rõ, mẹ nói lại nhé." });
      }
    },
    [stock.items, stock.settings.expenseTypes, debtors.data],
  );
  const rec = useRecorder(onAudio);

  async function save() {
    if (phase.kind !== "confirm") return;
    setPhase({ kind: "saving", id: phase.id, draft: phase.draft });
    try {
      await applyVoice(phase.id, today, phase.draft.actions);
      setPhase({ kind: "idle" });
      setToast((x) => ({ n: (x?.n ?? 0) + 1, text: "Đã lưu" }));
    } catch {
      setPhase({ kind: "confirm", id: phase.id, draft: phase.draft });
      setToast((x) => ({ n: (x?.n ?? 0) + 1, text: "Chưa lưu được, kiểm tra mạng rồi bấm lại" }));
    }
  }

  const recording = rec.state === "recording";
  const busy = phase.kind === "thinking" || phase.kind === "saving";
  const ready = !stock.loading && !debtors.loading;
  const disabled = busy || !ready || rec.state === "unsupported";
  const toggle = () => (recording ? rec.stop() : (setPhase({ kind: "idle" }), void rec.start()));

  const status = recording
    ? `Đang nghe… ${rec.seconds}s / ${MAX_SECONDS}s · bấm để dừng`
    : phase.kind === "thinking"
      ? "Đang hiểu mẹ nói gì…"
      : phase.kind === "saving"
        ? "Đang lưu…"
        : !ready
          ? "Đang tải…"
          : "Bấm nút rồi nói";

  const alerts: ReactNode = (
    <>
      {rec.state === "denied" && (
        <p role="alert" className="flex items-start gap-2 rounded-card bg-danger-soft p-3 text-body text-danger">
          <MicOff size={22} className="shrink-0" aria-hidden />
          Chưa được dùng micro. Mở Cài đặt iPhone → Safari → Micro → chọn Cho phép, rồi mở lại app.
        </p>
      )}
      {rec.state === "unsupported" && (
        <p role="alert" className="rounded-card bg-danger-soft p-3 text-body text-danger">Trình duyệt này chưa ghi âm được. Mở bằng Safari trên iPhone nhé.</p>
      )}
      {phase.kind === "error" && (
        <p role="alert" className="flex items-start gap-2 rounded-card bg-warning-soft p-3 text-body text-warning">
          <AlertTriangle size={22} className="shrink-0" aria-hidden /> {phase.message}
        </p>
      )}
    </>
  );

  const overlay: ReactNode = (
    <>
      {(phase.kind === "confirm" || phase.kind === "saving") && (
        <Confirm
          draft={phase.draft}
          cash={day.data.cash}
          transfer={day.data.transfer}
          saving={phase.kind === "saving"}
          onSave={save}
          onRetry={() => {
            setPhase({ kind: "idle" });
            void rec.start();
          }}
          onCancel={() => setPhase({ kind: "idle" })}
        />
      )}
      {toast && <Toast key={toast.n} message={toast.text} />}
    </>
  );

  return { rec, phase, recording, busy, ready, disabled, toggle, status, alerts, overlay };
}

function Confirm({ draft, cash, transfer, saving, onSave, onRetry, onCancel }: { draft: VoiceDraft; cash: number; transfer: number; saving: boolean; onSave: () => void; onRetry: () => void; onCancel: () => void }) {
  const rows = useMemo(() => draft.actions.flatMap((a) => describe(a, cash, transfer)), [draft.actions, cash, transfer]);
  return (
    <Sheet
      title="Mẹ xem lại giúp con"
      onClose={onCancel}
      footer={
        <div className="flex flex-col gap-2">
          <button type="button" className={`${btnPrimary} h-14 w-full text-section`} disabled={saving} onClick={onSave}>
            {saving ? "Đang lưu…" : "Đúng rồi, lưu"}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={btnSecondary} disabled={saving} onClick={onRetry}>
              <Mic size={20} aria-hidden /> Nói lại
            </button>
            <button type="button" className={btnSecondary} disabled={saving} onClick={onCancel}>
              Huỷ
            </button>
          </div>
        </div>
      }
    >
      {draft.heard && <p className="mb-3 rounded-control bg-background p-3 text-body italic text-muted-foreground">“{draft.heard}”</p>}
      <ul aria-label="Sẽ lưu" className="flex flex-col divide-y divide-border">
        {rows.map((r, i) => (
          <li key={i} className="flex min-h-12 items-start gap-3 py-2">
            <r.icon size={22} className="mt-0.5 shrink-0 text-primary" aria-hidden />
            <span className="min-w-0 flex-1 text-body">
              {r.text}
              {r.sub && <span className="block text-caption text-muted-foreground">{r.sub}</span>}
            </span>
          </li>
        ))}
      </ul>
      {draft.problems.map((p) => (
        <p key={p} role="note" className="mt-2 flex items-start gap-2 rounded-control bg-warning-soft p-2 text-caption text-warning">
          <AlertTriangle size={16} className="shrink-0" aria-hidden /> {p}
        </p>
      ))}
    </Sheet>
  );
}

type Row = { icon: typeof Wallet; text: string; sub?: string };

function describe(a: VoiceAction, cash: number, transfer: number): Row[] {
  switch (a.kind) {
    case "money":
      return [
        ...(a.cash !== undefined ? [{ icon: Wallet, text: `Tiền mặt hôm nay: ${formatMoney(a.cash)}`, sub: cash ? `thay số cũ ${formatMoney(cash)}` : undefined }] : []),
        ...(a.transfer !== undefined ? [{ icon: Wallet, text: `Chuyển khoản hôm nay: ${formatMoney(a.transfer)}`, sub: transfer ? `thay số cũ ${formatMoney(transfer)}` : undefined }] : []),
      ];
    case "expense":
      return [{ icon: Receipt, text: `Chi ${a.note ? `${a.note}: ` : ""}${formatMoney(a.amount)}`, sub: a.type }];
    case "stockIn":
      return [
        { icon: Package, text: `Nhập hàng${a.total ? `, tổng ${formatMoney(a.total)}` : ""}`, sub: a.total ? undefined : "chưa nói tổng tiền, không ghi khoản chi" },
        ...a.lines.map((l) => ({ icon: Package, text: `${l.name}: ${l.label}` })),
      ];
    case "count":
      return a.counts.map((c) => ({ icon: ClipboardList, text: `Đếm kho: ${c.name} còn ${formatQty(c.value)} ${c.unit}` }));
    case "debt":
      return [
        {
          icon: HandCoins,
          text: a.debt === "sale" ? `${a.name} mua thiếu ${formatMoney(a.amount)}` : `${a.name} trả nợ ${formatMoney(a.amount)}`,
          sub: [a.items, a.debt === "pay" ? (a.method === "transfer" ? "chuyển khoản" : "tiền mặt") : undefined, a.debtorId ? undefined : "người mới trong sổ nợ"].filter(Boolean).join(" · ") || undefined,
        },
      ];
  }
}
