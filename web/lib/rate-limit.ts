/**
 * In-process fixed-window rate limiter for the AI invoke path. State lives in a
 * module-level Map, so it is per-edge-instance — acceptable as an MVP guard
 * against runaway Bedrock cost; a distributed store (e.g. Vercel KV) would be the
 * next step if abuse is observed across edge nodes. The core takes an explicit
 * clock and store so it can be unit-tested deterministically.
 */

export const RATE_LIMIT_WINDOW_MS = 60_000;
export const RATE_LIMIT_MAX = 10;

interface Bucket {
  count: number;
  resetAt: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const defaultStore = new Map<string, Bucket>();

/**
 * Records a hit for `key` and reports whether it is allowed. `now` is epoch ms;
 * `store` is injectable for tests (defaults to the shared module-level map).
 */
export function checkRateLimit(
  key: string,
  now: number,
  store: Map<string, Bucket> = defaultStore,
): RateLimitResult {
  const bucket = store.get(key);

  // Start (or restart) the window.
  if (!bucket || now >= bucket.resetAt) {
    store.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, remaining: RATE_LIMIT_MAX - 1, retryAfterSeconds: 0 };
  }

  // Already at the limit within the current window — reject.
  if (bucket.count >= RATE_LIMIT_MAX) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  // Within the window and under the limit — count this request.
  const count = bucket.count + 1;
  store.set(key, { count, resetAt: bucket.resetAt });
  return { allowed: true, remaining: RATE_LIMIT_MAX - count, retryAfterSeconds: 0 };
}

/** Derive a client key from the forwarded-for chain (first hop) or fall back. */
export function clientKeyFromHeaders(headers: Headers): string {
  const first = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return first && first.length > 0 ? first : "unknown";
}
