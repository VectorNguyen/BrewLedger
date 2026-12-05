import { AlertCircle, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { Status } from "../lib/stock";

const LOOK: Record<Status, { label: string; className: string; Icon: typeof AlertCircle }> = {
  red: { label: "Sắp hết", className: "bg-danger-soft text-danger", Icon: AlertCircle },
  orange: { label: "Nên nhập", className: "bg-warning-soft text-warning", Icon: AlertTriangle },
  ok: { label: "Đủ", className: "bg-success/10 text-success", Icon: CheckCircle2 },
};

/** Status is never colour-only: icon + word (design-system.md). */
export function StatusChip({ status }: { status: Status }) {
  const { label, className, Icon } = LOOK[status];
  return (
    <span
      data-status={status}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-caption font-semibold ${className}`}
    >
      <Icon size={16} aria-hidden />
      {label}
    </span>
  );
}
