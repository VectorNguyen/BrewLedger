// Saves a confirmed voice draft through the same writers the manager screens use.
// Ids are derived from the draft id, so pressing "Đúng rồi" twice does not record twice (AC-26 style).
import type { VoiceAction } from "../lib/voice";
import { PURCHASE_EXPENSE } from "../lib/types";
import { addDebt, addExpense, applyCount, applyPurchase, saveDay } from "./repo";

export async function applyVoice(draftId: string, day: string, actions: VoiceAction[]): Promise<void> {
  for (const a of actions) {
    const id = `v-${draftId}-${a.key}`;
    switch (a.kind) {
      case "money":
        await saveDay(day, { ...(a.cash !== undefined ? { cash: a.cash } : {}), ...(a.transfer !== undefined ? { transfer: a.transfer } : {}) });
        break;
      case "expense":
        await addExpense(day, { id, amount: a.amount, type: a.type === PURCHASE_EXPENSE ? "Khác" : a.type, ...(a.note ? { note: a.note } : {}) });
        break;
      case "stockIn":
        await applyPurchase({ id, day, source: "voice", total: a.total, lines: a.lines.map((l) => ({ itemId: l.itemId, qty: l.qty, unit: l.unit, qtyBase: l.qtyBase })) });
        break;
      case "count":
        await applyCount(day, a.counts.map((c) => ({ itemId: c.itemId, value: c.value })));
        break;
      case "debt":
        await addDebt({
          id,
          ...(a.debtorId ? { debtorId: a.debtorId } : { newDebtor: { name: a.name } }),
          kind: a.debt,
          amount: a.amount,
          day,
          ...(a.items ? { items: a.items } : {}),
          ...(a.method ? { method: a.method } : {}),
        });
        break;
    }
  }
}
