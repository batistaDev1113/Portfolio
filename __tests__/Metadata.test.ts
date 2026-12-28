import { describe, expect, test } from '@jest/globals';
import { generateMetadata } from '../app/projects/[slug]/page';
import { metadata as resumeMetadata } from '../app/resume/page';
import sitemap from '../app/sitemap';
import projects from '../data/projects.json';

describe('route metadata', () => {
  test.each(projects.map((project) => [project.slug]))(
    '%s uses its own canonical URL and social preview',
    async (slug) => {
      const project = projects.find((candidate) => candidate.slug === slug);
      if (!project) throw new Error(`Missing test project ${slug}`);

      const url = `https://www.yuniorbatista.com/projects/${project.slug}`;
      const title = `${project.name} — Case Study`;
      const metadata = await generateMetadata({
        params: Promise.resolve({ slug: project.slug }),
      });

      expect(metadata).toMatchObject({
        title,
        description: project.description,
        alternates: { canonical: url },
        openGraph: {
          title,
          description: project.description,
          url,
          siteName: 'Yunior Batista',
          locale: 'en_US',
          images: [
            {
              url: project.imageUrl,
              width: 1200,
              height: 675,
              alt: `${project.name} project preview`,
            },
          ],
        },
        twitter: {
          card: 'summary_large_image',
          title,
          description: project.description,
          images: [project.imageUrl],
        },
      });
    }
  );

  test('resume uses its own canonical URL and social metadata', () => {
    const title = 'Yunior Batista — Senior Software Engineer';
    const description =
      'Accessible resume for Yunior Batista, a Senior Software Engineer with 8+ years of experience in software architecture, technical leadership, and product engineering.';

    expect(resumeMetadata).toMatchObject({
      title,
      description,
      alternates: {
        canonical: 'https://www.yuniorbatista.com/resume',
      },
      openGraph: {
        title,
        description,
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
        title,
        description,
        images: ['/og-preview'],
      },
    });
  });
});

describe('sitemap', () => {
  test('includes every project case study exactly once', () => {
    const urls = sitemap().map((entry) => entry.url);
    const projectUrls = projects.map(
      (project) => `https://www.yuniorbatista.com/projects/${project.slug}`
    );

    expect(urls).toEqual(expect.arrayContaining(projectUrls));
    expect(new Set(urls).size).toBe(urls.length);
  });

  test('includes portfolio pages, not machine-readable documents', () => {
    const urls = sitemap().map((entry) => entry.url);
    const pageUrls = [
      'https://www.yuniorbatista.com/',
      'https://www.yuniorbatista.com/resume',
      ...projects.map(
        (project) => `https://www.yuniorbatista.com/projects/${project.slug}`
      ),
    ];

    expect(urls).toEqual(pageUrls);
  });
});
