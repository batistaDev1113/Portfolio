'use client';

import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import {
  Renderer,
  BuiltinActionType,
  type ActionEvent,
} from '@openuidev/react-lang';
import type { ParseResult } from '@openuidev/lang-core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { library } from '../lib/openui';

const SUGGESTED = [
  { label: 'Frameworks?', prompt: 'What frameworks does Yunior use most?' },
  {
    label: 'Kanban project↗',
    prompt: 'Tell me about the Kanban board project',
  },
];

const EXAMPLE_PROMPT = "What's his experience with accessibility?";

const FALLBACK_ERROR =
  'Something went wrong. Please try again or email yuniorbatista1113@gmail.com';

const chatTransport = new DefaultChatTransport({ api: '/api/chat-openui' });

/**
 * The route returns a specific reason (quota vs. unavailable) but the AI SDK
 * surfaces it as an opaque Error. Map the known-safe phrases to plain copy so
 * "try again" is not shown when retrying cannot possibly help.
 */
function describeChatError(error: Error | undefined): string {
  const message = error?.message ?? '';
  if (/daily capacity|too many requests|chat limit for today/i.test(message)) {
    return 'The chat has reached its daily limit. Please try again tomorrow, or email yuniorbatista1113@gmail.com.';
  }
  if (/temporarily unavailable/i.test(message)) {
    return 'The chat model is briefly unavailable. Please try again in a moment.';
  }
  return FALLBACK_ERROR;
}

type ResumeChatbotDialogProps = {
  isOpen: boolean;
  onClose: () => void;
};

/**
 * Assistant replies are OpenUI Lang, rendered as components. A model that
 * ignores the instruction and answers in prose produces no root, so the raw
 * text is shown instead of an empty bubble. That fallback is the difference
 * between a degraded answer and a blank screen.
 */
function AssistantMessage({
  text,
  isStreaming,
  onAction,
}: {
  text: string;
  isStreaming: boolean;
  onAction: (event: ActionEvent) => void;
}) {
  const [hasRoot, setHasRoot] = useState<boolean | null>(null);

  const handleParseResult = useCallback((result: ParseResult | null) => {
    setHasRoot(Boolean(result?.root));
  }, []);

  // Prose fallback: nothing parsed once the stream has finished.
  if (!isStreaming && hasRoot === false) {
    return (
      <span className='text-[13px] leading-5 text-ink-700 dark:text-ink-200'>
        {text}
      </span>
    );
  }

  return (
    <Renderer
      response={text}
      library={library}
      isStreaming={isStreaming}
      onAction={onAction}
      onParseResult={handleParseResult}
    />
  );
}

