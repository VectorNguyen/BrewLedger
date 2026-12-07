/// <reference types="vitest/config" />
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const isDemo = process.env.VITE_DEMO_MODE === "1";

const demoSwapPlugin: Plugin = {
  name: "demo-mode-swap",
  enforce: "pre",
  resolveId(source, importer) {
    if (!isDemo || !importer || !source.startsWith(".")) return null;
    const candidate = path.resolve(path.dirname(importer), source).replace(/\\/g, "/");
    if (candidate.endsWith("/src/data/repo") || candidate.endsWith("/src/data/repo.ts")) {
      return path.resolve(import.meta.dirname, "src/demo/demoRepo.ts");
    }
    if (
      candidate.endsWith("/src/data/receiptAi") ||
      candidate.endsWith("/src/data/receiptAi.ts") ||
      candidate.endsWith("/src/data/voiceAi") ||
      candidate.endsWith("/src/data/voiceAi.ts")
    ) {
      return path.resolve(import.meta.dirname, "src/demo/demoAi.ts");
    }
    return null;
  },
};

export default defineConfig({
  base: process.env.VITE_BASE || "/",
  plugins: [demoSwapPlugin, react(), tailwindcss()],
  build: {
    // Split vendors so an app update doesn't make the phone re-download Firebase / Recharts.
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (id.includes("firebase") || id.includes("@firebase")) return "firebase";
          // 3D cart (spec 8.8): only the lazily loaded CartScene imports it, so it stays out of the first load (AC-37).
          if (id.includes("/node_modules/three/")) return "three";
          if (id.includes("recharts") || id.includes("d3-") || id.includes("victory")) return "charts";
          if (id.includes("react")) return "react";
          return "vendor";
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
    exclude: ["tests/rules/**", "tests/data/**", "node_modules/**"],
  },
});
