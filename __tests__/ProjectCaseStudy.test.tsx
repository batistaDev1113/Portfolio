import { afterEach, describe, expect, test } from '@jest/globals';
import { cleanup, render, screen } from '@testing-library/react';
import ProjectPage from '../app/projects/[slug]/page';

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
