import { expect, test } from '@playwright/test';

const validMessage = {
  full_name: 'Playwright Test User',
  email: 'playwright-rate-limit@example.com',
  textarea: 'This is a controlled rate-limit test message.',
};

test.describe('Contact form rate limiting', () => {
  test('returns 429 after five requests from the same IP in one window', async ({
    page,
    request,
  }) => {
    // Use a different documented test address per retry so each fixed window is
    // isolated without changing the application's five-request limit.
    const clientIp = `203.0.113.${50 + test.info().retry}`;
    await page.route('**/api/contact', async (route) => {
      const headers = route.request().headers();
      await route.continue({
        headers: { ...headers, 'x-forwarded-for': clientIp },
      });
    });

    await page.goto('/#contact', { waitUntil: 'networkidle' });
    await page
      .getByLabel('Full Name', { exact: true })
      .fill(validMessage.full_name);
    await page
      .getByLabel('Email Address', { exact: true })
      .fill(validMessage.email);
    await page
      .getByLabel('Message', { exact: true })
      .fill(validMessage.textarea);

    const submitButton = page.getByRole('button', {
      name: 'Send Message',
      exact: true,
    });
    const nextContactResponse = () =>
      page.waitForResponse(
        (response) =>
          response.url().endsWith('/api/contact') &&
          response.request().method() === 'POST'
      );

    // Mailjet is intentionally disabled in the E2E server environment. The
    // first five valid submissions therefore reach the controlled 500 branch
    // without any email-provider call, while the actual counter decreases.
    for (let requestNumber = 1; requestNumber <= 5; requestNumber++) {
      const responsePromise = nextContactResponse();
      await expect(submitButton).toBeEnabled();
      await submitButton.click();
      const response = await responsePromise;

      expect(response.status()).toBe(500);
      expect(response.headers()['x-ratelimit-remaining']).toBe(
        String(5 - requestNumber)
      );
    }

    const limitedResponsePromise = nextContactResponse();
    await expect(submitButton).toBeEnabled();
    await submitButton.click();
    const limitedResponse = await limitedResponsePromise;

    expect(limitedResponse.status()).toBe(429);
    expect(limitedResponse.headers()['x-ratelimit-remaining']).toBe('0');
    expect(await limitedResponse.json()).toEqual({
      error: 'Too many messages. Please try again later.',
    });
    const expectedRateLimitMessage =
      'Error: Too many messages. Please wait a moment and try again.';
    await expect(
      page.locator('form[method="post"]').getByRole('alert')
    ).toHaveText(expectedRateLimitMessage);

    // A different address has its own bucket rather than inheriting the first
    // address's exhausted allowance.
    const differentIpResponse = await request.post('/api/contact', {
      data: validMessage,
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': `198.51.100.${50 + test.info().retry}`,
      },
    });
    expect(differentIpResponse.status()).toBe(500);
    expect(differentIpResponse.headers()['x-ratelimit-remaining']).toBe('4');
  });
});
