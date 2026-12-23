const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');

describe('Lighthouse CI budget', () => {
  const originalAuditUrl = process.env.LHCI_URL;

  afterEach(() => {
    jest.resetModules();
    if (originalAuditUrl === undefined) {
      delete process.env.LHCI_URL;
    } else {
      process.env.LHCI_URL = originalAuditUrl;
    }
  });

  function loadConfig() {
    return require('../lighthouserc.cjs').ci;
  }

  test('starts a local production server for the default mobile audit', () => {
    delete process.env.LHCI_URL;
    const config = loadConfig();

    expect(config.collect.url).toEqual(['http://127.0.0.1:3000/']);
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

  test('fails the audit when performance or layout-shift budgets regress', () => {
    const config = loadConfig();

    expect(config.assert.assertions['categories:performance']).toEqual([
      'error',
      { minScore: 0.9 },
    ]);
    expect(config.assert.assertions['cumulative-layout-shift']).toEqual([
      'error',
      { maxNumericValue: 0.01 },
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
      'echo "**Audited URL:** ${{ steps.lhci.outputs.audited_url }}" >> $GITHUB_STEP_SUMMARY'
    );
  });
});
