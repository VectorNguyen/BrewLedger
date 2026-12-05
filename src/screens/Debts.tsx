import { useMemo, useState } from "react";
import { Link } from "react-router";
import { ChevronRight, NotebookPen, Plus, Search } from "lucide-react";
import { formatMoney } from "../lib/money";
import { normalizeName } from "../lib/match";
import { useDebtors } from "../data/repo";
import { TopBar } from "../ui/TopBar";
import { EmptyState, ErrorBox, Skeleton, btnPrimary } from "../ui/States";
import { DebtSheet } from "./DebtSheet";

const shortDay = (d?: string) => (d ? `${d.slice(8)}/${d.slice(5, 7)}` : "");

export default function Debts() {
  const { data: debtors, loading, error } = useDebtors();
  const [q, setQ] = useState("");
  const [sheet, setSheet] = useState(false);
  const [showPaid, setShowPaid] = useState(false);

  const needle = normalizeName(q);
  const visible = debtors.filter((d) => !d.hidden && (!needle || normalizeName(d.name).includes(needle)));
  const owing = useMemo(() => visible.filter((d) => d.balance > 0).sort((a, b) => b.balance - a.balance), [visible]);
  const paid = visible.filter((d) => d.balance <= 0).sort((a, b) => a.name.localeCompare(b.name, "vi"));
  const total = debtors.filter((d) => !d.hidden && d.balance > 0).reduce((s, d) => s + d.balance, 0);

  return (
    <>
      <TopBar title="Sổ nợ" />
      <div className="flex flex-col gap-3 px-4 pt-1 pb-4">
        <section className="flex items-end justify-between rounded-card bg-card p-4 shadow-card">
          <div>
            <p className="text-caption text-muted-foreground">Khách đang nợ</p>
            <p data-testid="debt-total" className="text-big font-bold text-primary tabular">{formatMoney(total)}</p>
          </div>
          <p className="text-caption text-muted-foreground">{owing.length} người</p>
        </section>

        <button type="button" className={btnPrimary} onClick={() => setSheet(true)}>
          <Plus size={20} aria-hidden /> Ghi bán thiếu
        </button>

        {debtors.length > 0 && (
          <label className="relative block">
            <span className="sr-only">Tìm người</span>
            <Search size={20} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm người…" className="h-12 w-full rounded-control border border-border bg-card pr-3 pl-10" />
          </label>
        )}

        {error ? (
          <ErrorBox message="Không tải được sổ nợ. Kiểm tra mạng." onRetry={() => location.reload()} />
        ) : loading ? (
          <Skeleton rows={4} />
        ) : debtors.length === 0 ? (
          <EmptyState icon={NotebookPen} text="Chưa ai mua thiếu. Khi có người lấy đồ trả sau, bấm Ghi bán thiếu." />
        ) : (
          <>
            {owing.length === 0 ? (
              <p className="py-4 text-center text-muted-foreground">Không còn ai nợ.</p>
            ) : (
              <ul aria-label="Đang nợ" className="flex flex-col gap-2">
                {owing.map((d) => (
                  <li key={d.id}>
                    <Link to={`/no/${d.id}`} data-debtor={d.name} className="flex items-center gap-3 rounded-card bg-card p-3 shadow-card active:bg-primary-soft">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-body font-semibold">{d.name}</span>
                        {d.lastDay && <span className="block text-caption text-muted-foreground">mua thiếu gần nhất {shortDay(d.lastDay)}</span>}
                      </span>
                      <b className="text-section text-danger tabular">{formatMoney(d.balance)}</b>
                      <ChevronRight size={20} className="text-muted-foreground" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {paid.length > 0 && (
              <div>
                <button type="button" className="h-11 text-caption font-medium text-muted-foreground underline" onClick={() => setShowPaid((v) => !v)}>
                  {showPaid ? "Thu gọn" : `Đã trả hết (${paid.length})`}
                </button>
                {showPaid && (
                  <ul aria-label="Đã trả hết" className="flex flex-col gap-1">
                    {paid.map((d) => (
                      <li key={d.id}>
                        <Link to={`/no/${d.id}`} className="flex min-h-11 items-center justify-between rounded-control px-3 text-muted-foreground active:bg-primary-soft">
                          <span>{d.name}</span>
                          <span className="text-caption tabular">{d.balance < 0 ? `trả dư ${formatMoney(-d.balance)}` : "0 đ"}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </>
        )}
      </div>
      {sheet && <DebtSheet kind="sale" debtors={debtors.filter((d) => !d.hidden)} onClose={() => setSheet(false)} />}
    </>
  );
}
