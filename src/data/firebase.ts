// Firebase wiring for Sổ Quán 007 (plan Task 2).
// - App Check (reCAPTCHA Enterprise) is initialised BEFORE Firestore and AI so every request carries a token.
// - Anonymous Auth signs in silently: there is no login UI (spec §10, option C).
// - Firestore keeps a local cache so tabs open fast on a weak connection.
import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import { connectAuthEmulator, getAuth, onAuthStateChanged, signInAnonymously } from "firebase/auth";
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from "firebase/firestore";
import { getAI, GoogleAIBackend } from "firebase/ai";
import { readConfig } from "./config";

export const config = readConfig(import.meta.env);

export const app = initializeApp(config.firebase);

if (!config.useEmulator) {
  if (import.meta.env.DEV) {
    // localhost is not in the reCAPTCHA key's domains: use a debug token in dev
    // (register the printed token under App Check → Apps → Manage debug tokens).
    (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
  if (config.recaptchaSiteKey) {
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(config.recaptchaSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  }
}

export const db = initializeFirestore(app, {
  ignoreUndefinedProperties: true,
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});

export const auth = getAuth(app);
auth.languageCode = "vi";

if (config.useEmulator) {
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
}

export const ai = getAI(app, { backend: new GoogleAIBackend() });

/** Resolves once the silent anonymous sign-in is done; await before reading or writing. */
export const ready: Promise<void> = new Promise((resolve, reject) => {
  const stop = onAuthStateChanged(
    auth,
    (user) => {
      if (user) {
        stop();
        resolve();
      } else {
        signInAnonymously(auth).catch(reject);
      }
    },
    reject,
  );
});
