import { useMemo, useState } from "react";
import { UserPlus } from "lucide-react";
import { addDays, dayKey } from "../lib/dates";
import { formatMoney } from "../lib/money";
import { normalizeName } from "../lib/match";
import type { Debtor } from "../lib/types";
import { addDebt } from "../data/repo";
import { Sheet } from "../ui/Sheet";
import { MoneyInput } from "../ui/MoneyInput";
import { ErrorBox, btnPrimary } from "../ui/States";

type Props = {
  kind: "sale" | "pay";
  debtors: Debtor[];
  /** Preselected person (from the detail screen). */
  debtor?: Debtor;
  onClose: () => void;
  onSaved?: (debtorId: string) => void;
};

const field = "h-12 w-full rounded-control border border-border bg-card px-3 text-body";
const labelCls = "mb-1 block text-caption font-medium text-muted-foreground";

/** Ghi bán thiếu / Trả tiền (spec 8.6). One idempotency id per opened sheet, so a double tap records once. */
export function DebtSheet({ kind, debtors, debtor, onClose, onSaved }: Props) {
  const today = dayKey();
  const [id] = useState(() => crypto.randomUUID());
  const [name, setName] = useState(debtor?.name ?? "");
  const [picked, setPicked] = useState<Debtor | undefined>(debtor);
  const [items, setItems] = useState("");
  const [amount, setAmount] = useState(kind === "pay" ? Math.max(0, debtor?.balance ?? 0) : 0);
  const [method, setMethod] = useState<"cash" | "transfer">("cash");
  const [day, setDay] = useState(today);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const needle = normalizeName(name);
  const exact = debtors.find((d) => normalizeName(d.name) === needle);
  const suggestions = useMemo(
    () => (needle && !picked ? debtors.filter((d) => normalizeName(d.name).includes(needle)).slice(0, 5) : []),
    [debtors, needle, picked],
  );
  const person = picked ?? exact;

  async function submit() {
    setError(null);
    if (!person && !name.trim()) return setError("Nhập tên người mua thiếu");
    if (!(amount > 0)) return setError("Nhập số tiền");
    setBusy(true);
    try {
      const res = await addDebt({
        id,
        ...(person ? { debtorId: person.id } : { newDebtor: { name: name.trim() } }),
        kind,
        amount,
        day,
        items: kind === "sale" ? items : undefined,
        method: kind === "pay" ? method : undefined,
      });
      onSaved?.(res.debtorId);
      onClose();
    } catch {
      setError("Chưa lưu được, kiểm tra mạng rồi bấm lưu lại");
      setBusy(false);
    }
  }

  const title = kind === "sale" ? "Ghi bán thiếu" : `Trả tiền${debtor ? `: ${debtor.name}` : ""}`;
  return (
    <Sheet
      title={title}
      onClose={onClose}
      footer={
        <button type="button" className={`${btnPrimary} w-full`} disabled={busy} onClick={submit}>
          {busy ? "Đang lưu…" : "Lưu"}
        </button>
      }
    >
      <div className="flex flex-col gap-4">
        {error && <ErrorBox message={error} />}

        {!debtor && (
          <div>
            <label htmlFor="debt-name" className={labelCls}>Người mua thiếu</label>
            <input
              id="debt-name"
              className={field}
              value={name}
              maxLength={60}
              autoComplete="off"
              placeholder="Ví dụ: Chú Ba xe ôm"
              onChange={(e) => {
                setName(e.target.value);
                setPicked(undefined);
              }}
            />
            {suggestions.length > 0 && !exact && (
              <ul aria-label="Gợi ý người" className="mt-1 flex flex-col rounded-control border border-border">
                {suggestions.map((d) => (
                  <li key={d.id}>
                    <button
                      type="button"
                      className="flex min-h-11 w-full items-center justify-between px-3 text-left active:bg-primary-soft"
                      onClick={() => {
                        setPicked(d);
                        setName(d.name);
                      }}
                    >
                      <span>{d.name}</span>
                      <span className="text-caption text-muted-foreground tabular">đang nợ {formatMoney(d.balance)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {name.trim() && !person && (
              <p className="mt-1 flex items-center gap-1 text-caption text-muted-foreground">
                <UserPlus size={16} aria-hidden /> Người mới, sẽ được thêm vào sổ nợ
              </p>
            )}
            {person && !debtor && (
              <p className="mt-1 text-caption text-muted-foreground">Đang nợ {formatMoney(person.balance)}</p>
            )}
          </div>
        )}

        {kind === "sale" && (
          <div>
            <label htmlFor="debt-items" className={labelCls}>Mua gì (tuỳ chọn)</label>
            <input id="debt-items" className={field} value={items} maxLength={200} onChange={(e) => setItems(e.target.value)} placeholder="2 cà phê sữa, 1 bánh bao" />
          </div>
        )}

        <MoneyInput big label={kind === "sale" ? "Số tiền thiếu" : "Số tiền trả"} value={amount} onChange={setAmount} />
        {kind === "pay" && debtor && amount > 0 && amount < debtor.balance && (
          <p className="-mt-2 text-caption text-muted-foreground">Trả một phần, còn nợ {formatMoney(debtor.balance - amount)}</p>
        )}

        {kind === "pay" && (
          <fieldset className="grid grid-cols-2 gap-2">
            <legend className={labelCls}>Trả bằng</legend>
            {(
              [
                ["cash", "Tiền mặt"],
                ["transfer", "Chuyển khoản"],
              ] as const
            ).map(([v, label]) => (
              <label key={v} className="flex h-12 items-center justify-center gap-2 rounded-control border border-border has-checked:border-primary has-checked:bg-primary-soft has-checked:text-primary">
                <input type="radio" name="method" value={v} checked={method === v} onChange={() => setMethod(v)} className="sr-only" />
                {label}
              </label>
            ))}
          </fieldset>
        )}

        <div>
          <span className={labelCls}>Ngày</span>
          <div className="grid grid-cols-2 gap-2">
            {[today, addDays(today, -1)].map((d, i) => (
              <button
                key={d}
                type="button"
                aria-pressed={day === d}
                onClick={() => setDay(d)}
                className="h-11 rounded-control border border-border aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary"
              >
                {i === 0 ? "Hôm nay" : "Hôm qua"}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Sheet>
  );
}
