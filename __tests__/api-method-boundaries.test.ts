/** @jest-environment node */

import { describe, expect, test } from '@jest/globals';

// Keep Next.js's SWC mock hoisting intact: these ESM mocks must not depend on
// a local import of the Jest global during factory initialization.
declare const jest: typeof import('@jest/globals').jest;

jest.mock('ai', () => ({
  streamText: () => {
    throw new Error('AI providers must not run for unsupported methods');
  },
  convertToModelMessages: async (messages: unknown) => messages,
  wrapLanguageModel: (options: unknown) => options,
}));

jest.mock('@ai-sdk/openai', () => ({
  createOpenAI: () => {
    throw new Error('Provider setup must not run for unsupported methods');
  },
}));

jest.mock('@openuidev/lang-core', () => ({
  generateSystemPrompt: () => {
    throw new Error('OpenUI generation must not run for unsupported methods');
  },
}));

import * as contactRoute from '../app/api/contact/route';
import * as chatRoute from '../app/api/chat/route';
import * as openUiRoute from '../app/api/chat-openui/route';

const routes = [
  { pathname: '/api/contact', route: contactRoute },
  { pathname: '/api/chat', route: chatRoute },
  { pathname: '/api/chat-openui', route: openUiRoute },
].flatMap(({ pathname, route }) =>
  (['GET', 'HEAD'] as const).map((method) => ({
    pathname,
    method,
    handler: route[method] as unknown,
  }))
);

describe('POST-only API method boundaries', () => {
  test.each(routes)(
    '$method $pathname returns 405 with Allow: POST without invoking providers',
    async ({ handler }) => {
      if (typeof handler !== 'function') {
        throw new Error('Expected the concrete route to export this handler');
      }

      const response: Response = await handler();

      expect(response.status).toBe(405);
      expect(response.headers.get('Allow')).toBe('POST');
    }
  );
});
