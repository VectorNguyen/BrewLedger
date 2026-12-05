// Reads the public Firebase web config from Vite env vars (see .env.example).
// Pure so it can be unit-tested without Firebase.

export type AppConfig = {
  firebase: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    storageBucket: string;
    messagingSenderId: string;
    appId: string;
  };
  recaptchaSiteKey: string;
  geminiModel: string;
  useEmulator: boolean;
};

type Env = Record<string, string | boolean | undefined>;

const REQUIRED = [
  "VITE_FIREBASE_API_KEY",
  "VITE_FIREBASE_AUTH_DOMAIN",
  "VITE_FIREBASE_PROJECT_ID",
  "VITE_FIREBASE_STORAGE_BUCKET",
  "VITE_FIREBASE_MESSAGING_SENDER_ID",
  "VITE_FIREBASE_APP_ID",
] as const;

export function readConfig(env: Env): AppConfig {
  const useEmulator = env.VITE_USE_EMULATOR === "1";
  const get = (k: string) => (typeof env[k] === "string" ? (env[k] as string).trim() : "");
  const missing = REQUIRED.filter((k) => !get(k));
  // The emulator accepts any project id, so local dev runs without a real config.
  if (missing.length && !useEmulator) {
    throw new Error(`Thiếu cấu hình Firebase: ${missing.join(", ")}`);
  }
  if (!get("VITE_RECAPTCHA_SITE_KEY") && !useEmulator && env.DEV !== true) {
    throw new Error("Thiếu VITE_RECAPTCHA_SITE_KEY cho App Check");
  }
  if (useEmulator) {
    // Emulators always run as the offline demo project, even if a real config is present (.env.production).
    return {
      firebase: { apiKey: "demo-key", authDomain: "demo-cafe007.firebaseapp.com", projectId: "demo-cafe007", storageBucket: "", messagingSenderId: "", appId: "1:0:web:demo" },
      recaptchaSiteKey: "",
      geminiModel: get("VITE_GEMINI_MODEL") || "gemini-flash-latest",
      useEmulator,
    };
  }
  return {
    firebase: {
      apiKey: get("VITE_FIREBASE_API_KEY") || "demo-key",
      authDomain: get("VITE_FIREBASE_AUTH_DOMAIN") || "demo-cafe007.firebaseapp.com",
      projectId: get("VITE_FIREBASE_PROJECT_ID") || "demo-cafe007",
      storageBucket: get("VITE_FIREBASE_STORAGE_BUCKET"),
      messagingSenderId: get("VITE_FIREBASE_MESSAGING_SENDER_ID"),
      appId: get("VITE_FIREBASE_APP_ID") || "1:0:web:demo",
    },
    recaptchaSiteKey: get("VITE_RECAPTCHA_SITE_KEY"),
    geminiModel: get("VITE_GEMINI_MODEL") || "gemini-flash-latest",
    useEmulator,
  };
}
