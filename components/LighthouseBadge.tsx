import { FaTachometerAlt } from 'react-icons/fa';

type LighthouseBadgeProps = {
  performance: number;
  accessibility: number;
  bestPractices: number;
  seo: number;
  /** Optional Agentic Browsing score; omitted when the audit did not include it. */
  agenticBrowsing?: number;
  /** URL of a published CI badge (Shields.io JSON or PNG). Renders an <img> when provided. */
  badgeUrl?: string;
};

// Proof-of-work Lighthouse badge. Scores reflect the last mobile audit of the
// live site (via PageSpeed Insights); update them after any significant
// change or a failing Core Web Vitals gate (see AGENTS.md).
const LighthouseBadge = ({
  performance,
  accessibility,
  bestPractices,
  seo,
  agenticBrowsing,
  badgeUrl,
}: LighthouseBadgeProps) => {
  const scores = [
    { label: 'Perf', value: performance },
    { label: 'A11y', value: accessibility },
    { label: 'Best practices', value: bestPractices },
    { label: 'SEO', value: seo },
    ...(agenticBrowsing === undefined
      ? []
      : [{ label: 'Agentic browsing', value: agenticBrowsing }]),
  ];

  return (
    <div
      className='inline-flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full border border-primary-200 bg-primary-50/60 px-4 py-2 text-center sm:gap-3 dark:border-border dark:bg-surface'
      aria-label={`Lighthouse scores — Performance ${performance}, Accessibility ${accessibility}, Best practices ${bestPractices}, SEO ${seo}${agenticBrowsing === undefined ? '' : `, Agentic browsing ${agenticBrowsing}`} out of 100`}
    >
      {badgeUrl && (
        <img
          src={badgeUrl}
          alt='Published lighthouse result — CI auto-published from main'
          className='h-8 w-auto shrink-0'
        />
      )}
      <FaTachometerAlt
        className='h-4 w-4 shrink-0 text-primary-600 dark:text-primary-300'
        aria-hidden='true'
      />
      <span className='font-mono text-xs uppercase tracking-[0.08em] text-ink-500 dark:text-ink-400'>
        Lighthouse
      </span>
      <span className='hidden h-4 w-px bg-ink-300 dark:bg-ink-600 sm:block' />
      <ul className='flex flex-wrap items-center justify-center gap-x-2 gap-y-1 font-mono text-xs'>
        {scores.map(({ label, value }) => (
          <li
            key={label}
            className='flex items-center gap-1'
            title={`${label}: ${value}/100`}
          >
            <span className='text-ink-600 dark:text-ink-400'>{label}</span>
            <span className='font-semibold text-ink-800 dark:text-ink-100'>
              {value}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default LighthouseBadge;
