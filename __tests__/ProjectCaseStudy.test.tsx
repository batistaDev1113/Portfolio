import { afterEach, describe, expect, test } from '@jest/globals';
import { cleanup, render, screen } from '@testing-library/react';
import ProjectPage from '../app/projects/[slug]/page';
import lighthouse from '../data/lighthouse.json';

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

  test('portfolio case study shows the dated, linked audit snapshot', async () => {
    const page = await ProjectPage({
      params: Promise.resolve({ slug: 'portfolio' }),
    });
    render(page);
    const reportLink = screen.getByRole('link', {
      name: /View Lighthouse audit report/i,
    });

    expect(reportLink.getAttribute('href')).toBe(lighthouse.reportUrl);
    expect(reportLink.getAttribute('target')).toBe('_blank');
    expect(reportLink.getAttribute('rel')).toBe('noopener noreferrer');
    expect(
      screen.getByTitle(`Perf: ${lighthouse.performance}/100`)
    ).toBeTruthy();
    expect(screen.getByText(/Mobile snapshot/)).toBeTruthy();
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

describe('AI Resume Chat case study', () => {
  test('renders the generative-UI case study with its live demo and source links', async () => {
    const page = await ProjectPage({
      params: Promise.resolve({ slug: 'ai-resume-chat' }),
    });
    render(page);

    expect(
      screen.getByRole('heading', { level: 1, name: 'AI Resume Chat' })
    ).toBeTruthy();
    expect(
      screen.getByRole('link', { name: /live demo/i }).getAttribute('href')
    ).toBe('https://www.yuniorbatista.com/chat');
    expect(
      screen.getByRole('link', { name: /source/i }).getAttribute('href')
    ).toBe('https://github.com/batistaDev1113/Portfolio');
    expect(
      screen.queryByRole('link', { name: /explore the interactive map/i })
    ).toBeNull();
    expect(
      screen.getByText(/One component definition drives both sides/i)
    ).toBeTruthy();
  });
});

describe('Portfolio outcome maintenance', () => {
  test('moves the completed contact and redirect checks out of next improvements', async () => {
    const page = await ProjectPage({
      params: Promise.resolve({ slug: 'portfolio' }),
    });
    render(page);

    expect(
      screen.queryByText(
        'Add Playwright E2E coverage for contact form rate-limit behavior (429 after 5 requests per IP per hour).',
        { exact: true }
      )
    ).toBeNull();
    expect(
      screen.queryByText(
        'Add a test asserting /resume.pdf permanently redirects to /Yunior-Batista-Resume.pdf.',
        { exact: true }
      )
    ).toBeNull();
    expect(
      screen.getByText(/sixth request from an IP returns 429 with remaining 0/)
    ).toBeTruthy();
    expect(
      screen.getByText(/308 to \/Yunior-Batista-Resume\.pdf/)
    ).toBeTruthy();
    expect(
      screen.getByText(/Extract the design tokens into a shared package/)
    ).toBeTruthy();
  });
});
