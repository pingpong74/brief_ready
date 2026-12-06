/**
 * Imported only by `vitest.live.config.ts`. It marks the suite as explicitly
 * opted in, so a stray `GEMINI_API_KEY` in the shell cannot trigger live
 * requests under the default `npm test` run.
 */
process.env.RUN_LIVE_TESTS = "1";
