/** @jest-environment node */

import { afterAll, beforeAll, describe, expect, test } from '@jest/globals';

import { POST } from '../app/api/contact/route';

/**
 * Regression net for /api/contact's request-validation branch. Captures the
 * SWC-compiled behavior so a future babel-toolchain or SWC-version pin
 * regression surfaces as a test failure here instead of a prod 500.
 *
 * Per app/api/contact/route.ts the validation chain is:
 *   1. MAILJET_API_KEY / MAILJET_SECRET_KEY env check  -> if missing: 500
 *   2. Body parsed and field-validated                 -> if any of
 *      full_name/email/textarea is missing: 400 + { error: 'Missing required fields' }
 *   3. (out of scope for this net) Mailjet API call   -> success 200 / fail 500
 *
 * Tests in this file deliberately target step 2 only \u2014 the validation branch
 * that has no external dependencies (no fetch, no Mailjet credentials) so the
 * test surface is minimal and CI-stable.
 */

const SAVED_API_KEY = process.env.MAILJET_API_KEY;
const SAVED_SECRET_KEY = process.env.MAILJET_SECRET_KEY;
const realFetch = global.fetch;

beforeAll(() => {
  // Validation tests must never contact Mailjet, even with fake credentials.
  // Valid-message cases exercise the route's generic service-error boundary.
  global.fetch = async () => {
    throw new Error('External requests are blocked in contact route tests');
  };

  // Pre-set MAILJET env so the route reaches the body-validation branch
  // instead of returning 500 'Email service not configured'.
  process.env.MAILJET_API_KEY = 'test-fake-not-real';
  process.env.MAILJET_SECRET_KEY = 'test-fake-not-real';
});

afterAll(() => {
  global.fetch = realFetch;
  if (SAVED_API_KEY !== undefined) process.env.MAILJET_API_KEY = SAVED_API_KEY;
  if (SAVED_SECRET_KEY !== undefined)
    process.env.MAILJET_SECRET_KEY = SAVED_SECRET_KEY;
});

// Each request gets its own x-forwarded-for value. The route rate-limits to 5
// requests per IP per hour, and without a distinct IP every test after the
// fifth would receive a 429 instead of the branch it is asserting on.
let requestCounter = 0;
const nextIp = (): string => `10.0.0.${++requestCounter}`;

const buildRequest = (body: unknown): Request =>
  new Request('http://localhost:3000/api/contact', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-forwarded-for': nextIp(),
    },
    body: JSON.stringify(body),
  });

const buildRawRequest = (rawBody: string): Request =>
  new Request('http://localhost:3000/api/contact', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-forwarded-for': nextIp(),
    },
    body: rawBody,
  });

interface ErrorBody {
  error: string;
}

describe('POST /api/contact \u2014 field validation', () => {
  test.each([
    { label: 'full_name', body: { email: 'x@y.z', textarea: 'hi' } },
    { label: 'email', body: { full_name: 'Test User', textarea: 'hi' } },
    {
      label: 'textarea',
      body: { full_name: 'Test User', email: 'test@example.com' },
    },
    { label: 'all fields', body: {} },
  ])(
    'returns 400 with { error: "Missing required fields" } when $label is missing',
    async ({ body }) => {
      const response = await POST(buildRequest(body));
      expect(response.status).toBe(400);
      const result = (await response.json()) as ErrorBody;
      expect(result).toEqual({ error: 'Missing required fields' });
    }
  );
});

/**
 * A malformed body used to throw inside req.json(), fall through to the outer
 * catch, and return 500 \u2014 reporting a client error as a server fault.
 */
describe('POST /api/contact \u2014 malformed body', () => {
  test('returns 400, not 500, for unparseable JSON', async () => {
    const response = await POST(buildRawRequest('{not json'));
    expect(response.status).toBe(400);
    const result = (await response.json()) as ErrorBody;
    expect(result).toEqual({ error: 'Malformed request body' });
  });

  test('returns 400 for a JSON body that is not an object', async () => {
    const response = await POST(buildRawRequest('"just a string"'));
    expect(response.status).toBe(400);
    const result = (await response.json()) as ErrorBody;
    expect(result).toEqual({ error: 'Malformed request body' });
  });
});

/**
 * Out-of-range input is rejected with a specific 400 rather than being
 * silently sliced to fit. Silent truncation returned 200 and dropped the
 * visitor's text with no signal to them.
 */
describe('POST /api/contact \u2014 length bounds', () => {
  const valid = {
    full_name: 'Test User',
    email: 'test@example.com',
    textarea: 'hello there',
  };

  test.each([
    {
      label: 'name over 100 chars',
      body: { ...valid, full_name: 'a'.repeat(101) },
      error: 'Name cannot exceed 100 characters',
    },
    {
      label: 'name under 2 chars',
      body: { ...valid, full_name: 'a' },
      error: 'Name must be at least 2 characters',
    },
    {
      label: 'message over 5000 chars',
      body: { ...valid, textarea: 'a'.repeat(5_001) },
      error: 'Message cannot exceed 5000 characters',
    },
    {
      label: 'message under 10 chars',
      body: { ...valid, textarea: 'short' },
      error: 'Message must be at least 10 characters',
    },
    {
      label: 'invalid email',
      body: { ...valid, email: 'not-an-email' },
      error: 'Please enter a valid email address',
    },
  ])('returns 400 when $label', async ({ body, error }) => {
    const response = await POST(buildRequest(body));
    expect(response.status).toBe(400);
    const result = (await response.json()) as ErrorBody;
    expect(result).toEqual({ error });
  });
});

/**
 * Rate limiting uses a shared fixed window (Upstash Redis in production;
 * in-memory dev fallback locally). Reusing the same IP hits the cap within
 * one window, so requests 4–6 should be rejected with 429.
 */
describe('POST /api/contact — rate limiting', () => {
  const ip = '10.0.0.99';

  const buildSameIpRequest = (body: unknown): Request =>
    new Request('http://localhost:3000/api/contact', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': ip,
      },
      body: JSON.stringify(body),
    });

  const valid = {
    full_name: 'Test User',
    email: 'test@example.com',
    textarea: 'hello there',
  };

  test('allows up to 5 requests per IP per window, then returns 429', async () => {
    // First 5 requests should pass validation (they may hit 500 for missing
    // Mailjet config, but never 429).
    for (let i = 0; i < 5; i++) {
      const response = await POST(buildSameIpRequest(valid));
      expect(response.status).not.toBe(429);
    }

    // The 6th request should be rate limited.
    const response = await POST(buildSameIpRequest(valid));
    expect(response.status).toBe(429);
    const result = (await response.json()) as ErrorBody;
    expect(result.error).toBe('Too many messages. Please try again later.');
  });

  test('includes X-RateLimit-Remaining header on allowed requests', async () => {
    // Use a fresh IP so we don't collide with the cap test above.
    const freshIp = '10.0.0.98';
    const response = await POST(
      new Request('http://localhost:3000/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': freshIp,
        },
        body: JSON.stringify(valid),
      })
    );
    expect(response.status).not.toBe(429);
    expect(response.headers.get('X-RateLimit-Remaining')).not.toBeNull();
  });
});
