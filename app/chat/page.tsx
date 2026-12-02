import type { Metadata } from 'next';
import Link from 'next/link';
import OpenUIChat from '../../components/OpenUIChat';

export const metadata: Metadata = {
  title: 'Ask about Yunior — Generative UI',
  description:
    'Ask questions about Yunior Batista and get answers rendered as live interface components.',
  robots: { index: false, follow: false },
};

export default function ChatPage() {
  return (
    <main
      id='main-content'
      className='mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-4 px-4 py-8'
    >
      <header className='flex items-center justify-between gap-4'>
        <div>
          <p className='eyebrow'>{'// generative ui'}</p>
          <h1 className='fluid-subtitle mt-1 text-2xl font-semibold text-ink-900 dark:text-white'>
            Ask about Yunior
          </h1>
          <p className='mt-1 text-sm text-ink-600 dark:text-ink-400'>
            Answers are generated as live components rather than paragraphs.
          </p>
        </div>
        <Link
          href='/'
          className='shrink-0 rounded-lg border border-ink-200 px-3 py-1.5 text-sm font-medium text-ink-700 transition-colors hover:border-primary-500 hover:text-primary-600 dark:border-border dark:text-ink-300'
        >
          Back
        </Link>
      </header>

      <div className='min-h-[70vh]'>
        <OpenUIChat />
      </div>
    </main>
  );
}
