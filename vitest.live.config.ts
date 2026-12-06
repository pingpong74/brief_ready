import { defineConfig } from "vitest/config";

/**
 * Live suite: makes real Gemini requests and spends quota. Only run this
 * through `npm run test:live`, which loads `.env` for the API key.
 */
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/live.test.ts"],
    setupFiles: ["tests/live.setup.ts"],
    clearMocks: true,
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
