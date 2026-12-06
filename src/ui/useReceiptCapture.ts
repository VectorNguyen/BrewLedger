// Spec 8.1: photo → AI → review screen. Shared by tab Nhập hàng and the Kho sheet on the 3D cart (spec 8.8).
import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useItems, useSettings } from "../data/repo";
import { downscale, readReceipt, type InlineImage } from "../data/receiptAi";
import type { ReceiptDraft } from "../lib/receipt";

export type ReceiptPhase = { kind: "idle" } | { kind: "reading" } | { kind: "error"; message: string; canRetry: boolean };

function errorText(e: unknown): string {
  const m = e instanceof Error ? e.message : "";
  if (/timeout|deadline/i.test(m)) return "Đọc lâu quá (mạng yếu?).";
  if (/app.?check|permission|403|unauth/i.test(m)) return "Ứng dụng chưa được phép gọi AI.";
  if (/quota|429|exhausted/i.test(m)) return "AI đang quá tải hoặc hết lượt miễn phí hôm nay.";
  if (/JSON/i.test(m)) return "AI trả kết quả không đọc được.";
  return "Ảnh mờ hoặc không phải hoá đơn?";
}

/** The photo is never stored (AC-10): it is dropped as soon as it has been read. */
/** `onDraft`: hand the read receipt to the caller (Kho sheet, spec 8.9) instead of opening /nhap/soat. */
export function useReceiptCapture({ onDraft }: { onDraft?: (draft: ReceiptDraft) => void } = {}) {
  const navigate = useNavigate();
  const items = useItems();
  const settings = useSettings();
  const [phase, setPhase] = useState<ReceiptPhase>({ kind: "idle" });
  const lastImg = useRef<InlineImage | null>(null);

  async function read(img: InlineImage) {
    setPhase({ kind: "reading" });
    try {
      const draft = await readReceipt(img, items.data, settings.data.groups);
      lastImg.current = null;
      if (!draft.lines.length) throw new Error("no lines");
      if (onDraft) {
        setPhase({ kind: "idle" });
        onDraft(draft);
      } else navigate("/nhap/soat", { state: { draft } });
    } catch (e) {
      setPhase({ kind: "error", message: errorText(e), canRetry: true });
    }
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setPhase({ kind: "reading" });
    try {
      lastImg.current = await downscale(file);
    } catch {
      return setPhase({ kind: "error", message: "Không mở được ảnh này.", canRetry: false });
    }
    await read(lastImg.current);
  }

  const retry = () => lastImg.current && read(lastImg.current);
  // The AI needs the item list to match lines; wait for it instead of sending an empty list.
  const listReady = !items.loading && !settings.loading;
  return { phase, onFile, retry, busy: phase.kind === "reading", listReady };
}
