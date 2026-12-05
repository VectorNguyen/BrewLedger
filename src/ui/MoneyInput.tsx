import { useId } from "react";
import { parseMoney } from "../lib/money";

const group = new Intl.NumberFormat("vi-VN");

type Props = { label: string; value: number; onChange: (v: number) => void; big?: boolean; autoFocus?: boolean };

/** Numeric keypad on iOS, thousands separators while typing, pasting "1.650.000 đ" or "50k" works. */
export function MoneyInput({ label, value, onChange, big = false, autoFocus }: Props) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-caption font-medium text-muted-foreground">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          autoFocus={autoFocus}
          placeholder="0"
          value={value ? group.format(value) : ""}
          onChange={(e) => {
            const raw = e.target.value;
            const n = parseMoney(raw) ?? Number(raw.replace(/\D/g, "") || 0);
            onChange(Number.isSafeInteger(n) ? n : value);
          }}
          className={`w-full rounded-control border border-border bg-card pr-9 pl-3 font-bold tabular ${big ? "h-16 text-big" : "h-12 text-section"}`}
        />
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-section text-muted-foreground">đ</span>
      </div>
    </div>
  );
}
