import type { Metadata } from 'next';
import Link from 'next/link';
import { FaArrowLeft, FaFileDownload } from 'react-icons/fa';
import ModeToggle from '../../components/ModeToggle';

const resumeTitle = 'Yunior Batista — Senior Software Engineer';
const resumeDescription =
  'Accessible resume for Yunior Batista, a Senior Software Engineer with 8+ years of experience in software architecture, technical leadership, and product engineering.';
const resumeContactLinkClass =
  'rounded-sm text-primary-600 underline underline-offset-4 transition-colors hover:text-primary-700 dark:text-primary-300 dark:hover:text-primary-200';

export const metadata: Metadata = {
  title: resumeTitle,
  description: resumeDescription,
  alternates: {
    canonical: 'https://www.yuniorbatista.com/resume',
  },
  openGraph: {
    title: resumeTitle,
    description: resumeDescription,
    url: 'https://www.yuniorbatista.com/resume',
    siteName: 'Yunior Batista',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: '/og-preview',
        width: 1200,
        height: 630,
        alt: 'Yunior Batista — Senior Frontend Engineer',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: resumeTitle,
    description: resumeDescription,
    images: ['/og-preview'],
  },
};

export default function ResumePage() {
  return (
    <main
      id='main-content'
      tabIndex={-1}
      className='min-h-screen bg-light-surface dark:bg-night px-6 py-8 md:px-10 lg:px-16'
    >
      <div className='mx-auto mb-10 flex max-w-4xl flex-wrap items-center justify-between gap-4'>
        <Link
          href='/'
          className='inline-flex items-center gap-2 font-mono text-sm text-primary-600 transition-colors hover:text-primary-500 dark:text-primary-300'
        >
          <FaArrowLeft className='h-3.5 w-3.5' aria-hidden='true' />
          Back to portfolio
        </Link>
        <div className='flex items-center gap-3'>
          <a
            href='/Yunior-Batista-Resume.pdf'
            download='Yunior-Batista-Resume.pdf'
            className='inline-flex items-center gap-2 rounded-lg bg-linear-to-r from-primary-600 to-violet-a px-4 py-2 text-sm font-semibold text-white shadow-md shadow-primary-500/20 transition-transform duration-200 hover:-translate-y-0.5'
          >
            <FaFileDownload className='h-3.5 w-3.5' aria-hidden='true' />
            Download PDF
          </a>
          <ModeToggle />
        </div>
      </div>
      <article className='mx-auto max-w-4xl space-y-10'>
        <header className='space-y-4'>
          <p className='text-sm uppercase tracking-wide text-ink-500'>
            Accessible Resume
          </p>
          <h1 className='text-4xl font-bold tracking-tight text-ink-900 dark:text-ink-100'>
            Yunior Batista
          </h1>
          <h2 className='text-xl font-semibold text-ink-700 dark:text-ink-300'>
            Senior Software Engineer
          </h2>
          <p className='text-base text-ink-700 dark:text-ink-300'>
            Software Architecture | Technical Leadership | Product Engineering
          </p>
          <address className='space-y-1 text-sm not-italic text-ink-700 dark:text-ink-300'>
            <p>Kissimmee, FL</p>
            <p>
              <a href='tel:+14077855587' className={resumeContactLinkClass}>
                407-785-5587
              </a>
              {' | '}
              <a
                href='mailto:yuniorbatista1113@gmail.com'
                className={resumeContactLinkClass}
              >
                yuniorbatista1113@gmail.com
              </a>
            </p>
            <p>
              <a
                href='https://www.linkedin.com/in/yunior-profile/'
                target='_blank'
                rel='noopener noreferrer'
                className={resumeContactLinkClass}
              >
                linkedin.com/in/yunior-profile
              </a>
              {' | '}
              <a
                href='https://www.yuniorbatista.com/'
                className={resumeContactLinkClass}
              >
                yuniorbatista.com
              </a>
            </p>
          </address>
          <p className='text-sm text-ink-600 dark:text-ink-400'>
            Prefer a printable document? Use Download PDF above for the
            formatted resume.
          </p>
        </header>

        <section className='space-y-3'>
          <h2 className='text-2xl font-semibold text-ink-900 dark:text-ink-100'>
            Summary
          </h2>
          <p className='text-base leading-7 text-ink-700 dark:text-ink-300'>
            Senior Software Engineer with 8+ years of experience designing,
            architecting, and delivering scalable, accessible, and
            high-performance software applications. Experienced in technical
            leadership, system design, enterprise application architecture,
            design systems, and end-to-end product development. Strong expertise
            in React, Next.js, TypeScript, Angular, and Vue.js, with expanding
            capabilities in C#, .NET, and backend integration. Proven ability to
            lead technical initiatives, improve engineering quality, translate
            complex business requirements into reliable solutions, and deliver
            measurable business outcomes.
          </p>
        </section>

        <section className='space-y-3'>
          <h2 className='text-2xl font-semibold text-ink-900 dark:text-ink-100'>
            Technical Skills
          </h2>
          <div className='space-y-6 text-base text-ink-700 dark:text-ink-300'>
            <section className='space-y-1'>
              <h3 className='font-semibold'>Languages</h3>
              <p>TypeScript, JavaScript, C#, HTML5, CSS/SCSS</p>
            </section>
            <section className='space-y-1'>
              <h3 className='font-semibold'>Frameworks &amp; Libraries</h3>
              <p>
                React, Next.js, Angular, Vue.js, .NET, Blazor Server, Vuetify,
                Tailwind CSS
              </p>
            </section>
            <section className='space-y-1'>
              <h3 className='font-semibold'>Software Architecture</h3>
              <p>
                System Design, Micro-Frontends, Design Systems, Component
                Architecture, Reusable Component Libraries
              </p>
            </section>
            <section className='space-y-1'>
              <h3 className='font-semibold'>API &amp; Data Integration</h3>
              <p>REST APIs, GraphQL, Apollo Client, JSON</p>
            </section>
            <section className='space-y-1'>
              <h3 className='font-semibold'>
                Testing &amp; Engineering Quality
              </h3>
              <p>
                Jest, React Testing Library, Unit Testing, E2E Testing, Code
                Review, Automated Quality Gates
              </p>
            </section>
            <section className='space-y-1'>
              <h3 className='font-semibold'>Engineering &amp; Delivery</h3>
              <p>
                Git, GitHub, Agile Development, CI/CD, Technical Documentation
              </p>
            </section>
            <section className='space-y-1'>
              <h3 className='font-semibold'>Technical Leadership</h3>
              <p>
                Architecture Reviews, Technical Direction, Requirements
                Analysis, Stakeholder Collaboration
              </p>
            </section>
            <section className='space-y-1'>
              <h3 className='font-semibold'>Additional Expertise</h3>
              <p>
                Web Performance, Accessibility, OpenLayers, Responsive Design
              </p>
            </section>
          </div>
        </section>

        <section className='space-y-4'>
          <h2 className='text-2xl font-semibold text-ink-900 dark:text-ink-100'>
            Professional Experience
          </h2>

          <section className='space-y-2'>
            <h3 className='text-xl font-semibold text-ink-900 dark:text-ink-100'>
              Design Interactive - Software Engineer
            </h3>
            <p className='text-sm text-ink-600 dark:text-ink-400'>
              Remote | February 2024 - Present
            </p>
            <p className='text-base leading-7 text-ink-700 dark:text-ink-300'>
              Serve as Technical Lead and Software Engineer for secure,
              mission-critical enterprise applications supporting complex
              government workflows.
            </p>
            <ul className='list-disc space-y-2 pl-6 text-base text-ink-700 dark:text-ink-300'>
              <li>
                Lead technical direction for an Angular-based application,
                owning frontend architecture, system design, implementation
                strategies, and automated testing approaches.
              </li>
              <li>
                Drive engineering design reviews and architectural decisions,
                translating complex stakeholder requirements into scalable,
                secure, and maintainable technical solutions.
              </li>
              <li>
                Architect and develop modular enterprise applications using
                Angular, Vue.js, TypeScript, Vuetify, OpenLayers, and
                micro-frontend architectures.
              </li>
              <li>
                Establish reusable component systems, shared architectural
                patterns, and development standards to improve scalability, UI
                consistency, and long-term maintainability.
              </li>
              <li>
                Drive engineering quality through code reviews, automated
                testing, standardized development workflows, and architectural
                best practices.
              </li>
              <li>
                Design and implement complex interactive geospatial
                capabilities, responsive interfaces, and reusable UI solutions.
              </li>
              <li>
                Collaborate with product managers, designers, engineers, QA
                teams, and stakeholders to align technical solutions with
                business objectives and compliance requirements.
              </li>
              <li>
                Expand end-to-end engineering capabilities through C#, .NET, and
                Blazor Server development, including backend service
                integration.
              </li>
              <li>
                Leverage approved AI-assisted engineering workflows to improve
                productivity while maintaining security, automated quality
                controls, and engineering oversight.
              </li>
            </ul>
          </section>

          <section className='space-y-2'>
            <h3 className='text-xl font-semibold text-ink-900 dark:text-ink-100'>
              Airship - Software Engineer
            </h3>
            <p className='text-sm text-ink-600 dark:text-ink-400'>
              Remote | January 2022 - November 2023
            </p>
            <ul className='list-disc space-y-2 pl-6 text-base text-ink-700 dark:text-ink-300'>
              <li>
                Developed and maintained 5+ production web applications using
                React, Next.js, TypeScript, JavaScript, and Tailwind CSS,
                delivering scalable, accessible, and performant user
                experiences.
              </li>
              <li>
                Built reusable component architectures and implemented frontend
                best practices to improve maintainability, consistency, and
                development efficiency.
              </li>
              <li>
                Implemented API integrations using REST, GraphQL, and Apollo
                Client to support dynamic, data-driven product functionality.
              </li>
              <li>
                Developed customer-facing features, including authentication and
                payment-processing workflows.
              </li>
              <li>
                Established automated unit and component testing using Jest and
                React Testing Library, helping achieve approximately 90% code
                coverage and reduce reported defects by 50%.
              </li>
              <li>
                Collaborated with product managers, designers, and engineers to
                translate business requirements into reliable, production-ready
                features.
              </li>
              <li>
                Contributed to engineering quality through code reviews,
                Git-based workflows, and shared development standards.
              </li>
            </ul>
          </section>

          <section className='space-y-2'>
            <h3 className='text-xl font-semibold text-ink-900 dark:text-ink-100'>
              Power Home Remodeling - UI Engineer
            </h3>
            <p className='text-sm text-ink-600 dark:text-ink-400'>
              Remote | May 2020 - January 2022
            </p>
            <ul className='list-disc space-y-2 pl-6 text-base text-ink-700 dark:text-ink-300'>
              <li>
                Developed and maintained reusable React components for an
                internal design system using JavaScript, TypeScript, Redux, and
                SCSS.
              </li>
              <li>
                Partnered with designers and engineering teams to improve UI
                consistency, usability, and adoption of shared interface
                patterns across applications.
              </li>
              <li>
                Expanded the design system with new components, documentation,
                and frontend best practices, helping reduce design
                inconsistencies by 20% and improve the overall user experience.
              </li>
              <li>
                Improved component quality and performance through refactoring,
                reusable patterns, and maintainable styling practices,
                contributing to a 17% improvement in code quality and
                performance metrics.
              </li>
              <li>
                Supported scalable frontend delivery by establishing consistent
                component APIs, state-management patterns, and styling
                standards.
              </li>
            </ul>
          </section>

          <section className='space-y-2'>
            <h3 className='text-xl font-semibold text-ink-900 dark:text-ink-100'>
              Darden Restaurants - Frontend Developer
            </h3>
            <p className='text-sm text-ink-600 dark:text-ink-400'>
              Orlando, FL | June 2019 - April 2020
            </p>
            <ul className='list-disc space-y-2 pl-6 text-base text-ink-700 dark:text-ink-300'>
              <li>
                Developed and executed A/B tests using JavaScript, jQuery, and
                Adobe Target, contributing to a 20% increase in revenue through
                data-informed experimentation and conversion optimization.
              </li>
              <li>
                Applied modern JavaScript practices and TypeScript typing to
                improve code reliability, maintainability, and implementation
                quality.
              </li>
              <li>
                Collaborated with design and digital teams to improve user
                experience and brand consistency, contributing to a 10% increase
                in client visits.
              </li>
              <li>
                Supported analytics implementation, test measurement, and
                unit-testing efforts with Jest to help validate releases and
                inform product decisions.
              </li>
            </ul>
          </section>

          <section className='space-y-2'>
            <h3 className='text-xl font-semibold text-ink-900 dark:text-ink-100'>
              Visit Orlando - Frontend Developer
            </h3>
            <p className='text-sm text-ink-600 dark:text-ink-400'>
              Orlando, FL | January 2018 - April 2019
            </p>
            <ul className='list-disc space-y-2 pl-6 text-base text-ink-700 dark:text-ink-300'>
              <li>
                Refactored and optimized web-development workflows using HTML,
                JavaScript, and Agility CMS, improving development efficiency
                and supporting faster delivery cycles.
              </li>
              <li>
                Enhanced website pages with responsive UI improvements,
                purposeful animations, and SEO best practices, contributing to a
                30% increase in site visits.
              </li>
              <li>
                Collaborated with cross-functional team members to troubleshoot
                issues, improve cross-browser compatibility, and contribute to
                an 8% reduction in reported defects.
              </li>
              <li>
                Maintained and enhanced CMS-driven web experiences while
                ensuring consistency, usability, and reliable behavior across
                browsers and devices.
              </li>
            </ul>
          </section>
        </section>

        <section className='space-y-3'>
          <h2 className='text-2xl font-semibold text-ink-900 dark:text-ink-100'>
            Project
          </h2>
          <h3 className='text-xl font-semibold text-ink-900 dark:text-ink-100'>
            Portfolio Website
          </h3>
          <p className='text-sm text-ink-600 dark:text-ink-400'>
            Next.js, React, TypeScript, Tailwind CSS, Pure-CSS Motion, Mailjet
          </p>
          <ul className='list-disc space-y-2 pl-6 text-base text-ink-700 dark:text-ink-300'>
            <li>
              Designed and developed a responsive portfolio platform to showcase
              frontend engineering, UI/UX, and product-development work.
            </li>
            <li>
              Implemented a modern Next.js architecture with reusable
              components, theme support, accessible responsive layouts, pure-CSS
              animations, and a Mailjet-powered contact workflow.
            </li>
            <li>
              Optimized the experience for usability, performance, and
              professional presentation across desktop and mobile devices.
            </li>
          </ul>
        </section>

        <section className='space-y-3'>
          <h2 className='text-2xl font-semibold text-ink-900 dark:text-ink-100'>
            Education
          </h2>
          <p className='text-base text-ink-700 dark:text-ink-300'>
            Bachelor of Science in Computer Science
          </p>
          <p className='text-sm text-ink-600 dark:text-ink-400'>
            Florida State University | Tallahassee, FL
          </p>
        </section>
      </article>
    </main>
  );
}
