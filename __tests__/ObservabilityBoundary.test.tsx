import { afterEach, describe, expect, test } from '@jest/globals';
import { renderToStaticMarkup } from 'react-dom/server';

// Keep `jest` global so SWC hoists these ESM mocks above imports.
declare const jest: typeof import('@jest/globals').jest;

jest.mock('@vercel/analytics/react', () => ({
  Analytics: () => <div data-testid='vercel-analytics' />,
}));

jest.mock('@vercel/speed-insights/next', () => ({
  SpeedInsights: () => <div data-testid='speed-insights' />,
}));

import ObservabilityBoundary from '../components/ObservabilityBoundary';

const originalVercel = process.env.VERCEL;

afterEach(() => {
  if (originalVercel === undefined) {
    delete process.env.VERCEL;
  } else {
    process.env.VERCEL = originalVercel;
  }
});

describe('observability environment boundary', () => {
  test('does not request Vercel analytics or vitals scripts outside Vercel', () => {
    delete process.env.VERCEL;

    const markup = renderToStaticMarkup(<ObservabilityBoundary />);

    expect(markup).not.toContain('data-testid="vercel-analytics"');
    expect(markup).not.toContain('data-testid="speed-insights"');
  });

  test('enables analytics and real-user vitals collection on Vercel', () => {
    process.env.VERCEL = '1';

    const markup = renderToStaticMarkup(<ObservabilityBoundary />);

    expect(markup).toContain('data-testid="vercel-analytics"');
    expect(markup).toContain('data-testid="speed-insights"');
  });
});
