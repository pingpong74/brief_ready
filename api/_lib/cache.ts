import { createHash } from "node:crypto";
import type { AuditResponse } from "../../src/types/audit";

/**
 * Short-lived, in-memory cache for completed audits.
 *
 * Serverless instances are ephemeral and not shared, so this is not a durable
 * store. It exists so that identical text (a re-audit with no edits, a reload,
 * or several visitors pasting the same sample) does not spend Gemini quota
 * again while the instance stays warm.
 *
 * Only verified, fully assembled audits are cached. The key is a hash, so raw
 * client text is never used as a map key or written anywhere.
 */
export const AUDIT_CACHE_TTL_MS = 60 * 60 * 1_000;
export const MAX_AUDIT_CACHE_ENTRIES = 200;

interface CacheEntry {
  value: AuditResponse;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();

/** Stable key for a normalized request and the model that produced it. */
export function auditCacheKey(text: string, model: string): string {
  return createHash("sha256")
    .update(model)
    .update("\u0000")
    .update(text)
    .digest("hex");
}

/** Returns a cached audit, refreshing its position for LRU eviction. */
export function readAuditCache(
  key: string,
  now: number = Date.now(),
): AuditResponse | null {
  const entry = cache.get(key);
  if (!entry) return null;

  if (entry.expiresAt <= now) {
    cache.delete(key);
    return null;
  }

  // Re-insert so the Map's insertion order tracks recent use.
  cache.delete(key);
  cache.set(key, entry);
  return entry.value;
}

function evict(now: number): void {
  if (cache.size < MAX_AUDIT_CACHE_ENTRIES) return;

  for (const [key, entry] of cache) {
    if (entry.expiresAt <= now) cache.delete(key);
  }

  while (cache.size >= MAX_AUDIT_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
}

/** Stores a verified audit. Expired entries are dropped before eviction. */
export function writeAuditCache(
  key: string,
  value: AuditResponse,
  now: number = Date.now(),
): void {
  if (!cache.has(key)) evict(now);
  cache.set(key, { value, expiresAt: now + AUDIT_CACHE_TTL_MS });
}

/** Clears the cache. Intended for tests. */
export function resetAuditCache(): void {
  cache.clear();
}

/** Current number of entries. Intended for tests. */
export function auditCacheSize(): number {
  return cache.size;
}
