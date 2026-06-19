import { describe, expect, it } from "vitest";
import {
  RATE_LIMIT_MAX,
  RATE_LIMIT_WINDOW_MS,
  checkRateLimit,
  clientKeyFromHeaders,
} from "./rate-limit";

describe("checkRateLimit", () => {
  it("allows the first RATE_LIMIT_MAX requests in a window", () => {
    const store = new Map();
    const now = 1_000_000;
    for (let i = 0; i < RATE_LIMIT_MAX; i++) {
      const res = checkRateLimit("ip-a", now, store);
      expect(res.allowed).toBe(true);
      expect(res.remaining).toBe(RATE_LIMIT_MAX - 1 - i);
    }
  });

  it("rejects the request that exceeds the limit with a Retry-After", () => {
    const store = new Map();
    const now = 1_000_000;
    for (let i = 0; i < RATE_LIMIT_MAX; i++) checkRateLimit("ip-a", now, store);

    const blocked = checkRateLimit("ip-a", now, store);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBe(RATE_LIMIT_WINDOW_MS / 1000);
  });

  it("resets after the window elapses", () => {
    const store = new Map();
    const now = 1_000_000;
    for (let i = 0; i < RATE_LIMIT_MAX; i++) checkRateLimit("ip-a", now, store);
    expect(checkRateLimit("ip-a", now, store).allowed).toBe(false);

    const afterWindow = now + RATE_LIMIT_WINDOW_MS;
    const fresh = checkRateLimit("ip-a", afterWindow, store);
    expect(fresh.allowed).toBe(true);
    expect(fresh.remaining).toBe(RATE_LIMIT_MAX - 1);
  });

  it("tracks keys independently", () => {
    const store = new Map();
    const now = 1_000_000;
    for (let i = 0; i < RATE_LIMIT_MAX; i++) checkRateLimit("ip-a", now, store);
    expect(checkRateLimit("ip-a", now, store).allowed).toBe(false);
    // A different client is unaffected.
    expect(checkRateLimit("ip-b", now, store).allowed).toBe(true);
  });

  it("rounds Retry-After up to whole seconds, at least 1", () => {
    const store = new Map();
    const start = 0;
    for (let i = 0; i < RATE_LIMIT_MAX; i++) checkRateLimit("ip-a", start, store);
    // 500ms before the window closes → ceil(0.5) = 1.
    const blocked = checkRateLimit("ip-a", RATE_LIMIT_WINDOW_MS - 500, store);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(1);
  });
});

describe("clientKeyFromHeaders", () => {
  it("uses the first hop of x-forwarded-for", () => {
    const headers = new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" });
    expect(clientKeyFromHeaders(headers)).toBe("203.0.113.7");
  });

  it("falls back to 'unknown' when the header is absent or empty", () => {
    expect(clientKeyFromHeaders(new Headers())).toBe("unknown");
    expect(clientKeyFromHeaders(new Headers({ "x-forwarded-for": "" }))).toBe("unknown");
  });
});
