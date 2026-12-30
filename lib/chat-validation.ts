import type { UIMessage } from 'ai';

export const MAX_CHAT_MESSAGE_CHARS = 500;

export type ChatPromptValidation =
  | { ok: true; message: UIMessage }
  | { ok: false; error: 'missing' | 'role' | 'length' };

/**
 * Validates and sanitizes the single user turn the chat routes forward to the
 * model.
 *
 * Only the final message is inspected, so it MUST be a user message: if a
 * client appends a short assistant/system message after a long user prompt,
 * the old "last message" length check passed while the route still shipped
 * everything from the last user message onward. This helper rejects that
 * shape and returns a clean text-only user message built from the validated
 * text parts, so non-text parts (files, tool output) cannot ride along.
 */
export function validateChatPrompt(messages: unknown): ChatPromptValidation {
  if (!Array.isArray(messages) || messages.length === 0) {
    return { ok: false, error: 'missing' };
  }

  const last = messages[messages.length - 1] as Partial<UIMessage> | null;
  if (
    !last ||
    typeof last !== 'object' ||
    last.role !== 'user' ||
    !Array.isArray(last.parts)
  ) {
    return { ok: false, error: 'role' };
  }

  const text = last.parts
    .filter(
      (part): part is { type: 'text'; text: string } =>
        typeof part === 'object' &&
        part !== null &&
        (part as { type?: unknown }).type === 'text' &&
        typeof (part as { text?: unknown }).text === 'string'
    )
    .map((part) => part.text)
    .join(' ')
    .trim();

  if (!text || text.length > MAX_CHAT_MESSAGE_CHARS) {
    return { ok: false, error: 'length' };
  }

  return {
    ok: true,
    message: {
      id:
        typeof last.id === 'string' && last.id.length > 0
          ? last.id
          : 'user-message',
      role: 'user',
      parts: [{ type: 'text', text }],
    } as UIMessage,
  };
}
