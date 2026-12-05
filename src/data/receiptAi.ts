// Receipt photo → Gemini (Firebase AI Logic) → draft. The image only lives in memory:
// it is downscaled on the device, sent inline, and dropped. Nothing is uploaded or stored (AC-10).
import { getGenerativeModel, Schema } from "firebase/ai";
import { buildPrompt, parseReceipt, type ReceiptDraft } from "../lib/receipt";
import { dayKey } from "../lib/dates";
import type { Item } from "../lib/types";

export type InlineImage = { base64: string; mime: "image/jpeg" };

/** Long edge ≤ maxEdge, JPEG ~0.8, returned as base64. Uses an in-memory canvas only. */
export async function downscale(file: Blob, maxEdge = 1600): Promise<InlineImage> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxEdge / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Không xử lý được ảnh"))), "image/jpeg", 0.8));
  const buf = new Uint8Array(await blob.arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return { base64: btoa(bin), mime: "image/jpeg" };
}

const line = Schema.object({
  properties: {
    name: Schema.string(),
    qty: Schema.string({ nullable: true }),
    unit: Schema.string({ nullable: true }),
    unitPrice: Schema.integer({ nullable: true }),
    lineTotal: Schema.integer({ nullable: true }),
    matchName: Schema.string({ nullable: true }),
    newGroup: Schema.string({ nullable: true }),
    newUnit: Schema.string({ nullable: true }),
    packUnit: Schema.string({ nullable: true }),
    packSize: Schema.number({ nullable: true }),
    confident: Schema.boolean(),
  },
  optionalProperties: ["qty", "unit", "unitPrice", "lineTotal", "matchName", "newGroup", "newUnit", "packUnit", "packSize"],
});

const receiptSchema = Schema.object({
  properties: {
    supplier: Schema.string({ nullable: true }),
    date: Schema.string({ nullable: true }),
    total: Schema.integer({ nullable: true }),
    lines: Schema.array({ items: line }),
  },
  optionalProperties: ["supplier", "date", "total"],
});

export const READ_TIMEOUT_MS = 25_000;

export async function readReceipt(img: InlineImage, items: Item[], groups: string[]): Promise<ReceiptDraft> {
  // Loaded on demand: the Firebase/AI bundle is only needed once a photo is read.
  const { ai, config, ready } = await import("./firebase");
  await ready;
  const model = getGenerativeModel(
    ai,
    { model: config.geminiModel, generationConfig: { responseMimeType: "application/json", responseSchema: receiptSchema, temperature: 0 } },
    { timeout: READ_TIMEOUT_MS },
  );
  const result = await Promise.race([
    model.generateContent([buildPrompt(items, groups), { type: "inlineData", inlineData: { data: img.base64, mimeType: img.mime } }]),
    new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), READ_TIMEOUT_MS)),
  ]);
  return parseReceipt(result.response.text(), items, groups, dayKey());
}
