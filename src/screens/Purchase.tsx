import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Camera, ImageUp, Loader2, Plus, ReceiptText } from "lucide-react";
import { formatMoney } from "../lib/money";
import { useItems, usePurchases, useSettings } from "../data/repo";
import { downscale, readReceipt, type InlineImage } from "../data/receiptAi";
import { TopBar } from "../ui/TopBar";
import { Toast } from "../ui/Toast";
import { EmptyState, ErrorBox, Skeleton, btnPrimary, btnSecondary } from "../ui/States";

type Phase = { kind: "idle" } | { kind: "reading" } | { kind: "error"; message: string; canRetry: boolean };

function errorText(e: unknown): string {
  const m = e instanceof Error ? e.message : "";
  if (/timeout|deadline/i.test(m)) return "Đọc lâu quá (mạng yếu?).";
  if (/app.?check|permission|403|unauth/i.test(m)) return "Ứng dụng chưa được phép gọi AI.";
  if (/quota|429|exhausted/i.test(m)) return "AI đang quá tải hoặc hết lượt miễn phí hôm nay.";
  if (/JSON/i.test(m)) return "AI trả kết quả không đọc được.";
  return "Ảnh mờ hoặc không phải hoá đơn?";
}

/** Tab Nhập hàng (spec 8.1): photo → AI → review. The photo is never stored (AC-10). */
export default function Purchase() {
  const navigate = useNavigate();
  const toast = (useLocation().state as { toast?: string } | null)?.toast;
  const items = useItems();
  const settings = useSettings();
  const purchases = usePurchases(10);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const lastImg = useRef<InlineImage | null>(null);

  async function read(img: InlineImage) {
    setPhase({ kind: "reading" });
    try {
      const draft = await readReceipt(img, items.data, settings.data.groups);
      lastImg.current = null; // drop the photo as soon as it has been read
      if (!draft.lines.length) throw new Error("no lines");
      navigate("/nhap/soat", { state: { draft } });
    } catch (e) {
      setPhase({ kind: "error", message: errorText(e), canRetry: true });
    }
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setPhase({ kind: "reading" });
    try {
      lastImg.current = await downscale(file);
    } catch {
      return setPhase({ kind: "error", message: "Không mở được ảnh này.", canRetry: false });
    }
    await read(lastImg.current);
  }

  const busy = phase.kind === "reading";
  // The AI needs the item list to match lines; wait for it instead of sending an empty list.
  const listReady = !items.loading && !settings.loading;
  return (
    <>
      <TopBar title="Nhập hàng" />
      <div className="flex flex-col gap-4 px-4 pt-1 pb-24">
        <section className="flex flex-col items-center gap-3 rounded-card bg-card p-5 text-center shadow-card">
          {busy ? (
            <div role="status" className="flex flex-col items-center gap-2 py-6">
              <Loader2 size={40} className="animate-spin text-primary" aria-hidden />
              <p className="text-section font-semibold">Đang đọc hoá đơn…</p>
              <p className="text-caption text-muted-foreground">Thường mất 5–15 giây</p>
            </div>
          ) : (
            <>
              <label className={`${btnPrimary} h-16 w-full cursor-pointer text-section has-disabled:cursor-wait has-disabled:opacity-50`}>
                <Camera size={26} aria-hidden /> Chụp hoá đơn
                <input type="file" accept="image/*" capture="environment" className="sr-only" aria-label="Chụp hoá đơn" disabled={!listReady} onChange={(e) => onFile(e.target.files?.[0])} />
              </label>
              <label className={`${btnSecondary} w-full cursor-pointer has-disabled:cursor-wait has-disabled:opacity-50`}>
                <ImageUp size={20} aria-hidden /> Chọn ảnh có sẵn
                <input type="file" accept="image/*" className="sr-only" aria-label="Chọn ảnh có sẵn" disabled={!listReady} onChange={(e) => onFile(e.target.files?.[0])} />
              </label>
              <p className="text-caption text-muted-foreground">{listReady ? "Ảnh chỉ dùng để đọc, không lưu lại." : "Đang tải danh sách món…"}</p>
            </>
          )}
        </section>

        {phase.kind === "error" && (
          <div role="alert" className="flex flex-col gap-3 rounded-card bg-danger-soft p-4">
            <p className="font-semibold text-danger">Chưa đọc được hoá đơn</p>
            <p className="text-body text-foreground">{phase.message} Thử lại, hoặc nhập tay các dòng hàng.</p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className={btnSecondary} disabled={!phase.canRetry} onClick={() => lastImg.current && read(lastImg.current)}>
                Thử lại
              </button>
              <Link to="/nhap/tay" className={btnPrimary}>Nhập tay</Link>
            </div>
          </div>
        )}

        <section>
          <h2 className="mb-2 text-section font-semibold">Lần nhập gần đây</h2>
          {purchases.error ? (
            <ErrorBox message="Không tải được lịch sử nhập hàng." />
          ) : purchases.loading ? (
            <Skeleton rows={3} />
          ) : purchases.data.length === 0 ? (
            <EmptyState icon={ReceiptText} text="Chưa có lần nhập nào." />
          ) : (
            <ul aria-label="Lần nhập gần đây" className="flex flex-col gap-2">
              {purchases.data.map((p) => {
                const day = String(p.day ?? "");
                const lines = Array.isArray(p.lines) ? p.lines.length : 0;
                return (
                  <li key={String(p.id)} className="flex items-center gap-3 rounded-card bg-card p-3 shadow-card">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{(p.supplier as string) || "Không ghi nơi mua"}</span>
                      <span className="block text-caption text-muted-foreground">
                        {day.slice(8)}/{day.slice(5, 7)} · {lines} dòng ·{" "}
                        <span className="rounded-full bg-primary-soft px-2 text-primary">{p.source === "manual" ? "Nhập tay" : p.source === "voice" ? "Bằng giọng nói" : "Từ ảnh"}</span>
                      </span>
                    </span>
                    <b className="tabular">{formatMoney(Number(p.total ?? 0))}</b>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
      <Link
        to="/nhap/tay"
        aria-label="Nhập hàng không hoá đơn"
        title="Nhập hàng không hoá đơn"
        className="fixed right-[max(1rem,calc(50%-240px+1rem))] bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 grid size-14 place-items-center rounded-full bg-primary text-on-primary shadow-lg active:opacity-90"
      >
        <Plus size={28} aria-hidden />
      </Link>
      {toast && <Toast message={toast} />}
    </>
  );
}
