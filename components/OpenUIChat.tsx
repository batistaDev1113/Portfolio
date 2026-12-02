'use client';

import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import {
  Renderer,
  BuiltinActionType,
  type ActionEvent,
} from '@openuidev/react-lang';
import { useCallback, useEffect, useRef, useState } from 'react';
import { library } from '../lib/openui';

/**
 * Generative-UI resume assistant.
 *
 * Deliberately a separate surface from ResumeChatbotDialog: generated UI needs
 * width, and the existing 320x220 popup cannot show cards or timelines. This
 * one is a full-height panel. The old bot is untouched and still served by
 * /api/chat; this talks to /api/chat-openui.
 */

const chatTransport = new DefaultChatTransport({ api: '/api/chat-openui' });

const SUGGESTED = [
  { label: 'Tech stack', prompt: 'What technologies does Yunior work with?' },
  { label: 'Projects', prompt: 'Tell me about his projects.' },
  { label: 'Experience', prompt: 'What is his work experience?' },
  {
    label: 'Hire him?',
    prompt: 'Would you hire him as a senior frontend engineer?',
  },
];

function describeError(error: Error): string {
  const msg = error.message || '';
  if (msg.includes('503') || msg.includes('not configured')) {
    return 'Generative UI is not configured yet. Add THESYS_API_KEY to enable it.';
  }
  if (msg.includes('429')) {
    return 'Too many requests. Please try again in a minute.';
  }
  return 'Something went wrong. Please try again.';
}

export default function OpenUIChat({ onClose }: { onClose?: () => void }) {
  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  const { messages, sendMessage, status, error } = useChat({
    transport: chatTransport,
  });

  const isLoading = status === 'streaming' || status === 'submitted';

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isLoading) return;
      sendMessage({ text: trimmed });
      setInput('');
    },
    [isLoading, sendMessage]
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      handleSend(input);
    },
    [handleSend, input]
  );

  /**
   * Buttons and links inside generated UI do nothing without this. A click is
   * sent back as a new user turn so the model can react to it.
   */
  const onAction = useCallback(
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

  return (
    <div className='flex h-full w-full flex-col overflow-hidden rounded-xl border border-ink-200 bg-light-surface shadow-2xl dark:border-border dark:bg-ink-800'>
      <div className='flex items-center justify-between border-b border-ink-200 px-4 py-3 dark:border-border'>
        <div>
          <p className='text-sm font-semibold text-ink-900 dark:text-white'>
            Ask about Yunior
          </p>
          <p className='text-[11px] text-ink-500 dark:text-ink-400'>
            Answers render as live components
          </p>
        </div>
        {onClose && (
          <button
            type='button'
            onClick={onClose}
            aria-label='Close'
            className='cursor-pointer rounded-lg px-2 py-1 text-ink-500 hover:bg-ink-100 dark:text-ink-400 dark:hover:bg-ink-700'
          >
            ✕
          </button>
        )}
      </div>

      <div
        ref={scrollRef}
        className='flex flex-1 flex-col gap-3 overflow-y-auto p-4'
      >
        {messages.length === 0 ? (
          <div className='rounded-xl bg-ink-100 px-3 py-2 text-[13px] leading-5 text-ink-700 dark:bg-ink-700 dark:text-ink-200'>
            Hi, I can answer questions about Yunior&apos;s experience and
            projects. What would you like to know?
          </div>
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
                  <Renderer
                    key={i}
                    response={part.text}
                    library={library}
                    isStreaming={isLoading}
                    onAction={onAction}
                  />
                );
              })}
            </div>
          ))
        )}
        {isLoading && (
          <div className='self-start text-[13px] text-ink-500 dark:text-ink-300'>
            <span className='animate-pulse motion-reduce:animate-none'>
              Thinking…
            </span>
          </div>
        )}
        {error && (
          <div
            role='alert'
            className='rounded-xl bg-danger-50 px-3 py-2 text-[13px] text-danger-700 dark:bg-danger-900/20 dark:text-danger-400'
          >
            {describeError(error)}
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
            className='cursor-pointer rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700 transition-colors hover:bg-primary-100 disabled:opacity-50 dark:border-primary-800 dark:bg-primary-900/20 dark:text-primary-300'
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
