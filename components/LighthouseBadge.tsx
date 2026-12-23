import { FaTachometerAlt, FaExternalLinkAlt } from 'react-icons/fa';

type LighthouseBadgeProps = {
  performance: number;
  accessibility: number;
  bestPractices: number;
  seo: number;
  /** Optional Agentic Browsing score; omitted when the audit did not include it. */
  agenticBrowsing?: number;
  /** URL of a published CI badge (Shields.io JSON or PNG). Renders an <img> when provided. */
  badgeUrl?: string;
  /** URL to the full Lighthouse report. When provided, the entire badge becomes a link. */
  reportUrl?: string;
  /** ISO timestamp from the Lighthouse report artifact. */
  auditedAt?: string;
  /** Device profile from the report's configSettings. */
  formFactor?: string;
};

// Dated, historical Lighthouse snapshot. Consumers supply values generated from
// one report artifact so scores, context, and the source link stay aligned.
const LighthouseBadge = ({
  performance,
  accessibility,
  bestPractices,
  seo,
  agenticBrowsing,
  badgeUrl,
  reportUrl,
  auditedAt,
  formFactor,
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

  const auditDate = auditedAt ? new Date(auditedAt) : undefined;
  const formattedAuditDate =
    auditDate && !Number.isNaN(auditDate.getTime())
      ? new Intl.DateTimeFormat('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          timeZone: 'UTC',
        }).format(auditDate)
      : undefined;
  const formFactorLabel = formFactor
    ? `${formFactor.charAt(0).toUpperCase()}${formFactor.slice(1)} snapshot`
    : undefined;

  const badgeContent = (
    <div className='inline-flex max-w-full flex-col items-center gap-2'>
      <div
        role='group'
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
      {(formFactorLabel || formattedAuditDate) && (
        <p className='text-xs text-ink-500 dark:text-ink-400'>
          {formFactorLabel}
          {formFactorLabel && formattedAuditDate && ' · '}
          {formattedAuditDate && (
            <time dateTime={auditedAt}>{formattedAuditDate}</time>
          )}
        </p>
      )}
    </div>
  );

  if (reportUrl) {
    return (
      <a
        href={reportUrl}
        target='_blank'
        rel='noopener noreferrer'
        className='inline-flex items-center gap-2 rounded-lg border border-ink-300 px-5 py-3 text-sm font-semibold text-ink-700 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-500 hover:text-primary-600 dark:border-ink-700 dark:text-ink-300 dark:hover:text-primary-300'
        aria-label='View Lighthouse audit report'
      >
        {badgeContent}
        <FaExternalLinkAlt
          className='h-3.5 w-3.5 shrink-0'
          aria-hidden='true'
        />
      </a>
    );
  }

  return badgeContent;
};

export default LighthouseBadge;
