import { checkRateLimit } from './rate-limit';

// Two windows per chat route, because they defend different things. The
// per-minute cap stops a burst; the per-day cap bounds what one IP can consume
// across the whole reset period. The daily one matters because Groq's quota is
// per model and per day: without it, a single visitor could burn the day's
// budget in a few minutes and every real user after them gets a 429.
//
// Counters live in Upstash Redis via lib/rate-limit (shared across serverless
// instances, survives cold starts). Every window gets its own scope so the
// routes never share a key with each other or with the contact form.
export const MINUTE_WINDOW_MS = 60_000;
export const DAY_WINDOW_MS = 24 * 60 * 60_000;

export const CHAT_MAX_PER_MINUTE = 10;
export const CHAT_MAX_PER_DAY = 40;

export const OPENUI_MAX_PER_MINUTE = 6;
export const OPENUI_MAX_PER_DAY = 30;

export type ChatRateVerdict = 'ok' | 'minute' | 'day';

export type ChatRatePolicy = {
  /** Counter namespace, e.g. `chat` or `openui`. */
  scope: 'chat' | 'openui';
  maxPerMinute: number;
  maxPerDay: number;
};

export const CHAT_RATE_POLICY: ChatRatePolicy = {
  scope: 'chat',
  maxPerMinute: CHAT_MAX_PER_MINUTE,
  maxPerDay: CHAT_MAX_PER_DAY,
};

export const OPENUI_RATE_POLICY: ChatRatePolicy = {
  scope: 'openui',
  maxPerMinute: OPENUI_MAX_PER_MINUTE,
  maxPerDay: OPENUI_MAX_PER_DAY,
};

/**
 * Records a request against the caller's two windows and reports which one,
 * if any, it just exceeded. The day window is checked first so a day-blocked
 * caller keeps getting the "limit for today" message without burning minute
 * quota.
 *
 * If the shared counter store is unavailable the request is allowed and the
 * error is logged: the chat widget staying up matters more than best-effort
 * quota protection during an Upstash outage.
 */
export async function checkChatRateLimit(
  ip: string,
  policy: ChatRatePolicy
): Promise<ChatRateVerdict> {
  try {
    const day = await checkRateLimit({
      ip,
      scope: `${policy.scope}:day`,
      windowMs: DAY_WINDOW_MS,
      max: policy.maxPerDay,
    });
    if (!day.allowed) return 'day';

    const minute = await checkRateLimit({
      ip,
      scope: `${policy.scope}:minute`,
      windowMs: MINUTE_WINDOW_MS,
      max: policy.maxPerMinute,
    });
    if (!minute.allowed) return 'minute';

    return 'ok';
  } catch (error) {
    console.error('Chat rate-limit store error; allowing request:', error);
    return 'ok';
  }
}
