import { defineConfig } from "vitest/config";

// Firestore Rules tests: run inside `firebase emulators:exec` (npm run test:rules).
export default defineConfig({
  test: { environment: "node", include: ["tests/rules/**/*.test.ts", "tests/data/**/*.test.ts"], fileParallelism: false, testTimeout: 15000 },
});
