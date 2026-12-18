import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FaArrowLeft, FaExternalLinkAlt, FaGithub } from 'react-icons/fa';
import ModeToggle from '../../../components/ModeToggle';
import projects from '../../../data/projects.json';
import type { Project } from '../../../types/project';

type Props = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);
  if (!project) return {};
  return {
    title: `${project.name} — Case Study`,
    description: project.description,
  };
}

function SectionLabel({
  children,
  as = 'h2',
}: {
  children: React.ReactNode;
  as?: 'h2' | 'p';
}) {
  const Tag = as;
  return <Tag className='eyebrow'>{children}</Tag>;
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const project: Project | undefined = projects.find((p) => p.slug === slug);
  if (!project) notFound();

  const {
    name,
    description,
    imageUrl,
    architectureMapUrl,
    architectureMapImage,
    technologies,
    githubLink,
    liveDemoLink,
    problem,
    approach,
    keyDecisions,
    outcome,
    improvements,
    lighthouseBadgeUrl,
    lighthouseReportUrl,
  } = project;

  return (
    <main
      id='main-content'
      tabIndex={-1}
      className='flex min-h-screen w-full flex-col bg-light-surface dark:bg-night'
    >
      <div className='mx-auto w-full max-w-7xl flex items-center justify-between px-4 py-6 sm:px-6 lg:px-8'>
        <Link
          href='/#projects'
          className='inline-flex items-center gap-2 font-mono text-sm text-primary-600 transition-colors hover:text-primary-500 dark:text-primary-300'
        >
          <FaArrowLeft className='h-3.5 w-3.5' aria-hidden='true' />
          Back to work
        </Link>
        <div className='flex items-center gap-4'>
          <span className='font-mono text-xs uppercase tracking-[0.16em] text-ink-400 dark:text-ink-500'>
            Case Study
          </span>
          <ModeToggle />
        </div>
      </div>

      <header className='mx-auto w-full max-w-7xl px-4 pb-12 sm:px-6 lg:px-8'>
        <div className='grid grid-cols-1 items-center gap-10 lg:grid-cols-2'>
          <div>
            <SectionLabel as='p'>{'// Project'}</SectionLabel>
            <h1 className='fluid-title mt-4 text-ink-900 dark:text-white'>
              {name}
            </h1>
            <p className='mt-4 text-base leading-7 text-ink-700 dark:text-ink-300'>
              {description}
            </p>
            <div className='mt-6 flex flex-wrap gap-2'>
              {technologies.map((tech) => (
                <span key={tech} className='tech-tag'>
                  {tech}
                </span>
              ))}
            </div>
            <div className='mt-8 flex flex-wrap gap-4'>
              <a
                href={liveDemoLink}
                target='_blank'
                rel='noopener noreferrer'
                className='inline-flex items-center gap-2 rounded-lg bg-linear-to-r from-primary-600 to-violet-a px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-primary-500/25 transition-all duration-200 hover:-translate-y-0.5'
              >
                <FaExternalLinkAlt className='h-3.5 w-3.5' />
                Live demo
              </a>
              {githubLink && (
                <a
                  href={githubLink}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='inline-flex items-center gap-2 rounded-lg border border-ink-300 px-5 py-3 text-sm font-semibold text-ink-700 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-500 hover:text-primary-600 dark:border-ink-700 dark:text-ink-300 dark:hover:text-primary-300'
                >
                  <FaGithub className='h-4 w-4' />
                  Source
                </a>
              )}
            </div>
          </div>
          <div className='relative overflow-hidden rounded-2xl bg-light-surface/50 dark:bg-surface'>
            <Image
              src={imageUrl}
              alt={`${name} project preview`}
              width={1200}
              height={675}
              className='aspect-[16/9] w-full object-cover'
              priority
              sizes='(max-width: 1023px) 100vw, 50vw'
            />
          </div>
        </div>
      </header>

      <section className='mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 lg:px-8'>
        <div className='space-y-12'>
          <div>
            <SectionLabel>{'// Problem'}</SectionLabel>
            <p className='mt-4 max-w-3xl text-lg leading-8 text-ink-700 dark:text-ink-300'>
              {problem}
            </p>
          </div>

          <div>
            <SectionLabel>{'// Approach'}</SectionLabel>
            <p className='mt-4 max-w-3xl text-lg leading-8 text-ink-700 dark:text-ink-300'>
              {approach}
            </p>
          </div>

          <div>
            <SectionLabel>{'// Key Decisions'}</SectionLabel>
            <ul className='mt-4 space-y-3'>
              {keyDecisions.map((decision) => (
                <li key={decision} className='flex gap-3'>
                  <span
                    className='mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary-500'
                    aria-hidden='true'
                  />
                  <span className='max-w-3xl text-base leading-7 text-ink-700 dark:text-ink-300'>
                    {decision}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <SectionLabel>{'// Outcome'}</SectionLabel>
            <p className='mt-4 max-w-3xl text-lg leading-8 text-ink-700 dark:text-ink-300'>
              {outcome}
            </p>
            {lighthouseBadgeUrl && lighthouseReportUrl && (
              <p className='mt-6'>
                <a
                  href={lighthouseReportUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  aria-label='View full Lighthouse CI report on GitHub Actions'
                >
                  <img
                    src={lighthouseBadgeUrl}
                    alt='Published lighthouse result — auto-published from main'
                    className='h-10 w-auto'
                  />
                </a>
              </p>
            )}
          </div>

          {architectureMapUrl && (
            <div>
              <SectionLabel>{'// Architecture Map'}</SectionLabel>
              <p className='mt-4 max-w-3xl text-lg leading-8 text-ink-700 dark:text-ink-300'>
                An interactive view of how this project is put together: every
                system, module, and file, how they connect, and what depends on
                what.
              </p>
              {architectureMapImage && (
                <a
                  href={architectureMapUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='mt-6 block max-w-4xl overflow-hidden rounded-2xl border border-ink-300 transition-colors duration-200 hover:border-primary-500 dark:border-ink-700'
                >
                  <Image
                    src={architectureMapImage}
                    alt={`${name} interactive architecture map preview`}
                    width={1440}
                    height={900}
                    className='aspect-[16/10] w-full object-cover'
                    sizes='(max-width: 895px) 100vw, 896px'
                  />
                </a>
              )}
              <div className='mt-6'>
                <a
                  href={architectureMapUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='inline-flex items-center gap-2 rounded-lg border border-ink-300 px-5 py-3 text-sm font-semibold text-ink-700 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-500 hover:text-primary-600 dark:border-ink-700 dark:text-ink-300 dark:hover:text-primary-300'
                >
                  <FaExternalLinkAlt
                    className='h-3.5 w-3.5'
                    aria-hidden='true'
                  />
                  Explore the interactive map
                </a>
              </div>
            </div>
          )}

          {improvements.length > 0 && (
            <div>
              <SectionLabel>{"// What I'd Improve Next"}</SectionLabel>
              <ul className='mt-4 space-y-3'>
                {improvements.map((improvement) => (
                  <li key={improvement} className='flex gap-3'>
                    <span
                      className='mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-a'
                      aria-hidden='true'
                    />
                    <span className='max-w-3xl text-base leading-7 text-ink-700 dark:text-ink-300'>
                      {improvement}
                    </span>
                  </li>
                ))}
              </ul>
              {lighthouseReportUrl && (
                <div className='mt-6'>
                  <a
                    href={lighthouseReportUrl}
                    target='_blank'
                    rel='noopener noreferrer'
                    className='inline-flex items-center gap-2 rounded-lg border border-ink-300 px-5 py-3 text-sm font-semibold text-ink-700 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary-500 hover:text-primary-600 dark:border-ink-700 dark:text-ink-300 dark:hover:text-primary-300 dark:hover:bg-primary-50'
                  >
                    <FaExternalLinkAlt className='h-3.5 w-3.5' aria-hidden='true' />
                    View Lighthouse CI report on GitHub Actions
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
