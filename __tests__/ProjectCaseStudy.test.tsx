import { afterEach, describe, expect, test } from '@jest/globals';
import { cleanup, render, screen } from '@testing-library/react';
import ProjectPage from '../app/projects/[slug]/page';
import projects from '../data/projects.json';

const portfolioBadgeUrl = projects.find((p) => p.slug === 'portfolio')
  ?.lighthouseBadgeUrl;

afterEach(cleanup);

describe('Project case study architecture map', () => {
  test('portfolio case study links to the interactive architecture map', async () => {
    const page = await ProjectPage({
      params: Promise.resolve({ slug: 'portfolio' }),
    });
    render(page);
    const link = screen.getByRole('link', {
      name: /explore the interactive map/i,
    });
    expect(link.getAttribute('href')).toBe('/floorplan/index.html');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(
      screen.getByAltText(/Portfolio interactive architecture map preview/i)
    ).toBeTruthy();
  });

  test('portfolio case study shows the published Lighthouse badge', async () => {
    const page = await ProjectPage({
      params: Promise.resolve({ slug: 'portfolio' }),
    });
    render(page);
    const reportLink = screen.getByRole('link', {
      name: /view Lighthouse report in PageSpeed Insights/i,
    });
    const img = screen.getByRole('img', {
      name: /published lighthouse result/i,
    });
    expect(img.getAttribute('src')).toBe(portfolioBadgeUrl);
    expect(reportLink.getAttribute('href')).toBe(
      'https://pagespeed.web.dev/analysis/https-www-yuniorbatista-com/38c7jpntpdoplz4fnc0jh2?form_factor=mobile'
    );
    expect(reportLink.contains(img)).toBe(true);
    expect(reportLink.closest('p')).toBeNull();
    expect(screen.getByTitle('Agentic browsing: 100/100')).toBeTruthy();
  });

  test('does not list the completed Lighthouse badge improvement', async () => {
    const page = await ProjectPage({
      params: Promise.resolve({ slug: 'portfolio' }),
    });
    render(page);
    expect(
      screen.queryByText(/Add a Lighthouse CI badge auto-published/i)
    ).toBeNull();
    expect(
      screen.getByText(/Extract the design tokens into a shared package/i)
    ).toBeTruthy();
  });

  test('projects without a published Lighthouse badge omit it', async () => {
    const page = await ProjectPage({
      params: Promise.resolve({ slug: 'kanban-board' }),
    });
    render(page);
    expect(
      screen.queryByRole('img', { name: /published lighthouse result/i })
    ).toBeNull();
  });

  test('projects without an architecture map omit the section', async () => {
    const page = await ProjectPage({
      params: Promise.resolve({ slug: 'kanban-board' }),
    });
    render(page);
    expect(
      screen.queryByRole('link', { name: /explore the interactive map/i })
    ).toBeNull();
    expect(screen.queryByText('// Architecture Map')).toBeNull();
  });
});
