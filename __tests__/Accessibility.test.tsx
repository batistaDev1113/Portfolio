import { afterEach, describe, expect, test } from '@jest/globals';
import { cleanup, render, screen } from '@testing-library/react';
import Hero from '../components/Hero';
import { ModeToggle } from '../components/ModeToggle';
import Navigation from '../components/Navigation';
import Toolbox from '../components/Toolbox';

afterEach(cleanup);

function expectClassTokens(element: HTMLElement, tokens: string[]) {
  expect(Array.from(element.classList)).toEqual(expect.arrayContaining(tokens));
}

describe('accessibility improvements', () => {
  test('toolbox uses a native list so every item remains readable', () => {
    const { container } = render(<Toolbox />);
    const toolbox = container.querySelector('.toolbox-rail');

    expect(toolbox?.tagName).toBe('UL');
    expect(toolbox?.children).toHaveLength(18);
    expect(
      Array.from(toolbox?.children ?? []).every(
        (child) => child.tagName === 'LI'
      )
    ).toBe(true);
  });

  test('hero social links have large targets and contrast-safe surfaces', () => {
    render(<Hero />);

    for (const name of ['GitHub profile', 'LinkedIn profile']) {
      const link = screen.getByRole('link', { name });
      expectClassTokens(link, ['h-11', 'w-11']);
      expectClassTokens(link, ['text-white', 'bg-night/60']);
    }
  });

  test('theme and mobile menu controls use 44px targets without growing the nav', () => {
    render(<ModeToggle onHero />);
    const themeToggle = screen.getByRole('button', { name: /switch to/i });
    expectClassTokens(themeToggle, ['h-11', 'w-11', '-my-1']);
    expectClassTokens(themeToggle, ['bg-night/60']);

    cleanup();
    render(<Navigation />);
    expectClassTokens(screen.getByRole('button', { name: 'Toggle menu' }), [
      'h-11',
      'w-11',
      '-my-0.5',
    ]);
  });
});
