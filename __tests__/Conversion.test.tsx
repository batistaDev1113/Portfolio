import { afterEach, describe, expect, test } from '@jest/globals';
import { cleanup, render, screen } from '@testing-library/react';
import ResumePage from '../app/resume/page';
import Hero from '../components/Hero';

afterEach(cleanup);

describe('contact conversion paths', () => {
  test('hero availability links directly to the contact section', () => {
    render(<Hero />);

    expect(
      screen
        .getByRole('link', { name: 'Contact Yunior about new opportunities' })
        .getAttribute('href')
    ).toBe('#contact');
  });

  test('resume phone and email use actionable contact links', () => {
    render(<ResumePage />);

    expect(
      screen.getByRole('link', { name: '407-785-5587' }).getAttribute('href')
    ).toBe('tel:+14077855587');
    expect(
      screen
        .getByRole('link', { name: 'yuniorbatista1113@gmail.com' })
        .getAttribute('href')
    ).toBe('mailto:yuniorbatista1113@gmail.com');
  });

  test('resume social and website text are real links', () => {
    render(<ResumePage />);

    expect(
      screen
        .getByRole('link', { name: 'linkedin.com/in/yunior-profile' })
        .getAttribute('href')
    ).toBe('https://www.linkedin.com/in/yunior-profile/');
    expect(
      screen
        .getByRole('link', { name: 'yuniorbatista.com' })
        .getAttribute('href')
    ).toBe('https://www.yuniorbatista.com/');
  });
});
