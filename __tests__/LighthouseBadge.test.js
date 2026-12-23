import { render } from '@testing-library/react';
import LighthouseBadge from '../components/LighthouseBadge';

const base = {
  performance: 99,
  accessibility: 100,
  bestPractices: 100,
  seo: 100,
};

describe('LighthouseBadge', () => {
  it('does not show an agentic score when none is provided', () => {
    const { container, getByLabelText } = render(<LighthouseBadge {...base} />);
    expect(getByLabelText(/Lighthouse scores — Performance 99/)).toBeTruthy();
    expect(container.textContent).not.toContain('Agentic');
  });

  it('shows the agentic browsing score when provided', () => {
    const { getByLabelText, getByTitle } = render(
      <LighthouseBadge {...base} agenticBrowsing={100} />
    );
    expect(getByLabelText(/Agentic browsing 100/)).toBeTruthy();
    expect(getByTitle('Agentic browsing: 100/100')).toBeTruthy();
  });

  it('renders the published CI badge image when badgeUrl is provided', () => {
    const { getByRole } = render(
      <LighthouseBadge {...base} badgeUrl='/lighthouse/badge.json' />
    );
    const img = getByRole('img', { name: /published lighthouse result/i });
    expect(img.getAttribute('src')).toBe('/lighthouse/badge.json');
  });

  it('renders no published badge image when badgeUrl is absent', () => {
    const { queryByRole } = render(<LighthouseBadge {...base} />);
    expect(queryByRole('img')).toBeNull();
  });

  it('shows the audit viewport/date and links to its source report', () => {
    const { getByText, getByRole } = render(
      <LighthouseBadge
        {...base}
        auditedAt='2026-11-20T21:57:45.986Z'
        formFactor='mobile'
        reportUrl='/lighthouse-report'
      />
    );

    expect(getByRole('group', { name: /Lighthouse scores/ })).toBeTruthy();
    expect(getByText(/Mobile snapshot/)).toBeTruthy();
    expect(getByText('Nov 20, 2026').getAttribute('datetime')).toBe(
      '2026-11-20T21:57:45.986Z'
    );
    expect(
      getByRole('link', { name: /View Lighthouse audit report/ }).getAttribute(
        'href'
      )
    ).toBe('/lighthouse-report');
  });
});
