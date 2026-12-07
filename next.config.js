/** @type {import('next').NextConfig} */

const nextConfig = {
  // Source maps are uploaded to Sentry via withSentryConfig below; keep them
  // out of the browser bundle to reduce TBT and per-chunk transfer on both
  // mobile and desktop.
  productionBrowserSourceMaps: false,

  // Performance optimizations
  reactCompiler: true,
  experimental: {
    optimizePackageImports: ['react-icons'],
    turbopackFileSystemCacheForDev: true,
    optimizeCss: true,
  },

  // Compiler optimizations
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },

  // Image optimizations (Next.js handles SVG assets natively; no extra loader needed)
  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 2592000,
    qualities: [75, 80, 90],
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },

  // Security and discovery headers
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            // Kept in sync with frame-ancestors 'none' in the CSP above.
            // X-Frame-Options is still sent because older browsers do not
            // implement frame-ancestors.
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            // Deny every powerful browser feature this site never uses. A
            // portfolio needs none of these, so an injected script gets no
            // camera, microphone, location or payment access. `browsing-topics`
            // is denied explicitly because it is enabled by default.
            key: 'Permissions-Policy',
            value: [
              'accelerometer=()',
              'ambient-light-sensor=()',
              'autoplay=()',
              'battery=()',
              'browsing-topics=()',
              'camera=()',
              'display-capture=()',
              'geolocation=()',
              'gyroscope=()',
              'hid=()',
              'idle-detection=()',
              'magnetometer=()',
              'microphone=()',
              'midi=()',
              'payment=()',
              'publickey-credentials-get=()',
              'screen-wake-lock=()',
              'serial=()',
              'usb=()',
              'xr-spatial-tracking=()',
            ].join(', '),
          },
          {
            // Cross-origin isolation. Both are safe here because nothing on
            // this site loads images or fonts cross-origin without CORS (the
            // Google fonts are served with it) and no page is designed to be
            // embedded elsewhere.
            key: 'Cross-Origin-Opener-Policy',
            value: 'same-origin',
          },
          {
            key: 'Cross-Origin-Resource-Policy',
            value: 'same-origin',
          },
          {
            // Every subresource this site loads is same-origin: scripts, images
            // (via /_next/image), the stylesheet, and the self-hosted fonts.
            // The only cross-origin references are plain links and JSON-LD
            // URLs, which COEP does not govern. 'credentialless' rather than
            // 'require-corp' so that if a third-party asset is ever added it
            // loads without CORP instead of silently breaking.
            key: 'Cross-Origin-Embedder-Policy',
            value: 'credentialless',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            // Set here rather than in proxy.ts on purpose. A nonce-based CSP
            // requires every page to render dynamically, because a prerendered
            // page is built before any request exists and therefore cannot
            // carry a nonce. Verified in this repo: with a nonce in the header
            // and a static '/', none of the 6 inline scripts received it, so
            // dropping 'unsafe-inline' would block hydration entirely.
            //
            // 'unsafe-inline' is therefore required. 'unsafe-eval' is not: the
            // production bundle contains no eval() or new Function(), so it is
            // development-only.
            key: 'Content-Security-Policy',
            value:
              [
                "default-src 'self'",
                process.env.NODE_ENV === 'development'
                  ? "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://vercel.live https://va.vercel-scripts.com"
                  : "script-src 'self' 'unsafe-inline' https://vercel.live https://va.vercel-scripts.com",
                // Fonts are self-hosted: layout.tsx uses next/font/google,
                // which downloads and serves the files from this origin at
                // build time. No request ever reaches fonts.googleapis.com or
                // fonts.gstatic.com, so neither is allowlisted. Re-add them
                // only if a raw <link> to Google Fonts is introduced.
                "style-src 'self' 'unsafe-inline'",
                "font-src 'self' data:",
                "img-src 'self' data: https: blob:",
                "connect-src 'self' https://vitals.vercel-insights.com https://vercel.live wss://ws-us3.pusher.com https://*.sentry.io",
                'worker-src blob:',
                // Nothing on this site is designed to be framed by another
                // origin, and no page embeds one. 'none' is stricter than
                // 'self' and matches X-Frame-Options: DENY below.
                "frame-ancestors 'none'",
                "base-uri 'self'",
                "form-action 'self'",
                // object-src does not inherit 'none' from default-src 'self',
                // so legacy plugin content (Flash, PDFs, applets) would
                // otherwise be loadable from this origin.
                "object-src 'none'",
                'upgrade-insecure-requests',
              ].join('; ') + ';',
          },
          {
            key: 'Link',
            value:
              '<https://www.yuniorbatista.com/.well-known/api-catalog>; rel="api-catalog", <https://www.yuniorbatista.com/openapi.json>; rel="describedby"; type="application/vnd.oai.openapi+json", <https://www.yuniorbatista.com/llms.txt>; rel="help"; type="text/plain", <https://www.yuniorbatista.com/index.md>; rel="alternate"; type="text/markdown"',
          },
        ],
      },
    ];
  },

  reactStrictMode: true,
  outputFileTracingRoot: __dirname,

  // Keep old lowercase /resume.pdf links working. The canonical asset lives at
  // /Yunior-Batista-Resume.pdf; a permanent redirect avoids the 404 without
  // duplicating the file.
  async redirects() {
    return [
      {
        source: '/resume.pdf',
        destination: '/Yunior-Batista-Resume.pdf',
        permanent: true,
      },
    ];
  },
  poweredByHeader: false,
  compress: true,
};

module.exports = nextConfig;

// Sentry v11: withSentryConfig now lives in '@sentry/nextjs/config'
// and takes a single options object.
const { withSentryConfig } = require('@sentry/nextjs/config');

module.exports = withSentryConfig(module.exports, {
  // Suppresses source map uploading logs during build
  silent: true,
  org: 'software-engineer-dn',
  project: 'portfolio-nextjs',

  // Source maps are uploaded, then deleted so they never ship to the browser
  sourcemaps: {
    disable: process.env.NODE_ENV === 'development',
    deleteSourcemapsAfterUpload: true,
  },

  // Don't fail the build on Sentry API errors
  errorHandler: (err) => {
    console.warn('Sentry CLI warning:', err);
    return false;
  },

  // Release configuration to prevent timeouts
  release: {
    finalize: false,
    deploy: {
      env: process.env.NODE_ENV,
    },
  },

  // Routes browser requests to Sentry through a Next.js rewrite to get past ad-blockers
  tunnelRoute: '/monitoring',

  webpack: {
    // Tree-shake Sentry debug logging (was disableLogger)
    treeshake: {
      removeDebugLogging: true,
    },
    // Vercel Cron Monitors instrumentation (was automaticVercelMonitors)
    automaticVercelMonitors: true,
  },
});
