import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

/**
 * Bottom sheet over the current screen. Closes on backdrop tap, the X button or Escape.
 * `overlay={false}` (3D cart, spec 8.8): no dimmed backdrop, at most 2/3 of the screen,
 * and the screen above stays tappable so the scene is still visible and usable.
 */
export function Sheet({ title, onClose, children, footer, overlay = true, tall = false }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; overlay?: boolean; /** With overlay={false}: room for a form (spec 8.9). */ tall?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className={`fixed inset-0 z-30 flex items-end justify-center ${overlay ? "" : "pointer-events-none"}`}>
      {overlay && <div className="absolute inset-0 bg-foreground/40" onClick={onClose} aria-hidden />}
      <div
        role="dialog"
        aria-modal={overlay}
        aria-label={title}
        className={`pointer-events-auto relative flex w-full max-w-[480px] flex-col rounded-t-card bg-card shadow-card ${overlay ? "max-h-[92dvh]" : `${tall ? "max-h-[88dvh]" : "max-h-[64dvh]"} shadow-[0_-6px_30px_rgb(0_0_0/0.35)]`}`}
      >
        <div className="flex items-center gap-2 border-b border-border px-4 py-2">
          <h2 className="flex-1 truncate text-section font-semibold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Đóng" className="grid size-11 place-items-center rounded-control active:bg-primary-soft">
            <X size={22} aria-hidden />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-3">{children}</div>
        {footer && <div className="border-t border-border px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </div>
  );
}
