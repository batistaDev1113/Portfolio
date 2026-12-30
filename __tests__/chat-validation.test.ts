/** @jest-environment node */

import { describe, expect, test } from '@jest/globals';
import { validateChatPrompt } from '../lib/chat-validation';

describe('validateChatPrompt', () => {
  test('accepts a user message and returns only its text parts', () => {
    const result = validateChatPrompt([
      {
        id: 'm1',
        role: 'user',
        parts: [
          { type: 'text', text: 'hello' },
          { type: 'file', url: 'https://example.com/x' },
        ],
      },
    ]);

    expect(result).toEqual({
      ok: true,
      message: {
        id: 'm1',
        role: 'user',
        parts: [{ type: 'text', text: 'hello' }],
      },
    });
  });

  test('returns only the final message, never earlier turns', () => {
    const result = validateChatPrompt([
      {
        id: 'm1',
        role: 'user',
        parts: [{ type: 'text', text: 'x'.repeat(5000) }],
      },
      { id: 'm2', role: 'user', parts: [{ type: 'text', text: 'latest' }] },
    ]);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.message.parts).toEqual([{ type: 'text', text: 'latest' }]);
    }
  });

  test('rejects a final assistant message', () => {
    expect(
      validateChatPrompt([
        { id: 'm1', role: 'user', parts: [{ type: 'text', text: 'long' }] },
        { id: 'm2', role: 'assistant', parts: [{ type: 'text', text: 'ok' }] },
      ])
    ).toEqual({ ok: false, error: 'role' });
  });

  test('rejects a final user message over 500 characters', () => {
    expect(
      validateChatPrompt([
        {
          id: 'm1',
          role: 'user',
          parts: [{ type: 'text', text: 'x'.repeat(501) }],
        },
      ])
    ).toEqual({ ok: false, error: 'length' });
  });

  test('rejects empty messages and empty text', () => {
    expect(validateChatPrompt([])).toEqual({ ok: false, error: 'missing' });
    expect(
      validateChatPrompt([
        { id: 'm1', role: 'user', parts: [{ type: 'text', text: '   ' }] },
      ])
    ).toEqual({ ok: false, error: 'length' });
  });
});
