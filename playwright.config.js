// playwright.config.js
// Configuration for the Hero visual regression net plus contact-form and
// legacy resume redirect HTTP contracts.
//
// See __tests__/e2e/hero.spec.js for the actual assertions.
//
// Tradeoffs (per Thinker-with-files verdict on the non-trivial Playwright
// integration architecture fork):
//   - chromium-only project: smallest CI install footprint (~400MB saved vs
//     3-way matrix), fastest cold-cache restore via actions/cache@v4
//     (.github/workflows/e2e-hero.yml).
//   - webServer = `npm run start` on http://localhost:3000 (port 3000 is
//     next start's default; baseURL avoids bundling it into every locator).
//     CI workflow explicitly sequences `npm ci` -> `playwright install`
//     -> `npm run build` -> `npm run test:e2e` so a build failure aborts
//     before the playwright step runs (clear audit-trail separation).
//   - retries: process.env.CI ? 2 : 0 — tolerates one transient Next.js
//     hydration race or Vercel CDN 308 redirect flicker in CI without
//     spuriously failing the build.
//   - workers=1 in CI: avatars + 4 staggered Framer Motion transitions
//     (delays 0.5s/1s/1.5s/2s in components/Hero.tsx) need stable per-page
//     timing; parallel workers can race the timing-sensitive assertions.
//   - timeout 30s + expect 5s: enough for the 2s Framer stagger delay +
//     SSR'd page (~39 KB content) + any CSP prerender overhead.
//   - headless: true, trace: 'on-first-retry': collects full Playwright
//     traces (DOM, network, screenshot timeline) on the rare failure for
//     downstream debugging, costs ~5MB on the rare failing run.
//
// Pins: kept CommonJS to match next.config.js / jest.config.js / postcss.config.js
// in this repo. Project's package.json does NOT declare `"type": "module"`.

const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  // Honor user's explicit path requirement ("adds an automated Playwright
  // integration test to __tests__/").
  testDir: './__tests__/e2e',
  // Match `.spec.js` suffix only so jest's `*.test.js` files are NOT
  // picked up by the Playwright runner (jest already owns those).
  testMatch: '**/*.spec.js',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  timeout: 30 * 1000,
  expect: { timeout: 5 * 1000 },
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    headless: true,
    // Optional local browser override (including Brave). CI's bundled
    // Chromium remains the default when no executable is supplied.
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH || undefined,
    },
    viewport: { width: 1280, height: 720 },
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // webServer assumes the caller (workflow step or local shell) has already
  // run `npm run build`.  CI workflow: "Build production app" step runs
  // immediately before "Run Playwright tests" so the artifact is fresh.
  // Local: `npm run build && npm run test:e2e` in sequence.
  webServer: {
    // Use the test runner's Node runtime instead of a separately resolved npm
    // launcher, preserving the project's Node 22 contract locally and in CI.
    command: `${JSON.stringify(process.execPath)} node_modules/next/dist/bin/next start`,
    url: 'http://localhost:3000',
    reuseExistingServer: false,
    timeout: 120 * 1000,
    stdout: 'ignore',
    stderr: 'pipe',
    // Keep the real rate limiter, but use its credential-free in-memory
    // fallback and stop requests before any email-provider call. A fresh
    // server avoids sharing counters or provider configuration with a user's
    // existing development server.
    env: {
      ...process.env,
      UPSTASH_REDIS_REST_URL: '',
      UPSTASH_REDIS_REST_TOKEN: '',
      MAILJET_API_KEY: '',
      MAILJET_SECRET_KEY: '',
    },
  },
});
