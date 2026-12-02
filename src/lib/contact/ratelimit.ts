import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/** 5 messages per IP per 10 minutes. */
const LIMIT = 5;
const WINDOW_MS = 10 * 60 * 1000;

export type LimitResult = { allowed: boolean; resetMs: number };

/*
 * Two backends, chosen by environment:
 * - Upstash Redis (UPSTASH_REDIS_REST_URL + _TOKEN set): shared across Vercel's serverless
 *   instances, so the limit holds in production.
 * - In-memory fallback: fine for local dev, but each serverless instance has its own memory,
 *   so in production it is only a soft limit.
 */
const upstash =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Ratelimit({
        redis: Redis.fromEnv(),
        limiter: Ratelimit.slidingWindow(LIMIT, "10 m"),
        prefix: "rz-contact",
      })
    : null;

const hits = new Map<string, number[]>();

export function memoryLimit(key: string, now = Date.now()): LimitResult {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) {
    hits.set(key, recent);
    return { allowed: false, resetMs: recent[0]! + WINDOW_MS - now };
  }
  recent.push(now);
  hits.set(key, recent);
  // Keep the map small: drop keys whose hits have all expired.
  if (hits.size > 5000) {
    for (const [k, ts] of hits) if (ts.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  }
  return { allowed: true, resetMs: 0 };
}

export async function rateLimit(key: string): Promise<LimitResult> {
  if (!upstash) return memoryLimit(key);
  const { success, reset } = await upstash.limit(key);
  return { allowed: success, resetMs: Math.max(0, reset - Date.now()) };
}
