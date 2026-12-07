import { describe, expect, it } from "vitest";
import * as apiConstants from "../api/_lib/constants";
import * as uiConstants from "../src/lib/constants";

/**
 * The API keeps its own copy of these constants because Vercel loads the
 * function as native ES modules and cannot import from `src/`. This test keeps
 * the copy honest.
 */
describe("api constants", () => {
  it("mirrors the UI constants the audit depends on", () => {
    expect(apiConstants.MAX_INPUT_LENGTH).toBe(uiConstants.MAX_INPUT_LENGTH);
    expect(apiConstants.PROJECT_DIMENSIONS).toEqual(
      uiConstants.PROJECT_DIMENSIONS,
    );
    expect(apiConstants.DIMENSION_LABELS).toEqual(uiConstants.DIMENSION_LABELS);
  });
});
