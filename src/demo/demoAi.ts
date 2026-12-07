// Simulated AI parser for public Live Demo builds (VITE_DEMO_MODE=1).
// Returns realistic parsed drafts without calling Firebase AI or consuming Gemini quota.
import { dayKey } from "../lib/dates";
import { parseReceipt, type ReceiptDraft } from "../lib/receipt";
import { parseVoice, type VoiceDraft } from "../lib/voice";
import type { Debtor, Item } from "../lib/types";

export type InlineImage = { base64: string; mime: "image/jpeg" };
export type Audio = { base64: string; mime: string };

export const READ_TIMEOUT_MS = 25_000;
export const VOICE_TIMEOUT_MS = 25_000;

export async function downscale(): Promise<InlineImage> {
  return { base64: "", mime: "image/jpeg" };
}

export async function toAudio(): Promise<Audio> {
  return { base64: "", mime: "audio/webm" };
}

export async function readReceipt(_img: InlineImage, items: Item[], groups: string[]): Promise<ReceiptDraft> {
  await new Promise((r) => setTimeout(r, 450));
  const sampleJson = JSON.stringify({
    supplier: "Tiệm bánh Như Lan (Demo)",
    date: dayKey(),
    total: 240000,
    lines: [
      { name: "BB trứng muối", qty: "5", unit: "bịch", unitPrice: 36000, lineTotal: 180000, matchName: "Bánh bao trứng muối", confident: true },
      { name: "Cam sành", qty: "10", unit: "trái", unitPrice: 6000, lineTotal: 60000, matchName: "Cam sành", confident: true },
    ],
  });
  return parseReceipt(sampleJson, items, groups, dayKey());
}

export async function readVoice(_audio: Audio, items: Item[], expenseTypes: string[], debtors: Debtor[]): Promise<VoiceDraft> {
  await new Promise((r) => setTimeout(r, 450));
  const sampleJson = JSON.stringify({
    heard: "(Demo) tiền mặt một triệu sáu, nhập 2 bịch bánh bao trứng muối hết 72 nghìn, chú Ba nợ 25 nghìn 1 cà phê sữa",
    actions: [
      { kind: "money", cash: 1600000 },
      { kind: "stock_in", total: 72000, items: [{ name: "Bánh bao trứng muối", qty: 2, unit: "bịch" }] },
      { kind: "debt_sale", person: "Chú Ba xe ôm", amount: 25000, note: "1 cà phê sữa" },
    ],
  });
  return parseVoice(sampleJson, items, debtors, expenseTypes);
}
