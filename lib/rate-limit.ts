import { Redis } from '@upstash/redis';

// Fixed-window rate limiter. Uses Upstash Redis in production so the limit is
// shared across all serverless instances (a per-instance in-memory Map would
// reset on every cold start and not stop cross-instance abuse).
//
// Falls back to an in-memory Map in development when Upstash credentials are
// absent, so local development keeps working without secrets.
const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

const redis =
  REDIS_URL && REDIS_TOKEN
    ? new Redis({ url: REDIS_URL, token: REDIS_TOKEN })
    : null;

// Best-effort cleanup timer for the in-memory dev fallback so it doesn't grow
// unboundedly during long dev sessions.
const DEV_WINDOW_MS = 60 * 60_000;
const devHits = new Map<string, { count: number; ts: number }>();

function pruneDev() {
  const now = Date.now();
  for (const [key, hit] of devHits) {
    if (now - hit.ts > DEV_WINDOW_MS) devHits.delete(key);
  }
}

let devPruneScheduled = false;
function scheduleDevPrune() {
  if (devPruneScheduled) return;
  devPruneScheduled = true;
  const timer = setTimeout(() => {
    pruneDev();
    devPruneScheduled = false;
  }, DEV_WINDOW_MS);
  timer.unref();
}

/**
 * Returns `true` when the request is allowed, `false` when it is rate-limited.
 * `ip` is expected to be a normalized client identifier (e.g. first
 * `x-forwarded-for` value). `windowMs` and `max` define the fixed window.
 * `scope` namespaces the counter so independent callers/routes never share a
 * key (e.g. `chat:day` vs the contact form's default key).
 */
export async function checkRateLimit({
  ip,
  windowMs = 60 * 60_000,
  max = 5,
  scope,
}: {
  ip: string;
  windowMs?: number;
  max?: number;
  scope?: string;
}): Promise<{ allowed: boolean; remaining: number; reset: number }> {
  const now = Date.now();
  const key = scope ? `rl:${scope}:${ip}` : `rl:${ip}`;

  // Production path: shared fixed window in Upstash Redis.
  if (redis) {
    const current = await redis.incr(key);
    if (current === 1) {
      await redis.expire(key, Math.ceil(windowMs / 1000));
    }
    const ttl = await redis.ttl(key);
    const remaining = Math.max(0, max - current);
    const reset = now + (ttl > 0 ? ttl * 1000 : windowMs);
    return { allowed: current <= max, remaining, reset };
  }

  // Development fallback: per-instance in-memory Map. NOT shared across
  // instances — only use when Upstash is unavailable.
  if (!devPruneScheduled && devHits.size > 0) {
    scheduleDevPrune();
  }
  pruneDev();
  const hit = devHits.get(key);
  if (!hit || now - hit.ts > windowMs) {
    devHits.set(key, { count: 1, ts: now });
    return { allowed: true, remaining: max - 1, reset: now + windowMs };
  }
  hit.count += 1;
  const remaining = Math.max(0, max - hit.count);
  return { allowed: hit.count <= max, remaining, reset: hit.ts + windowMs };
}

/** Test hook: forget all in-memory fallback counters. */
export function __resetRateLimitStore(): void {
  devHits.clear();
  devPruneScheduled = false;
}
