import { useCallback, useEffect, useRef, useState } from "react";

export type RecState = "idle" | "recording" | "denied" | "unsupported";
export const MAX_SECONDS = 30;

const TYPES = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"];

/** Tap to start, tap to stop; stops by itself after 30 s. The audio stays in memory only. */
export function useRecorder(onDone: (audio: Blob) => void) {
  const [state, setState] = useState<RecState>(() =>
    typeof navigator !== "undefined" && !!navigator.mediaDevices && typeof MediaRecorder !== "undefined" ? "idle" : "unsupported",
  );
  const [seconds, setSeconds] = useState(0);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);

  const stop = useCallback(() => {
    clearInterval(timer.current);
    if (rec.current?.state === "recording") rec.current.stop();
  }, []);

  const start = useCallback(async () => {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setState("denied");
      return;
    }
    const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported?.(t));
    const r = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    r.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      setState("idle");
      const blob = new Blob(chunks, { type: r.mimeType || mimeType || "audio/mp4" });
      if (blob.size) done.current(blob);
    };
    rec.current = r;
    r.start();
    setSeconds(0);
    setState("recording");
    const t0 = Date.now();
    timer.current = setInterval(() => {
      const s = Math.floor((Date.now() - t0) / 1000);
      setSeconds(s);
      if (s >= MAX_SECONDS) stop();
    }, 250);
  }, [stop]);

  useEffect(() => () => stop(), [stop]);
  return { state, seconds, start, stop };
}
