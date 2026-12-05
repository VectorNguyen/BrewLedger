import { useState } from "react";
import { EyeOff, Eye } from "lucide-react";
import { formatMoney, parseMoney } from "../lib/money";
import { normalizeName } from "../lib/match";
import { itemStatus } from "../lib/stock";
import type { Item, Settings } from "../lib/types";
import { saveItem, saveSettings, type ItemInput } from "../data/repo";
import { Sheet } from "../ui/Sheet";
import { Stepper } from "../ui/Stepper";
import { StatusChip } from "../ui/StatusChip";
import { ErrorBox, btnPrimary, btnSecondary } from "../ui/States";
import { formatQty } from "../ui/format";

const NEW_GROUP = "__new__";
const UNITS = ["cái", "trái", "kg", "gói", "ly", "chai", "lon", "hộp"];

type Props = {
  item?: Item;
  items: Item[];
  settings: Settings;
  avg?: number | null;
  defaultGroup?: string;
  onClose: () => void;
};

const field = "h-12 w-full rounded-control border border-border bg-card px-3 text-body";
const labelCls = "mb-1 block text-caption font-medium text-muted-foreground";

/** Add or edit one item (spec 7.1, AC-04). Thresholds use big steppers (AC-21). */
export function ItemSheet({ item, items, settings, avg = null, defaultGroup, onClose }: Props) {
  const groups = [...new Set([...settings.groups, ...items.map((i) => i.group)])];
  const [name, setName] = useState(item?.name ?? "");
  const [group, setGroup] = useState(item?.group ?? defaultGroup ?? groups[0] ?? "");
  const [newGroup, setNewGroup] = useState("");
  const [unit, setUnit] = useState(item?.unit ?? "cái");
  const [hasPack, setHasPack] = useState(!!item?.pack);
  const [packUnit, setPackUnit] = useState(item?.pack?.unit ?? "bịch");
  const [packSize, setPackSize] = useState(item?.pack?.size ?? 4);
  const [stock, setStock] = useState(item?.stock ?? 0);
  const [red, setRed] = useState(item?.red ?? 5);
  const [ownOrange, setOwnOrange] = useState(item?.orange !== undefined);
  const [orange, setOrange] = useState(item?.orange ?? Math.ceil((item?.red ?? 5) * settings.orangeFactor));
  const [price, setPrice] = useState(item?.price !== undefined ? formatMoney(item.price).replace(" đ", "") : "");
  const [daily, setDaily] = useState((item?.countMode ?? "daily") === "daily");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const finalGroup = group === NEW_GROUP ? newGroup.trim() : group;
  const preview = itemStatus({ stock, red, orange: ownOrange ? orange : undefined }, settings, avg);

  async function submit(hidden = item?.hidden ?? false) {
    setError(null);
    const priceValue = price.trim() ? parseMoney(price) : null;
    if (!name.trim()) return setError("Nhập tên món");
    if (!finalGroup) return setError("Chọn hoặc tạo nhóm");
    if (!unit.trim()) return setError("Nhập đơn vị đếm");
    if (price.trim() && priceValue === null) return setError("Giá bán không hợp lệ");
    if (hasPack && (!packUnit.trim() || !(packSize > 0))) return setError("Quy cách nhập chưa đúng");
    const dup = items.find(
      (i) => i.id !== item?.id && i.group === finalGroup && normalizeName(i.name) === normalizeName(name),
    );
    if (dup) return setError(`Nhóm ${finalGroup} đã có món “${dup.name}”`);

    const input: ItemInput = {
      name: name.trim(),
      group: finalGroup,
      unit: unit.trim(),
      pack: hasPack ? { unit: packUnit.trim(), size: packSize } : null,
      red,
      orange: ownOrange ? orange : null,
      price: priceValue,
      countMode: daily ? "daily" : "weekly",
      hidden,
      ...(item ? {} : { stock }),
    };
    setBusy(true);
    try {
      if (!settings.groups.includes(finalGroup)) await saveSettings({ groups: [...settings.groups, finalGroup] });
      await saveItem(input, item?.id);
      onClose();
    } catch {
      setError("Chưa lưu được, kiểm tra mạng rồi thử lại");
      setBusy(false);
    }
  }

  return (
    <Sheet
      title={item ? `Sửa món: ${item.name}` : "Thêm món"}
      onClose={onClose}
      footer={
        <div className="flex gap-2">
          {item && (
            <button type="button" className={btnSecondary} disabled={busy} onClick={() => submit(!item.hidden)}>
              {item.hidden ? <Eye size={20} aria-hidden /> : <EyeOff size={20} aria-hidden />}
              {item.hidden ? "Hiện lại" : "Ẩn món"}
            </button>
          )}
          <button type="button" className={`${btnPrimary} flex-1`} disabled={busy} onClick={() => submit()}>
            {busy ? "Đang lưu…" : "Lưu"}
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between rounded-control bg-background px-3 py-2">
          <span className="text-body">
            Tồn: <b className="tabular">{formatQty(stock)}</b> {unit}
          </span>
          <StatusChip status={preview} />
        </div>

        {error && <ErrorBox message={error} />}

        <div>
          <label className={labelCls} htmlFor="it-name">Tên món</label>
          <input id="it-name" className={field} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Bánh bao trứng muối" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls} htmlFor="it-group">Nhóm</label>
            <select id="it-group" className={field} value={group} onChange={(e) => setGroup(e.target.value)}>
              {groups.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
              <option value={NEW_GROUP}>＋ Nhóm mới…</option>
            </select>
          </div>
          <div>
            <label className={labelCls} htmlFor="it-unit">Đơn vị đếm</label>
            <input id="it-unit" className={field} list="it-units" value={unit} maxLength={20} onChange={(e) => setUnit(e.target.value)} />
            <datalist id="it-units">
              {UNITS.map((u) => (
                <option key={u} value={u} />
              ))}
            </datalist>
          </div>
        </div>
        {group === NEW_GROUP && (
          <div>
            <label className={labelCls} htmlFor="it-newgroup">Tên nhóm mới</label>
            <input id="it-newgroup" className={field} value={newGroup} maxLength={40} onChange={(e) => setNewGroup(e.target.value)} placeholder="Ví dụ: Sữa" />
          </div>
        )}

        {!item && <Stepper label="Tồn hiện tại" value={stock} onChange={setStock} hint={`đơn vị: ${unit || "…"}`} />}

        <section className="rounded-control border border-border px-3">
          <Stepper label="Mức báo đỏ" value={red} onChange={setRed} hint={`còn ≤ ${formatQty(red)} ${unit} thì báo Sắp hết`} />
          <label className="flex min-h-11 items-center gap-3 border-t border-border py-2">
            <input type="checkbox" className="size-5 accent-primary" checked={ownOrange} onChange={(e) => setOwnOrange(e.target.checked)} />
            <span className="text-body">Đặt mức cam riêng</span>
          </label>
          {ownOrange ? (
            <Stepper label="Mức báo cam" value={orange} onChange={setOrange} hint={`còn ≤ ${formatQty(orange)} ${unit} thì báo Nên nhập`} />
          ) : (
            <p className="pb-3 text-caption text-muted-foreground">
              Mức cam tự động: đỏ × {formatQty(settings.orangeFactor)} = {formatQty(red * settings.orangeFactor)} {unit}
            </p>
          )}
        </section>

        <section className="rounded-control border border-border px-3 py-2">
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" className="size-5 accent-primary" checked={hasPack} onChange={(e) => setHasPack(e.target.checked)} />
            <span className="text-body">Nhập theo bịch / thùng</span>
          </label>
          {hasPack && (
            <div className="flex items-center gap-2 pb-2 text-body">
              <span>1</span>
              <input aria-label="Đơn vị nhập" className={`${field} w-24`} value={packUnit} maxLength={20} onChange={(e) => setPackUnit(e.target.value)} />
              <span>=</span>
              <input
                aria-label="Số lượng trong một đơn vị nhập"
                inputMode="decimal"
                className={`${field} w-20 text-center tabular`}
                value={packSize}
                onChange={(e) => setPackSize(Number(e.target.value.replace(",", ".")) || 0)}
              />
              <span className="truncate">{unit}</span>
            </div>
          )}
        </section>

        <div>
          <label className={labelCls} htmlFor="it-price">Giá bán (tuỳ chọn)</label>
          <div className="relative">
            <input id="it-price" inputMode="numeric" className={`${field} pr-8 tabular`} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="25.000" />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground">đ</span>
          </div>
        </div>

        <label className="flex min-h-11 items-center justify-between gap-3">
          <span>
            <span className="block text-body">Đếm hằng ngày</span>
            <span className="block text-caption text-muted-foreground">Tắt nếu chỉ đếm mỗi tuần</span>
          </span>
          <input type="checkbox" role="switch" className="size-6 accent-primary" checked={daily} onChange={(e) => setDaily(e.target.checked)} />
        </label>
      </div>
    </Sheet>
  );
}
