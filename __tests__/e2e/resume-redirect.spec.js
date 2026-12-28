import { expect, test } from '@playwright/test';

test.describe('Resume URL compatibility', () => {
  test('permanently redirects the legacy PDF path without following the redirect', async ({
    request,
  }) => {
    const redirect = await request.get('/resume.pdf', {
      maxRedirects: 0,
    });

    expect(redirect.status()).toBe(308);
    expect(redirect.headers().location).toBe('/Yunior-Batista-Resume.pdf');

    const canonicalPdf = await request.get('/Yunior-Batista-Resume.pdf', {
      maxRedirects: 0,
    });
    expect(canonicalPdf.status()).toBe(200);
    expect(canonicalPdf.headers()['content-type']).toContain('application/pdf');
  });
});
