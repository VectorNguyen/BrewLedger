import { describe, expect, it } from "vitest";
import { readConfig } from "../../src/data/config";

const full = {
  VITE_FIREBASE_API_KEY: "AIzaSyDU-u5QLsgnMry1D2uQvBeX_RGc3q0_vuo",
  VITE_FIREBASE_AUTH_DOMAIN: "cafe-007-46b30.firebaseapp.com",
  VITE_FIREBASE_PROJECT_ID: "cafe-007-46b30",
  VITE_FIREBASE_STORAGE_BUCKET: "cafe-007-46b30.firebasestorage.app",
  VITE_FIREBASE_MESSAGING_SENDER_ID: "576269664837",
  VITE_FIREBASE_APP_ID: "1:576269664837:web:e731926cd0dad5b914592c",
  VITE_RECAPTCHA_SITE_KEY: "6Le5Iz8uAAAAAHj5cXrOjJ6uJ9qA163QraBV6GSa",
};

describe("readConfig", () => {
  it("reads the production config", () => {
    const c = readConfig(full);
    expect(c.firebase.projectId).toBe("cafe-007-46b30");
    expect(c.recaptchaSiteKey).toBe(full.VITE_RECAPTCHA_SITE_KEY);
    expect(c.geminiModel).toBe("gemini-flash-latest");
    expect(c.useEmulator).toBe(false);
  });

  it("throws in Vietnamese when a required key is missing", () => {
    expect(() => readConfig({ ...full, VITE_FIREBASE_PROJECT_ID: "" })).toThrow(/Thiếu cấu hình Firebase: VITE_FIREBASE_PROJECT_ID/);
  });

  it("requires the App Check site key in production builds", () => {
    expect(() => readConfig({ ...full, VITE_RECAPTCHA_SITE_KEY: "" })).toThrow(/App Check/);
  });

  it("allows an empty config against the emulator", () => {
    const c = readConfig({ VITE_USE_EMULATOR: "1" });
    expect(c.useEmulator).toBe(true);
    expect(c.firebase.projectId).toBe("demo-cafe007");
  });

  it("emulator mode always uses the demo project, even with the real config present", () => {
    expect(readConfig({ ...full, VITE_USE_EMULATOR: "1" }).firebase.projectId).toBe("demo-cafe007");
  });

  it("honours a custom Gemini model", () => {
    expect(readConfig({ ...full, VITE_GEMINI_MODEL: "gemini-3.5-flash" }).geminiModel).toBe("gemini-3.5-flash");
  });
});
