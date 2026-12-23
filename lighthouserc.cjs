const auditUrl = process.env.LHCI_URL || 'http://127.0.0.1:3000/';

module.exports = {
  ci: {
    collect: {
      url: [auditUrl],
      numberOfRuns: 1,
      ...(process.env.LHCI_URL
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
        'categories:performance': ['error', { minScore: 0.9 }],
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.01 }],
      },
    },
    upload: {
      target: 'temporary-public-storage',
    },
  },
};
