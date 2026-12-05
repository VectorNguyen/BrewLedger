// Seeds the Firestore emulator over REST with admin rights ("Bearer owner" bypasses Rules).
const BASE = "http://127.0.0.1:8080";
const DOCS = `${BASE}/v1/projects/demo-cafe007/databases/(default)/documents`;
const AUTH = { Authorization: "Bearer owner", "Content-Type": "application/json" };

type V = string | number | boolean | null | V[] | { [k: string]: V };

function enc(v: V): unknown {
  if (v === null) return { nullValue: null };
  if (typeof v === "string") return { stringValue: v };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, enc(x)])) } };
}

export async function clearDb() {
  await fetch(`${BASE}/emulator/v1/projects/demo-cafe007/databases/(default)/documents`, { method: "DELETE" });
}

export async function put(path: string, data: Record<string, V>) {
  const res = await fetch(`${DOCS}/${path}`, {
    method: "PATCH",
    headers: AUTH,
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, enc(v)])) }),
  });
  if (!res.ok) throw new Error(`seed ${path}: ${res.status} ${await res.text()}`);
}

export async function seedShop() {
  const item = (id: string, d: Record<string, V>) => put(`items/${id}`, { countMode: "daily", hidden: false, ...d });
  await item("dua", { name: "Dừa xiêm", group: "Trái cây", unit: "trái", stock: 3, red: 5 });
  await item("cam", { name: "Cam sành", group: "Trái cây", unit: "trái", stock: 18, red: 15, orange: 30, price: 25000 });
  await item("bbtm", { name: "Bánh bao trứng muối", group: "Bánh bao", unit: "cái", pack: { unit: "bịch", size: 4 }, stock: 7, red: 5, price: 15000 });
  await item("bbtc", { name: "Bánh bao trứng cút", group: "Bánh bao", unit: "cái", pack: { unit: "bịch", size: 4 }, stock: 24, red: 5, price: 12000 });
  await item("cdg", { name: "Chanh dây", group: "Trái cây", unit: "kg", stock: 2.5, red: 1 });
  await item("cfh", { name: "Cà phê hạt", group: "Cà phê", unit: "kg", stock: 4, red: 1, countMode: "weekly" });
  await item("sua", { name: "Sữa đặc", group: "Khác", unit: "hộp", stock: 1, red: 2 });
}
