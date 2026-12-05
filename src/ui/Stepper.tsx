import { Minus, Plus } from "lucide-react";
import { useId, useState } from "react";
import { parseQty } from "../lib/money";
import { formatQty } from "./format";

type Props = {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  hint?: string;
};

/** [−] value [+] with 48 px buttons; the value is also typeable ("1,5"). */
export function Stepper({ label, value, onChange, step = 1, min = 0, hint }: Props) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const set = (v: number) => onChange(Math.max(min, Math.round(v * 1000) / 1000));
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="min-w-0">
        <label htmlFor={id} className="block text-body font-medium">
          {label}
        </label>
        {hint && (
          <span id={`${id}-hint`} className="block text-caption text-muted-foreground">
            {hint}
          </span>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          aria-label={`Giảm ${label}`}
          onClick={() => set(value - step)}
          disabled={value <= min}
          className="grid size-12 place-items-center rounded-control border border-border bg-card active:bg-primary-soft disabled:opacity-40"
        >
          <Minus size={22} aria-hidden />
        </button>
        <input
          id={id}
          aria-describedby={hint ? `${id}-hint` : undefined}
          inputMode="decimal"
          value={draft ?? formatQty(value)}
          onFocus={(e) => {
            setDraft(formatQty(value));
            e.currentTarget.select();
          }}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            const v = draft === null ? null : parseQty(draft);
            if (v !== null) set(v);
            setDraft(null);
          }}
          className="h-12 w-16 rounded-control border border-border bg-card text-center text-section font-bold tabular"
        />
        <button
          type="button"
          aria-label={`Tăng ${label}`}
          onClick={() => set(value + step)}
          className="grid size-12 place-items-center rounded-control border border-border bg-card active:bg-primary-soft"
        >
          <Plus size={22} aria-hidden />
        </button>
      </div>
    </div>
  );
}
