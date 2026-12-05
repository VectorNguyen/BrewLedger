import { useMemo, useState } from "react";
import { useParams } from "react-router";
import { HandCoins, Pencil, Plus, Trash2 } from "lucide-react";
import { dayKey } from "../lib/dates";
import { formatMoney } from "../lib/money";
import type { Debt } from "../lib/types";
import { deleteDebt, saveDebtor, useDebtors, useDebts } from "../data/repo";
import { TopBar } from "../ui/TopBar";
import { Sheet } from "../ui/Sheet";
import { EmptyState, ErrorBox, Skeleton, btnPrimary, btnSecondary } from "../ui/States";
import { dayLabel } from "./Money";
import { DebtSheet } from "./DebtSheet";

export default function DebtorDetail() {
  const { id = "" } = useParams();
  const debtors = useDebtors();
  const debts = useDebts(id);
  const [sheet, setSheet] = useState<"sale" | "pay" | "edit" | null>(null);
  const [confirm, setConfirm] = useState<Debt | null>(null);
  const debtor = debtors.data.find((d) => d.id === id);
  const today = dayKey();

  const byDay = useMemo(() => {
    const sorted = [...debts.data].sort((a, b) => b.day.localeCompare(a.day) || b.at.getTime() - a.at.getTime());
    const groups: { day: string; rows: Debt[] }[] = [];
    for (const d of sorted) {
      const g = groups[groups.length - 1];
      if (g?.day === d.day) g.rows.push(d);
      else groups.push({ day: d.day, rows: [d] });
    }
    return groups;
  }, [debts.data]);

  if (debtors.loading) return <><TopBar title="Sổ nợ" showBack /><div className="px-4"><Skeleton rows={3} /></div></>;
  if (!debtor) return <><TopBar title="Sổ nợ" showBack /><div className="px-4"><ErrorBox message="Không tìm thấy người này trong sổ nợ." /></div></>;

  return (
    <>
      <TopBar title={debtor.name} showBack showSettings={false} />
      <div className="flex flex-col gap-3 px-4 pt-1 pb-4">
        <section className="rounded-card bg-card p-4 text-center shadow-card">
          <p className="text-caption text-muted-foreground">{debtor.balance < 0 ? "Trả dư" : "Đang nợ"}</p>
          <p data-testid="debtor-balance" className={`text-big font-bold tabular ${debtor.balance > 0 ? "text-danger" : "text-success"}`}>
            {formatMoney(Math.abs(debtor.balance))}
          </p>
          {debtor.phone && <a href={`tel:${debtor.phone}`} className="text-caption text-primary underline">{debtor.phone}</a>}
          <button type="button" onClick={() => setSheet("edit")} className="mx-auto mt-1 flex min-h-11 items-center gap-1 text-caption text-muted-foreground">
            <Pencil size={14} aria-hidden /> Sửa tên, số điện thoại
          </button>
        </section>

        <div className="grid grid-cols-2 gap-2">
          <button type="button" className={btnSecondary} onClick={() => setSheet("sale")}>
            <Plus size={20} aria-hidden /> Bán thiếu
          </button>
          <button type="button" className={btnPrimary} disabled={debtor.balance <= 0} onClick={() => setSheet("pay")}>
            <HandCoins size={20} aria-hidden /> Trả tiền
          </button>
        </div>

        <section className="rounded-card bg-card p-4 shadow-card">
          <h2 className="mb-2 text-section font-semibold">Lịch sử</h2>
          {debts.loading ? (
            <Skeleton rows={2} />
          ) : byDay.length === 0 ? (
            <EmptyState icon={HandCoins} text="Chưa có dòng nào." />
          ) : (
            <ol aria-label="Lịch sử nợ" className="flex flex-col gap-3">
              {byDay.map((g) => (
                <li key={g.day}>
                  <p className="text-caption font-semibold text-muted-foreground">{dayLabel(g.day, today)}</p>
                  <ul className="divide-y divide-border">
                    {g.rows.map((d) => (
                      <li key={d.id}>
                        <button type="button" onClick={() => setConfirm(d)} className="flex min-h-12 w-full items-center gap-3 py-1 text-left">
                          <span className="min-w-0 flex-1">
                            <span className="block truncate">{d.kind === "sale" ? d.items || "Bán thiếu" : d.method === "transfer" ? "Trả chuyển khoản" : "Trả tiền mặt"}</span>
                            <span className="block text-caption text-muted-foreground">{d.kind === "sale" ? "Bán thiếu" : "Trả nợ"}</span>
                          </span>
                          <b className={`tabular ${d.kind === "sale" ? "text-danger" : "text-success"}`}>
                            {d.kind === "sale" ? "+" : "−"}
                            {formatMoney(d.amount)}
                          </b>
                        </button>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {(sheet === "sale" || sheet === "pay") && <DebtSheet kind={sheet} debtors={debtors.data} debtor={debtor} onClose={() => setSheet(null)} />}
      {sheet === "edit" && <EditDebtor id={debtor.id} name={debtor.name} phone={debtor.phone ?? ""} onClose={() => setSheet(null)} />}
      {confirm && <ConfirmDelete debt={confirm} onClose={() => setConfirm(null)} />}
    </>
  );
}

function ConfirmDelete({ debt, onClose }: { debt: Debt; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Sheet
      title="Xoá dòng này?"
      onClose={onClose}
      footer={
        <div className="flex gap-2">
          <button type="button" className={`${btnSecondary} flex-1`} onClick={onClose}>Không</button>
          <button
            type="button"
            disabled={busy}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-control bg-danger px-5 font-semibold text-on-primary disabled:opacity-50"
            onClick={async () => {
              setBusy(true);
              try {
                await deleteDebt(debt.id);
                onClose();
              } catch {
                setError("Chưa xoá được, thử lại");
                setBusy(false);
              }
            }}
          >
            <Trash2 size={20} aria-hidden /> Xoá
          </button>
        </div>
      }
    >
      {error && <ErrorBox message={error} />}
      <p className="text-body">
        {debt.kind === "sale" ? "Bán thiếu" : "Trả nợ"} <b className="tabular">{formatMoney(debt.amount)}</b>
        {debt.items ? ` (${debt.items})` : ""}. Xoá nếu ghi nhầm: số nợ và Thu của ngày đó sẽ trở lại như trước.
      </p>
    </Sheet>
  );
}

function EditDebtor({ id, name: n0, phone: p0, onClose }: { id: string; name: string; phone: string; onClose: () => void }) {
  const [name, setName] = useState(n0);
  const [phone, setPhone] = useState(p0);
  const [error, setError] = useState<string | null>(null);
  const field = "h-12 w-full rounded-control border border-border bg-card px-3";
  return (
    <Sheet
      title="Sửa thông tin"
      onClose={onClose}
      footer={
        <button
          type="button"
          className={`${btnPrimary} w-full`}
          onClick={async () => {
            if (!name.trim()) return setError("Nhập tên");
            try {
              await saveDebtor({ name, phone: phone.trim() || null }, id);
              onClose();
            } catch {
              setError("Chưa lưu được, thử lại");
            }
          }}
        >
          Lưu
        </button>
      }
    >
      <div className="flex flex-col gap-3">
        {error && <ErrorBox message={error} />}
        <label className="block">
          <span className="mb-1 block text-caption font-medium text-muted-foreground">Tên</span>
          <input className={field} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1 block text-caption font-medium text-muted-foreground">Số điện thoại (tuỳ chọn)</span>
          <input className={field} inputMode="tel" value={phone} maxLength={20} onChange={(e) => setPhone(e.target.value)} />
        </label>
      </div>
    </Sheet>
  );
}
