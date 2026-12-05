// Voice note → Gemini (Firebase AI Logic) → draft actions. The audio only lives in memory (AC-31).
import { getGenerativeModel, Schema } from "firebase/ai";
import { buildVoicePrompt, parseVoice, type VoiceDraft } from "../lib/voice";
import type { Debtor, Item } from "../lib/types";

export type Audio = { base64: string; mime: string };

export async function toAudio(blob: Blob): Promise<Audio> {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  // Gemini wants the bare type: "audio/webm;codecs=opus" → "audio/webm"
  return { base64: btoa(bin), mime: (blob.type || "audio/mp4").split(";")[0]! };
}

const item = Schema.object({
  properties: { name: Schema.string(), qty: Schema.number(), unit: Schema.string({ nullable: true }) },
  optionalProperties: ["unit"],
});

const action = Schema.object({
  properties: {
    kind: Schema.enumString({ enum: ["money", "expense", "stock_in", "count", "debt_sale", "debt_pay"] }),
    cash: Schema.integer({ nullable: true }),
    transfer: Schema.integer({ nullable: true }),
    amount: Schema.integer({ nullable: true }),
    expenseType: Schema.string({ nullable: true }),
    note: Schema.string({ nullable: true }),
    person: Schema.string({ nullable: true }),
    method: Schema.string({ nullable: true }),
    total: Schema.integer({ nullable: true }),
    items: Schema.array({ items: item }),
  },
  optionalProperties: ["cash", "transfer", "amount", "expenseType", "note", "person", "method", "total", "items"],
});

const voiceSchema = Schema.object({ properties: { heard: Schema.string(), actions: Schema.array({ items: action }) } });

export const VOICE_TIMEOUT_MS = 25_000;

export async function readVoice(audio: Audio, items: Item[], expenseTypes: string[], debtors: Debtor[]): Promise<VoiceDraft> {
  const { ai, config, ready } = await import("./firebase");
  await ready;
  const model = getGenerativeModel(
    ai,
    { model: config.geminiModel, generationConfig: { responseMimeType: "application/json", responseSchema: voiceSchema, temperature: 0 } },
    { timeout: VOICE_TIMEOUT_MS },
  );
  const prompt = buildVoicePrompt(items, expenseTypes, debtors.filter((d) => !d.hidden).map((d) => d.name));
  const result = await Promise.race([
    model.generateContent([prompt, { type: "inlineData", inlineData: { data: audio.base64, mimeType: audio.mime } }]),
    new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), VOICE_TIMEOUT_MS)),
  ]);
  return parseVoice(result.response.text(), items, debtors, expenseTypes);
}
