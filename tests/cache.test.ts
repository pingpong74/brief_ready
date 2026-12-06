import { beforeEach, describe, expect, it } from "vitest";
import {
  AUDIT_CACHE_TTL_MS,
  MAX_AUDIT_CACHE_ENTRIES,
  auditCacheKey,
  auditCacheSize,
  readAuditCache,
  resetAuditCache,
  writeAuditCache,
} from "../api/_lib/cache";
import type { AuditResponse } from "../src/types/audit";

const NOW = 1_000_000;
const VALUE = { original_text: "cached" } as unknown as AuditResponse;

beforeEach(() => {
  resetAuditCache();
});

describe("auditCacheKey", () => {
  it("is stable for the same text and model", () => {
    expect(auditCacheKey("same text", "model-a")).toBe(
      auditCacheKey("same text", "model-a"),
    );
  });

  it("changes with the text or the model", () => {
    const base = auditCacheKey("same text", "model-a");
    expect(auditCacheKey("other text", "model-a")).not.toBe(base);
    expect(auditCacheKey("same text", "model-b")).not.toBe(base);
  });

  it("is a SHA-256 hex digest, not the raw text", () => {
    const key = auditCacheKey("secret client text", "model-a");
    expect(key).toMatch(/^[a-f0-9]{64}$/);
    expect(key).not.toContain("secret");
  });
});

describe("audit cache", () => {
  it("returns a stored audit", () => {
    writeAuditCache("key", VALUE, NOW);
    expect(readAuditCache("key", NOW + 1)).toBe(VALUE);
  });

  it("expires entries after the TTL", () => {
    writeAuditCache("key", VALUE, NOW);
    expect(readAuditCache("key", NOW + AUDIT_CACHE_TTL_MS - 1)).toBe(VALUE);
    expect(readAuditCache("key", NOW + AUDIT_CACHE_TTL_MS)).toBeNull();
    expect(auditCacheSize()).toBe(0);
  });

  it("evicts the least recently used entry at capacity", () => {
    for (let index = 0; index < MAX_AUDIT_CACHE_ENTRIES; index += 1) {
      writeAuditCache(`key-${index}`, VALUE, NOW);
    }
    expect(auditCacheSize()).toBe(MAX_AUDIT_CACHE_ENTRIES);

    // Touch key-0 so key-1 becomes the oldest.
    expect(readAuditCache("key-0", NOW)).toBe(VALUE);
    writeAuditCache("key-new", VALUE, NOW);

    expect(auditCacheSize()).toBe(MAX_AUDIT_CACHE_ENTRIES);
    expect(readAuditCache("key-0", NOW)).toBe(VALUE);
    expect(readAuditCache("key-1", NOW)).toBeNull();
    expect(readAuditCache("key-new", NOW)).toBe(VALUE);
  });

  it("drops expired entries before evicting live ones", () => {
    for (let index = 0; index < MAX_AUDIT_CACHE_ENTRIES; index += 1) {
      writeAuditCache(`key-${index}`, VALUE, NOW);
    }

    writeAuditCache("fresh", VALUE, NOW + AUDIT_CACHE_TTL_MS);

    expect(auditCacheSize()).toBe(1);
    expect(readAuditCache("fresh", NOW + AUDIT_CACHE_TTL_MS)).toBe(VALUE);
  });
});
