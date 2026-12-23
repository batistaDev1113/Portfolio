const auditUrl = process.env.LHCI_URL || 'http://127.0.0.1:3000/';
const startLocalServer =
  process.env.LHCI_START_SERVER === 'true' || !process.env.LHCI_URL;

module.exports = {
  ci: {
    collect: {
      url: [auditUrl],
      numberOfRuns: 3,
      ...(!startLocalServer
        ? {}
        : {
            startServerCommand:
              'npm run start -- --hostname 127.0.0.1 --port 3000',
            startServerReadyPattern: 'Ready in',
          }),
      settings: {
        formFactor: 'mobile',
      },
    },
    assert: {
      assertions: {
        'categories:performance': [
          'error',
          { minScore: 0.9, aggregationMethod: 'median-run' },
        ],
        'cumulative-layout-shift': [
          'error',
          { maxNumericValue: 0.01, aggregationMethod: 'median' },
        ],
      },
    },
    upload: {
      target: 'temporary-public-storage',
    },
  },
};
