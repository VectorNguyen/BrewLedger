// In-memory stand-in for src/data/repo used by component tests:
//   vi.mock("../src/data/repo", () => import("./fakeRepo"));
import { vi } from "vitest";
import { DEFAULT_SETTINGS, type Day, type Debt, type Debtor, type Item, type Move, type Settings } from "../src/lib/types";

export const store = {
  items: [] as Item[],
  settings: { ...DEFAULT_SETTINGS } as Settings,
  moves: [] as Move[],
  days: [] as Day[],
  debtors: [] as Debtor[],
  debts: [] as Debt[],
  purchases: [] as Record<string, unknown>[],
  loading: false,
  error: null as Error | null,
};

export function resetStore() {
  store.items = [];
  store.settings = { ...DEFAULT_SETTINGS };
  store.moves = [];
  store.days = [];
  store.debtors = [];
  store.debts = [];
  store.purchases = [];
  store.loading = false;
  store.error = null;
  for (const fn of [saveItem, saveSettings, saveDay, applyCount, applyPurchase, bulkScaleGroup, renameGroup, addExpense, addDebt, deleteDebt, saveDebtor]) fn.mockClear();
}

const live = <T,>(data: T) => ({ data, loading: store.loading, error: store.error });

export const useItems = () => live(store.items);
export const useSettings = () => live(store.settings);
export const useMoves = () => live(store.moves);
export const useDays = () => live(store.days);
export const useDay = (day: string) => live(store.days.find((d) => d.day === day) ?? { day, cash: 0, transfer: 0, expenses: [] });
export const usePurchases = () => live(store.purchases);

export const saveItem = vi.fn(async () => "new-id");
export const saveSettings = vi.fn(async () => {});
export const saveDay = vi.fn(async () => {});
export const applyCount = vi.fn(async () => {});
export const applyPurchase = vi.fn(async () => true);
export const bulkScaleGroup = vi.fn(async () => 0);
export const useDebtors = () => live(store.debtors);
export const useDebts = (debtorId: string) => live(store.debts.filter((d) => d.debtorId === debtorId));
export const addDebt = vi.fn(async (p: { debtorId?: string }) => ({ applied: true, debtorId: p.debtorId ?? "new-debtor" }));
export const deleteDebt = vi.fn(async () => {});
export const saveDebtor = vi.fn(async () => "debtor-id");
export const renameGroup = vi.fn(async () => 0);
export const addExpense = vi.fn(async () => true);
