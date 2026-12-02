'use client';

import { createLibrary, defineComponent } from '@openuidev/react-lang';
import { z } from 'zod';

/**
 * OpenUI component library for the portfolio resume assistant.
 *
 * This is a custom library rather than the built-in `openuiLibrary` from
 * `@openuidev/react-ui`. Two reasons:
 *   1. react-ui pulls ~215 transitive packages (Radix, d3, katex, react-markdown)
 *      and drags in a low-severity katex advisory. This site already has a
 *      design system, so none of that is needed.
 *   2. The components below are domain-specific: they mirror the shapes in
 *      data/projects.json and portfolio.json, so the model answers with the
 *      site's own vocabulary instead of generic cards.
 *
 * Contract: the browser renders with this library, and the server prompts the
 * model with its spec. Both come from this one file. Regenerate the spec with
 * `npm run openui:spec` whenever a component changes.
 */

const cardShell =
  'rounded-xl border border-ink-200 bg-white p-3 dark:border-border dark:bg-surface';

const Paragraph = defineComponent({
  name: 'Paragraph',
  description:
    'A short prose answer. Use for direct questions that need one or two sentences and no structure.',
  props: z.object({
    text: z.string().describe('The sentence or two to show.'),
  }),
  component: ({ props }) => (
    <p className='text-[13px] leading-5 text-ink-700 dark:text-ink-200'>
      {props.text}
    </p>
  ),
});

