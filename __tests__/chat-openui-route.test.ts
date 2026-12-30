/** @jest-environment node */

import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  test,
} from '@jest/globals';

// Type-only, same SWC hoisting caveat as chat-route.test.ts: importing `jest`
// would stop the jest.mock calls below from being hoisted.
declare const jest: typeof import('@jest/globals').jest;

jest.mock('ai', () => ({
  streamText: () => ({
    toUIMessageStreamResponse: () => new Response('ok'),
  }),
  convertToModelMessages: async (messages: unknown) => messages,
  wrapLanguageModel: (options: unknown) => options,
}));

jest.mock('@ai-sdk/openai', () => ({
  createOpenAI: () => ({ chat: () => ({}) }),
}));

jest.mock('@openuidev/lang-core', () => ({
  generateSystemPrompt: () => 'system',
}));

import { POST } from '../app/api/chat-openui/route';
import { __resetRateLimitStore } from '../lib/rate-limit';

const SAVED_GROQ = process.env.GROQ_API_KEY;
const SAVED_OPENROUTER = process.env.OPENROUTER_API_KEY;
const realFetch = global.fetch;

const FAKE_GROQ_KEY = 'test-fake-groq-not-real';

function buildRequest(body: unknown, ip = '10.1.0.1'): Request {
  return new Request('http://localhost:3000/api/chat-openui', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip },
    body: JSON.stringify(body),
  });
}

function userMessage(text: string) {
  return {
    id: 'msg-1',
    role: 'user' as const,
    parts: [{ type: 'text' as const, text }],
  };
}

let ipCounter = 0;
function nextIp(): string {
  ipCounter += 1;
  return `10.1.0.${ipCounter}`;
}

beforeAll(() => {
  process.env.GROQ_API_KEY = FAKE_GROQ_KEY;
  delete process.env.OPENROUTER_API_KEY;
});

afterAll(() => {
  const restore = (name: string, value: string | undefined) => {
    if (value === undefined) {
      delete process.env[name];
    } else {
      process.env[name] = value;
    }
  };
  restore('GROQ_API_KEY', SAVED_GROQ);
  restore('OPENROUTER_API_KEY', SAVED_OPENROUTER);
  global.fetch = realFetch;
});

afterEach(() => {
  process.env.GROQ_API_KEY = FAKE_GROQ_KEY;
  delete process.env.OPENROUTER_API_KEY;
  __resetRateLimitStore();
  global.fetch = realFetch;
});

describe('POST /api/chat-openui validation', () => {
  test('rejects a request whose last message is not from the user', async () => {
    const res = await POST(
      buildRequest(
        {
          messages: [
            userMessage('x'.repeat(5_000)),
            {
              id: 'msg-2',
              role: 'assistant',
              parts: [{ type: 'text', text: 'ok' }],
            },
          ],
        },
        nextIp()
      )
    );
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({
      error: 'Invalid message role',
    });
  });

  test('rejects a user message longer than 500 characters', async () => {
    const res = await POST(
      buildRequest({ messages: [userMessage('x'.repeat(501))] }, nextIp())
    );
    expect(res.status).toBe(400);
    await expect(res.json()).resolves.toEqual({
      error: 'Invalid message length',
    });
  });

  test('rate limits the 7th request inside one window', async () => {
    const ip = nextIp();

    for (let i = 0; i < 6; i += 1) {
      const res = await POST(buildRequest({ messages: [] }, ip));
      expect(res.status).toBe(400);
    }
    const blocked = await POST(buildRequest({ messages: [] }, ip));
    expect(blocked.status).toBe(429);
  });
});
