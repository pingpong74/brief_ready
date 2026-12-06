import { configDefaults, defineConfig } from "vitest/config";

/**
 * Default test run: offline only.
 *
 * `tests/live.test.ts` makes real Gemini requests, so it is excluded here even
 * when a `GEMINI_API_KEY` happens to be exported in the shell. Run it on purpose
 * with `npm run test:live`.
 */
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    exclude: [...configDefaults.exclude, "tests/live.test.ts"],
    clearMocks: true,
  },
});
