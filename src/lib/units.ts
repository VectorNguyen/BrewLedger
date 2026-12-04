import type { Item } from "./types";
import { normalizeName } from "./match";

const ALIASES: Record<string, string> = { ky: "kg", ki: "kg", kilo: "kg", qua: "trai", bich: "bich", tui: "bich" };

function unitKey(u: string): string {
  const k = normalizeName(u);
  return ALIASES[k] ?? k;
}

const round = (n: number) => Math.round(n * 1000) / 1000;
const show = (n: number) => String(round(n)).replace(".", ",");

/**
 * Converts a receipt quantity to the item's counting unit.
 * toBase(5, "bịch", {unit:"cái", pack:{unit:"bịch", size:4}}) → {qtyBase: 20, label: "5 bịch × 4 = +20 cái"}.
 * Returns null when the unit is neither the counting unit nor the pack unit.
 */
export function toBase(
  qty: number,
  unit: string,
  item: Pick<Item, "unit" | "pack">,
): { qtyBase: number; label: string } | null {
  const u = unitKey(unit);
  if (!unit.trim() || u === unitKey(item.unit)) {
    return { qtyBase: round(qty), label: `+${show(qty)} ${item.unit}` };
  }
  if (item.pack && u === unitKey(item.pack.unit)) {
    const qtyBase = round(qty * item.pack.size);
    return { qtyBase, label: `${show(qty)} ${item.pack.unit} × ${show(item.pack.size)} = +${show(qtyBase)} ${item.unit}` };
  }
  return null;
}
