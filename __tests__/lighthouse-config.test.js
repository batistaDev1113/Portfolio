const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');

describe('Lighthouse CI budget', () => {
  const originalAuditUrl = process.env.LHCI_URL;
  const originalStartServer = process.env.LHCI_START_SERVER;

  afterEach(() => {
    jest.resetModules();
    if (originalAuditUrl === undefined) {
      delete process.env.LHCI_URL;
    } else {
      process.env.LHCI_URL = originalAuditUrl;
    }
    if (originalStartServer === undefined) {
      delete process.env.LHCI_START_SERVER;
    } else {
      process.env.LHCI_START_SERVER = originalStartServer;
    }
  });

  function loadConfig() {
    return require('../lighthouserc.cjs').ci;
  }

  test('starts a local production server for the default mobile audit', () => {
    delete process.env.LHCI_URL;
    const config = loadConfig();

    expect(config.collect.url).toEqual(['http://127.0.0.1:3000/']);
    expect(config.collect.numberOfRuns).toBe(3);
    expect(config.collect.startServerCommand).toBe(
      'npm run start -- --hostname 127.0.0.1 --port 3000'
    );
    expect(config.collect.settings.formFactor).toBe('mobile');
  });

  test('does not start a local server when an audit URL is supplied', () => {
    process.env.LHCI_URL = 'https://www.yuniorbatista.com/';
    const config = loadConfig();

    expect(config.collect.url).toEqual(['https://www.yuniorbatista.com/']);
    expect(config.collect.startServerCommand).toBeUndefined();
  });

  test('starts a local server when a CLI URL and server startup are explicit', () => {
    process.env.LHCI_URL = 'http://127.0.0.1:3000/';
    process.env.LHCI_START_SERVER = 'true';
    const config = loadConfig();

    expect(config.collect.url).toEqual(['http://127.0.0.1:3000/']);
    expect(config.collect.startServerCommand).toBe(
      'npm run start -- --hostname 127.0.0.1 --port 3000'
    );
  });

  test('fails the audit when performance or layout-shift budgets regress', () => {
    const config = loadConfig();

    expect(config.assert.assertions['categories:performance']).toEqual([
      'error',
      { minScore: 0.9, aggregationMethod: 'median-run' },
    ]);
    expect(config.assert.assertions['cumulative-layout-shift']).toEqual([
      'error',
      { maxNumericValue: 0.01, aggregationMethod: 'median' },
    ]);
  });

  test('reports the effective URL for pull-request build audits', () => {
    const workflow = readFileSync(
      resolve(process.cwd(), '.github/workflows/lighthouse.yml'),
      'utf8'
    );

    expect(workflow).toContain(
      'echo "audited_url=${LHCI_URL:-http://127.0.0.1:3000/}" >> "$GITHUB_OUTPUT"'
    );
    expect(workflow).toContain(
      'npx @lhci/cli@latest autorun --collect.url="${LHCI_URL:-http://127.0.0.1:3000/}" 2>&1 | tee lhci-output.txt'
    );
    expect(workflow).toContain(
      'echo "**Audited URL:** ${{ steps.lhci.outputs.audited_url }}" >> $GITHUB_STEP_SUMMARY'
    );
  });
});
