const qtyFmt = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 3 });

/** 1.5 → "1,5" · 1000 → "1.000" */
export const formatQty = (n: number) => qtyFmt.format(n);
