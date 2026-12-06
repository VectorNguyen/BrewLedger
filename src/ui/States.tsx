import { AlertCircle, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function EmptyState({ icon: Icon, text, action }: { icon: LucideIcon; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card bg-card p-8 text-center shadow-card">
      <Icon size={36} className="text-muted-foreground" aria-hidden />
      <p className="text-body text-muted-foreground">{text}</p>
      {action}
    </div>
  );
}

export function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Đang tải" className="flex flex-col gap-2">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-[76px] animate-pulse rounded-card bg-border/70" />
      ))}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2 rounded-card bg-danger-soft p-4 text-danger">
      <p className="flex items-center gap-2 font-medium">
        <AlertCircle size={20} aria-hidden /> {message}
      </p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="h-11 rounded-control bg-card px-4 font-semibold text-danger">
          Thử lại
        </button>
      )}
    </div>
  );
}

export const btnPrimary =
  "inline-flex h-12 items-center justify-center gap-2 rounded-control bg-coal px-5 font-semibold text-gold-soft ring-1 ring-gold/70 active:opacity-90 disabled:opacity-50";
export const btnSecondary =
  "inline-flex h-12 items-center justify-center gap-2 rounded-control border border-gold/60 bg-card px-5 font-semibold text-foreground active:bg-primary-soft disabled:opacity-50";
