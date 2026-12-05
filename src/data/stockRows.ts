// Combines items + settings + recent moves into status rows for Kho, the tab badge and the dashboard.
import { useMemo } from "react";
import { addDays, dayKey } from "../lib/dates";
import { avgPerDay, itemStatus, sortByStatus, type Status } from "../lib/stock";
import type { Item, Move, Settings } from "../lib/types";
import { useItems, useMoves, useSettings } from "./repo";

export type StockRow = { item: Item; status: Status; avg: number | null };

export function buildRows(items: Item[], settings: Settings, moves: Move[], today: string): StockRow[] {
  const byItem = new Map<string, Move[]>();
  for (const m of moves) byItem.set(m.itemId, [...(byItem.get(m.itemId) ?? []), m]);
  const rows = items
    .filter((it) => !it.hidden)
    .map((item) => {
      const avg = avgPerDay(byItem.get(item.id) ?? [], settings.avgWindow, today);
      return { item, avg, status: itemStatus(item, settings, avg) };
    });
  return sortByStatus(rows);
}

export function useStockRows() {
  const today = dayKey();
  const items = useItems();
  const settings = useSettings();
  const moves = useMoves(addDays(today, -(settings.data.avgWindow - 1)), today);
  const rows = useMemo(
    () => buildRows(items.data, settings.data, moves.data, today),
    [items.data, settings.data, moves.data, today],
  );
  return {
    rows,
    items: items.data,
    settings: settings.data,
    loading: items.loading || settings.loading,
    error: items.error ?? settings.error ?? moves.error,
  };
}
