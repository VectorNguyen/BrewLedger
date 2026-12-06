import { Link, useLocation } from "react-router";
import { Camera, ImageUp, Loader2, Plus, ReceiptText } from "lucide-react";
import { formatMoney } from "../lib/money";
import { usePurchases } from "../data/repo";
import { useReceiptCapture } from "../ui/useReceiptCapture";
import { TopBar } from "../ui/TopBar";
import { Toast } from "../ui/Toast";
import { EmptyState, ErrorBox, Skeleton, btnPrimary, btnSecondary } from "../ui/States";

/** Tab Nhập hàng (spec 8.1): photo → AI → review. The photo is never stored (AC-10). */
export default function Purchase() {
  const toast = (useLocation().state as { toast?: string } | null)?.toast;
  const purchases = usePurchases(10);
  const { phase, onFile, retry, busy, listReady } = useReceiptCapture();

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
              <button type="button" className={btnSecondary} disabled={!phase.canRetry} onClick={retry}>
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
        className="fixed right-[max(1rem,calc(50%-240px+1rem))] bottom-[calc(1.5rem+env(safe-area-inset-bottom))] z-20 grid size-14 place-items-center rounded-full bg-coal text-gold-soft ring-1 ring-gold/70 shadow-lg active:opacity-90"
      >
        <Plus size={28} aria-hidden />
      </Link>
      {toast && <Toast message={toast} />}
    </>
  );
}
