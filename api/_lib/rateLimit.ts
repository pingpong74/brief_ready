import type { IncomingMessage } from "node:http";

/**
 * Best-effort, in-memory abuse protection for the audit endpoint.
 *
 * Serverless instances do not share memory, so this is a speed bump rather than
 * a hard guarantee. It stops a single client (or a runaway script) from
 * draining the provider quota in a loop; put Vercel Firewall or a shared store
 * (for example Upstash) in front of it for real production limits.
 */
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 10;
const MAX_REQUESTS_PER_DAY = 200;

const buckets = new Map<string, number[]>();
let dailyKey = "";
let dailyCount = 0;

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}

function pruneBucket(timestamps: number[], now: number): number[] {
  const cutoff = now - WINDOW_MS;
  let index = 0;
  while (index < timestamps.length && timestamps[index] <= cutoff) {
    index += 1;
  }
  return index === 0 ? timestamps : timestamps.slice(index);
}

function secondsUntilUtcMidnight(now: number): number {
  const date = new Date(now);
  const nextMidnight = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate() + 1,
  );
  return Math.max(1, Math.ceil((nextMidnight - now) / 1_000));
}

function syncDailyCounter(now: number): void {
  const key = new Date(now).toISOString().slice(0, 10);
  if (key !== dailyKey) {
    dailyKey = key;
    dailyCount = 0;
  }
}

/**
 * Records one request for `key` and reports whether it may proceed.
 * Pass `now` in tests to make the window deterministic.
 */
export function checkRateLimit(
  key: string,
  now: number = Date.now(),
): RateLimitResult {
  syncDailyCounter(now);

  if (dailyCount >= MAX_REQUESTS_PER_DAY) {
    return {
      allowed: false,
      limit: MAX_REQUESTS_PER_WINDOW,
      remaining: 0,
      retryAfterSeconds: secondsUntilUtcMidnight(now),
    };
  }

  const timestamps = pruneBucket(buckets.get(key) ?? [], now);

  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    buckets.set(key, timestamps);
    const oldest = timestamps[0] ?? now;
    return {
      allowed: false,
      limit: MAX_REQUESTS_PER_WINDOW,
      remaining: 0,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((oldest + WINDOW_MS - now) / 1_000),
      ),
    };
  }

  timestamps.push(now);
  buckets.set(key, timestamps);
  dailyCount += 1;

  // Keep the map from growing without bound on a long-lived instance.
  if (buckets.size > 5_000) {
    for (const [bucketKey, entries] of buckets) {
      if (entries.every((timestamp) => timestamp <= now - WINDOW_MS)) {
        buckets.delete(bucketKey);
      }
    }
  }

  return {
    allowed: true,
    limit: MAX_REQUESTS_PER_WINDOW,
    remaining: MAX_REQUESTS_PER_WINDOW - timestamps.length,
    retryAfterSeconds: 0,
  };
}

/** Clears all limiter state. Intended for tests. */
export function resetRateLimitState(): void {
  buckets.clear();
  dailyKey = "";
  dailyCount = 0;
}

/** Best-effort client identity for the limiter (Vercel sets x-forwarded-for). */
export function getClientKey(req: IncomingMessage): string {
  const headers = req.headers ?? {};
  const forwarded = headers["x-forwarded-for"];
  const first = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  const fromHeader = first?.split(",")[0]?.trim();

  if (fromHeader) return fromHeader;

  const remote = req.socket?.remoteAddress?.trim();
  return remote || "unknown";
}
