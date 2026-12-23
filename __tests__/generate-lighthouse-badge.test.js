import { execFileSync } from 'node:child_process';
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const scriptPath = path.resolve(
  process.cwd(),
  'scripts/generate-lighthouse-badge.mjs'
);

describe('Lighthouse badge generation', () => {
  let tempDirectory;

  afterEach(() => {
    if (tempDirectory) {
      rmSync(tempDirectory, { recursive: true, force: true });
      tempDirectory = undefined;
    }
  });

  test('includes Agentic Browsing in the published badge and color score', () => {
    tempDirectory = mkdtempSync(
      path.join(os.tmpdir(), 'portfolio-lighthouse-badge-')
    );
    const lhciDirectory = path.join(tempDirectory, '.lighthouseci');
    mkdirSync(lhciDirectory);
    writeFileSync(
      path.join(lhciDirectory, 'lhr-1.json'),
      JSON.stringify({
        categories: {
          performance: { score: 1 },
          accessibility: { score: 1 },
          'best-practices': { score: 1 },
          seo: { score: 1 },
          'agentic-browsing': { score: 0.8 },
        },
        finalDisplayedUrl: 'https://www.yuniorbatista.com/',
        fetchTime: '2026-11-20T21:57:45.986Z',
        configSettings: { formFactor: 'mobile' },
      })
    );

    execFileSync(process.execPath, [scriptPath], {
      cwd: tempDirectory,
      env: {
        ...process.env,
        LHCI_REPORT_URL: 'https://example.test/lighthouse-report',
      },
      stdio: 'pipe',
    });

    const badge = JSON.parse(
      readFileSync(
        path.join(tempDirectory, 'public', 'lighthouse', 'latest.json'),
        'utf8'
      )
    );
    expect(badge.message).toBe(
      'Perf 100 · A11y 100 · BP 100 · SEO 100 · Agentic 80'
    );
    expect(badge.color).toBe('yellow');

    const evidence = JSON.parse(
      readFileSync(path.join(tempDirectory, 'data', 'lighthouse.json'), 'utf8')
    );
    expect(evidence).toEqual({
      auditedUrl: 'https://www.yuniorbatista.com/',
      auditedAt: '2026-11-20T21:57:45.986Z',
      formFactor: 'mobile',
      performance: 100,
      accessibility: 100,
      bestPractices: 100,
      seo: 100,
      agenticBrowsing: 80,
      reportUrl: 'https://example.test/lighthouse-report',
    });
  });
});
