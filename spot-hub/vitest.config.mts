import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
      "server-only": fileURLToPath(import.meta.resolve("next/dist/compiled/server-only/empty.js")),
    },
  },
  test: {
    environment: "node",
    include: ["tests/unit/*.test.ts"],
    globals: false,
    clearMocks: true,
    restoreMocks: true,
    unstubGlobals: true,
  },
});