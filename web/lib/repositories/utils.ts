/**
 * Retry helper for Aurora Serverless v2 "scale-to-zero" cold starts.
 *
 * When the cluster has scaled to zero ACUs, the first RDS Data API call after an
 * idle period fails while the cluster resumes (~15–30 s). Those failures are
 * transient, so we retry with a short back-off; any other error propagates
 * immediately so real bugs are not masked.
 *
 * The defaults match the documented contract (one retry, 500 ms back-off).
 * Latency-sensitive callers that must ride out a full cold start can pass a
 * higher `retries` count.
 */
const COLD_START_SIGNALS = [
  "Communications link failure",
  "timeout",
  "Database resumed",
  "DatabaseResumingException",
] as const;

function isColdStartError(err: unknown): boolean {
  if (err && typeof err === "object" && "name" in err) {
    if (String((err as { name?: unknown }).name) === "DatabaseResumingException") {
      return true;
    }
  }
  const message = err instanceof Error ? err.message : String(err);
  return COLD_START_SIGNALS.some((signal) => message.includes(signal));
}

export async function withRetry<T>(
  fn: () => Promise<T>,
  retries = 1,
  delayMs = 500,
): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (retries > 0 && isColdStartError(err)) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return withRetry(fn, retries - 1, delayMs * 2);
    }
    throw err;
  }
}