export default function ResumeChatbotDialog({
  isOpen,
  onClose,
}: ResumeChatbotDialogProps) {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { messages, sendMessage, status, error } = useChat({
    transport: chatTransport,
  });

  const isLoading = status === 'streaming' || status === 'submitted';

  useEffect(() => {
    if (!isOpen) return;
    inputRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [isOpen, messages, isLoading]);

  const handleSend = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading) return;
      sendMessage({ text: trimmed });
      setInput('');
    },
    [isLoading, sendMessage]
  );

  /**
   * Buttons and links inside generated UI do nothing without this. A click is
   * sent back as a new user turn so the model can react to it.
   */
  const handleAction = useCallback(
    (event: ActionEvent) => {
      if (event.type === BuiltinActionType.ContinueConversation) {
        handleSend(event.humanFriendlyMessage);
      } else if (event.type === BuiltinActionType.OpenUrl) {
        const url = String(event.params?.url ?? '');
        if (url.startsWith('https://')) {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      }
    },
    [handleSend]
  );

  if (!isOpen) {
    return null;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend(input);
  };

  return (
    <div
      role='dialog'
      aria-label='Ask about Yunior chat'
      aria-modal='false'
      className='fixed bottom-6 right-6 z-50 flex w-[380px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl border border-ink-200 bg-light-surface shadow-2xl dark:border-border dark:bg-ink-800'
    >
      <div className='flex items-center justify-between border-b border-ink-200 px-4 py-3 dark:border-border'>
        <div>
          <p className='text-sm font-semibold text-ink-900 dark:text-white'>
            Ask about Yunior
          </p>
          <p className='text-[11px] text-ink-500 dark:text-ink-400'>
            Answers render as live components
          </p>
        </div>
        <button
          type='button'
          onClick={onClose}
          aria-label='Close chat'
          className='cursor-pointer rounded-lg px-2 py-1 text-ink-500 hover:bg-ink-100 dark:text-ink-400 dark:hover:bg-ink-700'
        >
          ✕
        </button>
      </div>

      {/* Taller than the old 220px: generated cards need room to be readable. */}
      <div
        ref={scrollRef}
        className='flex max-h-[60vh] min-h-55 flex-col gap-3 overflow-y-auto p-4'
      >
        {messages.length === 0 ? (
          <>
            <div className='max-w-[85%] self-start rounded-xl bg-ink-100 px-3 py-2 text-[13px] leading-5 text-ink-700 dark:bg-ink-700 dark:text-ink-200'>
              Hi, I can answer questions about Yunior&apos;s experience and
              projects. What would you like to know?
            </div>
            <div className='max-w-[85%] self-end rounded-xl bg-primary-50 px-3 py-2 text-[13px] leading-5 text-primary-800 dark:bg-primary-900/30 dark:text-primary-200'>
              {EXAMPLE_PROMPT}
            </div>
          </>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={
                m.role === 'user'
                  ? 'max-w-[85%] self-end rounded-xl bg-primary-50 px-3 py-2 text-[13px] leading-5 text-primary-800 dark:bg-primary-900/30 dark:text-primary-200'
                  : 'w-full self-start'
              }
            >
              {m.parts.map((part, i) => {
                if (part.type !== 'text') return null;
                if (m.role === 'user') {
                  return <span key={i}>{part.text}</span>;
                }
                return (
                  <AssistantMessage
                    key={i}
                    text={part.text}
                    isStreaming={isLoading}
                    onAction={handleAction}
                  />
                );
              })}
            </div>
          ))
        )}
        {isLoading && (
          <div className='max-w-[85%] self-start text-[13px] text-ink-500 dark:text-ink-300'>
            <span className='animate-pulse motion-reduce:animate-none'>
              Thinking…
            </span>
          </div>
        )}
        {error && (
          <div
            role='alert'
            className='max-w-[85%] self-start rounded-xl bg-danger-50 px-3 py-2 text-[13px] text-danger-700 dark:bg-danger-900/20 dark:text-danger-400'
          >
            {describeChatError(error)}
          </div>
        )}
      </div>

      <div className='flex flex-wrap gap-1.5 border-t border-ink-200 px-3 py-2 dark:border-border'>
        {SUGGESTED.map((s) => (
          <button
            type='button'
            key={s.label}
            onClick={() => handleSend(s.prompt)}
            disabled={isLoading}
            className='cursor-pointer rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700 transition-colors hover:bg-primary-100 disabled:opacity-50 dark:border-primary-800 dark:bg-primary-900/20 dark:text-primary-300 dark:hover:bg-primary-900/30'
          >
            {s.label}
          </button>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className='flex items-center gap-2 border-t border-ink-200 p-3 dark:border-border'
      >
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='Ask a question…'
          aria-label='Ask a question'
          className='flex-1 rounded-lg border border-ink-200 bg-white px-3 py-2 text-[13px] text-ink-900 outline-none focus:border-primary-400 focus:ring-2 focus:ring-primary-400/20 dark:border-border dark:bg-surface dark:text-ink-100'
        />
        <button
          type='submit'
          disabled={isLoading || !input.trim()}
          className='cursor-pointer rounded-lg bg-primary-600 px-3 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-primary-500 disabled:cursor-not-allowed disabled:opacity-50'
        >
          Send
        </button>
      </form>
    </div>
  );
}
