// React hooks + bound writers over the real Firestore instance.
// Screens import from here; logic lives in ./ops (tested on the emulator).
import { useEffect, useState } from "react";
import {
  onSnapshot,
  type DocumentReference,
  type DocumentSnapshot,
  type Query,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { db, ready } from "./firebase";
import * as ops from "./ops";
import { DEFAULT_SETTINGS, type Day, type Debt, type Debtor, type Item, type Move, type Settings } from "../lib/types";

export type Live<T> = { data: T; loading: boolean; error: Error | null };

function useLive<T>(subscribe: (set: (v: T) => void, fail: (e: Error) => void) => () => void, initial: T, deps: unknown[]): Live<T> {
  const key = JSON.stringify(deps);
  // Results are tagged with the deps they belong to, so changing deps shows "loading" without a sync setState.
  const [state, setState] = useState<{ key: string; data?: T; error: Error | null }>({ key: "", error: null });
  useEffect(() => {
    let stop = () => {};
    let alive = true;
    ready
      .then(() => {
        if (!alive) return;
        stop = subscribe(
          (data) => setState({ key, data, error: null }),
          (error) => setState({ key, error }),
        );
      })
      .catch((error: Error) => alive && setState({ key, error }));
    return () => {
      alive = false;
      stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const current = state.key === key;
  return {
    data: current && state.data !== undefined ? state.data : initial,
    loading: !current,
    error: current ? state.error : null,
  };
}

function liveQuery<T>(q: Query, map: (s: QueryDocumentSnapshot) => T) {
  return (set: (v: T[]) => void, fail: (e: Error) => void) => onSnapshot(q, (snap) => set(snap.docs.map(map)), fail);
}

function liveDoc<T>(ref: DocumentReference, map: (s: DocumentSnapshot) => T) {
  return (set: (v: T) => void, fail: (e: Error) => void) => onSnapshot(ref, (s) => set(map(s)), fail);
}

export const useItems = (): Live<Item[]> => useLive(liveQuery(ops.itemsQuery(db), ops.itemFrom), [], []);

export const useSettings = (): Live<Settings> =>
  useLive(liveDoc(ops.settingsRef(db), ops.settingsFrom), DEFAULT_SETTINGS, []);

export const useDay = (day: string): Live<Day> =>
  useLive(liveDoc(ops.dayRef(db, day), ops.dayFrom), { day, cash: 0, transfer: 0, expenses: [] }, [day]);

export const useDays = (from: string, to: string): Live<Day[]> =>
  useLive(liveQuery(ops.daysQuery(db, from, to), ops.dayFrom), [], [from, to]);

export const useMoves = (from: string, to: string): Live<Move[]> =>
  useLive(liveQuery(ops.movesQuery(db, from, to), ops.moveFrom), [], [from, to]);

export const usePurchases = (n = 20) =>
  useLive(
    liveQuery(ops.purchasesQuery(db, n), (s) => ({ id: s.id, ...s.data() })),
    [] as Record<string, unknown>[],
    [n],
  );

export const useDebtors = (): Live<Debtor[]> => useLive(liveQuery(ops.debtorsQuery(db), ops.debtorFrom), [], []);

export const useDebts = (debtorId: string): Live<Debt[]> =>
  useLive(liveQuery(ops.debtsQuery(db, debtorId), ops.debtFrom), [], [debtorId]);

const afterReady =
  <A extends unknown[], R>(fn: (d: typeof db, ...a: A) => Promise<R>) =>
  async (...a: A): Promise<R> => {
    await ready;
    return fn(db, ...a);
  };

export const saveItem = afterReady(ops.saveItem);
export const bulkScaleGroup = afterReady(ops.bulkScaleGroup);
export const renameGroup = afterReady(ops.renameGroup);
export const saveDay = afterReady(ops.saveDay);
export const addExpense = afterReady(ops.addExpense);
export const applyPurchase = afterReady(ops.applyPurchase);
export const applyCount = afterReady(ops.applyCount);
export const saveSettings = afterReady(ops.saveSettings);
export const saveDebtor = afterReady(ops.saveDebtor);
export const addDebt = afterReady(ops.addDebt);
export const deleteDebt = afterReady(ops.deleteDebt);
export type { ItemInput, PurchaseInput, PurchaseLineInput, CountInput, DayPatch, DebtInput, DebtorInput } from "./ops";
