import { afterEach, describe, expect, test } from '@jest/globals';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactNode } from 'react';
import RootLayout from '../app/layout';

// Keep `jest` global so SWC hoists the ESM mocks above imports.
declare const jest: typeof import('@jest/globals').jest;

jest.mock('@vercel/analytics/react', () => ({
  Analytics: () => <div data-testid='vercel-analytics' />,
}));

// The Vercel Speed Insights integration is ESM-only; the server-rendered
// boundary tests exercise the observability boundary separately.
jest.mock('@vercel/speed-insights/next', () => ({
  SpeedInsights: () => null,
}));

jest.mock('next/font/google', () => ({
  Inter: () => ({ variable: 'inter-variable', className: 'inter' }),
  JetBrains_Mono: () => ({ variable: 'mono-variable' }),
  Space_Grotesk: () => ({ variable: 'display-variable' }),
}));

jest.mock('../components/ResumeChatbot', () => () => null);
jest.mock('../components/ThemeProvider', () => {
  return function MockThemeProvider({ children }: { children: ReactNode }) {
    return <>{children}</>;
  };
});

const originalVercel = process.env.VERCEL;

afterEach(() => {
  if (originalVercel === undefined) {
    delete process.env.VERCEL;
  } else {
    process.env.VERCEL = originalVercel;
  }
});

describe('Vercel Analytics environment boundary', () => {
  test('does not mount Analytics outside Vercel', () => {
    delete process.env.VERCEL;

    const markup = renderToStaticMarkup(
      <RootLayout>
        <div />
      </RootLayout>
    );

    expect(markup).not.toContain('data-testid="vercel-analytics"');
  });

  test('mounts Analytics on Vercel', () => {
    process.env.VERCEL = '1';

    const markup = renderToStaticMarkup(
      <RootLayout>
        <div />
      </RootLayout>
    );

    expect(markup).toContain('data-testid="vercel-analytics"');
  });
});