const BulletList = defineComponent({
  name: 'BulletList',
  description:
    'A list of short points. Use when the answer is naturally several items, such as highlights or responsibilities.',
  props: z.object({
    items: z.array(z.string()).describe('One short point per entry.'),
  }),
  component: ({ props }) => (
    <ul className='list-disc space-y-1 pl-4 text-[13px] leading-5 text-ink-700 dark:text-ink-200'>
      {props.items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  ),
});

const SkillCard = defineComponent({
  name: 'SkillCard',
  description:
    'One technology or skill with how strongly it is evidenced. Use when the question is about a specific tool, language, or framework.',
  props: z.object({
    name: z.string().describe('The technology, e.g. "React" or "TypeScript".'),
    level: z
      .enum(['expert', 'strong', 'working'])
      .describe(
        'expert = 8+ years and led work with it; strong = regular production use; working = used but not a focus.'
      ),
    note: z
      .string()
      .optional()
      .describe('One short line of evidence, e.g. "8 years, current role".'),
  }),
  component: ({ props }) => (
    <div className={cardShell}>
      <div className='flex items-center justify-between gap-2'>
        <span className='text-[13px] font-semibold text-ink-900 dark:text-white'>
          {props.name}
        </span>
        <span className='rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-medium text-primary-700 dark:bg-primary-900/30 dark:text-primary-300'>
          {props.level}
        </span>
      </div>
      {props.note && (
        <p className='mt-1 text-[12px] leading-4 text-ink-600 dark:text-ink-400'>
          {props.note}
        </p>
      )}
    </div>
  ),
});

const ProjectCard = defineComponent({
  name: 'ProjectCard',
  description:
    'One project from the portfolio, with its outcome. Use when the question is about a specific project or shipped work.',
  props: z.object({
    name: z.string().describe('The project name.'),
    description: z.string().describe('One sentence on what it is.'),
    impact: z
      .string()
      .optional()
      .describe('The measurable outcome, e.g. "50% fewer defects".'),
    technologies: z
      .array(z.string())
      .optional()
      .describe('Stack tags, e.g. ["Next.js", "TypeScript"].'),
    url: z
      .string()
      .optional()
      .describe('Live demo URL, only when the project has one.'),
  }),
  component: ({ props }) => (
    <div className={cardShell}>
      <p className='text-[13px] font-semibold text-ink-900 dark:text-white'>
        {props.name}
      </p>
      <p className='mt-1 text-[12px] leading-4 text-ink-600 dark:text-ink-400'>
        {props.description}
      </p>
      {props.impact && (
        <p className='mt-2 text-[12px] font-medium leading-4 text-primary-700 dark:text-primary-300'>
          {props.impact}
        </p>
      )}
      {props.technologies && props.technologies.length > 0 && (
        <div className='mt-2 flex flex-wrap gap-1'>
          {props.technologies.map((t, i) => (
            <span
              key={i}
              className='rounded-full border border-ink-200 px-2 py-0.5 text-[11px] text-ink-600 dark:border-border dark:text-ink-400'
            >
              {t}
            </span>
          ))}
        </div>
      )}
      {props.url && (
        <a
          href={props.url}
          target='_blank'
          rel='noopener noreferrer'
          className='mt-2 inline-block text-[12px] font-medium text-primary-600 underline underline-offset-2 dark:text-primary-300'
        >
          View live
        </a>
      )}
    </div>
  ),
});

const ExperienceItem = defineComponent({
  name: 'ExperienceItem',
  description:
    'One role from the work history. Use when the question is about employment, seniority, or what he did at a company.',
  props: z.object({
    title: z.string().describe('Job title, e.g. "Senior Frontend Engineer".'),
    org: z.string().describe('Company or organization name.'),
    period: z.string().describe('Date range as text, e.g. "2021 - present".'),
    highlights: z
      .array(z.string())
      .optional()
      .describe('Two or three short achievements, ideally with numbers.'),
  }),
  component: ({ props }) => (
    <div className={cardShell}>
      <p className='text-[13px] font-semibold text-ink-900 dark:text-white'>
        {props.title}
      </p>
      <p className='text-[12px] text-ink-600 dark:text-ink-400'>
        {props.org} · {props.period}
      </p>
      {props.highlights && props.highlights.length > 0 && (
        <ul className='mt-2 list-disc space-y-1 pl-4 text-[12px] leading-4 text-ink-700 dark:text-ink-200'>
          {props.highlights.map((h, i) => (
            <li key={i}>{h}</li>
          ))}
        </ul>
      )}
    </div>
  ),
});

const Metric = defineComponent({
  name: 'Metric',
  description:
    'A single measurable number worth calling out, such as a performance score or a percentage improvement.',
  props: z.object({
    label: z.string().describe('What the number measures.'),
    value: z
      .string()
      .describe('The number, preformatted, e.g. "100" or "50%".'),
    note: z.string().optional().describe('Optional context for the number.'),
  }),
  component: ({ props }) => (
    <div className='rounded-xl border border-ink-200 bg-ink-50 p-3 text-center dark:border-border dark:bg-ink-700'>
      <p className='text-lg font-bold text-primary-600 dark:text-primary-300'>
        {props.value}
      </p>
      <p className='text-[11px] font-medium uppercase tracking-wide text-ink-600 dark:text-ink-300'>
        {props.label}
      </p>
      {props.note && (
        <p className='mt-1 text-[11px] text-ink-500 dark:text-ink-400'>
          {props.note}
        </p>
      )}
    </div>
  ),
});

const Callout = defineComponent({
  name: 'Callout',
  description:
    'A highlighted note. Use for a caveat, a "not listed on the resume" answer, or a nudge to get in touch.',
  props: z.object({
    tone: z
      .enum(['info', 'warning'])
      .describe('info = neutral context; warning = missing info or a caveat.'),
    text: z.string().describe('The note itself, one or two sentences.'),
  }),
  component: ({ props }) => {
    const isWarn = props.tone === 'warning';
    return (
      <div
        className={`rounded-xl border p-3 text-[12px] leading-4 ${
          isWarn
            ? 'border-danger-200 bg-danger-50 text-danger-700 dark:border-danger-800 dark:bg-danger-900/20 dark:text-danger-400'
            : 'border-primary-200 bg-primary-50 text-primary-800 dark:border-primary-800 dark:bg-primary-900/20 dark:text-primary-200'
        }`}
      >
        {props.text}
      </div>
    );
  },
});

const Answer = defineComponent({
  name: 'Answer',
  description:
    'Root container for every reply. Wrap all other components in this.',
  props: z.object({
    children: z
      .array(
        z.union([
          Paragraph.ref,
          BulletList.ref,
          SkillCard.ref,
          ProjectCard.ref,
          ExperienceItem.ref,
          Metric.ref,
          Callout.ref,
        ])
      )
      .describe('The blocks that make up the answer, in reading order.'),
  }),
  component: ({ props, renderNode }) => (
    <div className='flex flex-col gap-2'>{renderNode(props.children)}</div>
  ),
});

export const library = createLibrary({
  id: 'portfolio-resume',
  root: 'Answer',
  components: [
    Answer,
    Paragraph,
    BulletList,
    SkillCard,
    ProjectCard,
    ExperienceItem,
    Metric,
    Callout,
  ],
});
