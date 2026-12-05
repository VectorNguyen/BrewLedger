// Domain types shared by src/lib (pure) and src/data (Firestore). No Firebase imports here.

export type CountMode = "daily" | "weekly";

export type Pack = { unit: string; size: number };

export type Item = {
  id: string;
  name: string;
  group: string;
  unit: string;
  pack?: Pack;
  stock: number;
  red: number;
  orange?: number;
  price?: number;
  lastCost?: number;
  countMode: CountMode;
  hidden: boolean;
};

export type MoveType = "in" | "count" | "adjust";

export type Move = {
  id: string;
  itemId: string;
  type: MoveType;
  delta: number;
  after: number;
  day: string;
  at: Date;
  purchaseId?: string;
  note?: string;
};

export type Expense = { id: string; amount: number; type: string; note?: string; purchaseId?: string };

export type Day = {
  day: string;
  cash: number;
  transfer: number;
  note?: string;
  expenses: Expense[];
  /** Sổ nợ (spec v1.5): credit sold this day / debt repayments received this day. */
  creditSold?: number;
  creditPaid?: number;
};

export type Debtor = { id: string; name: string; phone?: string; note?: string; balance: number; hidden: boolean; lastDay?: string };

export type DebtKind = "sale" | "pay";

export type Debt = {
  id: string;
  debtorId: string;
  kind: DebtKind;
  amount: number;
  day: string;
  items?: string;
  method?: "cash" | "transfer";
  at: Date;
};

export type Settings = {
  orangeFactor: number;
  daysLeftOn: boolean;
  daysLeft: number;
  avgWindow: number;
  deviationOn: boolean;
  deviationPct: number;
  groups: string[];
  expenseTypes: string[];
};

export const DEFAULT_SETTINGS: Settings = {
  orangeFactor: 1.5,
  daysLeftOn: true,
  daysLeft: 2,
  avgWindow: 14,
  deviationOn: true,
  deviationPct: 15,
  groups: ["Cà phê", "Nước ép", "Trái cây", "Bánh bao", "Khác"],
  expenseTypes: ["Nhập hàng", "Mặt bằng", "Điện nước", "Lương", "Nguyên liệu lặt vặt", "Khác"],
};

export const PURCHASE_EXPENSE = "Nhập hàng";
