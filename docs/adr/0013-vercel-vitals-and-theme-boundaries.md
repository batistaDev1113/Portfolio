# ADR 0013: Vercel field metrics and narrow theme boundaries

- **Status:** Accepted
- **Date:** 2026-12-23

## Context

Synthetic Lighthouse measurements already looked good, but the app had no
explicit field-data integration for real-user LCP, CLS, INP, FCP, or TTFB.
That left no way to validate those results against actual visitors or route
and device variation.

The existing Lighthouse evidence also estimated unused client JavaScript.
`Hero` and `Project` were complete Client Components primarily to select a
theme-dependent image after mounting. Server/Client boundaries therefore
included more static text, links, and card markup than the theme behavior
required. Client-side experiments needed measurements rather than an
assumption that any refactor would improve performance.

## Decision

Use one `ObservabilityBoundary` for Vercel Analytics and Vercel Speed
Insights. Mount it only when `process.env.VERCEL` is present, preserving
collection for production and preview deployments without requesting
Vercel-only script endpoints from localhost or GitHub-hosted production
builds. Enable and verify Speed Insights in the Vercel project dashboard
before treating this as production evidence; the local integration proves
only the environment boundary, not a live traffic baseline.

Move theme-dependent images into small Client Components:

- `ThemePortrait` owns only the hero portrait.
- `ProjectImage` owns only each project's thumbnail and optional light variant.

The rest of the Hero and project-card markup becomes server-rendered. Keep
the existing `mounted` guard so the initial server/client image selection
remains deterministic, without adding a theme flash or changing the image
attributes.

Retain this boundary because a controlled three-run local comparison did
not regress the core measurements. Do not assert that it reduces unused JS
across every bundle or proves improvement for actual visitors.

## Alternatives considered

- **Custom `sendBeacon` endpoint:** rejected because a new endpoint,
  validation, payload storage, and an observability backend would make a
  simple field-reporting change disproportionately complex.
- **Load Vercel scripts on every host:** rejected because localhost does
  not serve Vercel's injected analytics routes, producing 404 and MIME
  errors and making browser diagnostics dishonest.
- **Keep complete Hero/project cards in the client graph:** kept only if
  isolation regressed measurements, accessibility, or behavior. Measurements
  supported the smaller islands instead.
- **Optimize for unused JS alone:** rejected. The actual goal is adequate
  server/client separation and real-user validation, not a marginal byte
  saving that adds unjustified abstractions.

## Measured comparison

Three local mobile Lighthouse runs contributed to each median. These are
synthetic measurements on one machine, not real-user percentiles. The full
baseline and isolated variants used identical commands, Next.js 16.5.3,
Node.js 22.22.2, and dependency versions, with mobile viewport emulation,
4x CPU slowdown, simulated 150 ms RTT, and Lighthouse 13.9.0.

| Measure | Full Hero/project clients | Isolated theme-image clients | Change |
| --- | ---: | ---: | ---: |
| Performance score | 100 | 100 | unchanged |
| LCP | 920 ms | 919 ms | -1 ms |
| Total Blocking Time | 50 ms | 38 ms | about 24% lower |
| Cumulative Layout Shift | 0 | 0 | unchanged |
| Estimated unused JS | 27,527 bytes | 27,610 bytes | +83 bytes, about 0.3% higher |
| Total transfer | 388,186 bytes | 379,123 bytes | 9,061 bytes, about 2.3% lower |

[All six datasets, raw report hashes, exact commands, configuration, and
source identifiers are recorded in the evidence file](evidence/0013-lighthouse-boundary.json).

The unused-JS estimate is effectively flat. The lower TBT and transfer were
worth keeping, but the limited runs do not demonstrate a guaranteed causal
improvement or a real-user p75 result.

## Consequences

- Deployed Vercel traffic can provide field LCP, CLS, INP, FCP, and TTFB
  through the supported provider. Any dashboard enablement or sampling
  requirements must be checked at release; no production traffic is claimed
  to exist yet.
- Static Hero/project UI no longer hydrates merely to select an image.
- Two small Client Components preserve the same theme-switching behavior.
- `@vercel/speed-insights` is pinned exactly in the package manifest and
  lockfile. Production `npm audit --omit=dev --audit-level=critical`
  completed with no reported vulnerabilities.
- No custom analytics transport, backend, production data, or secrets are
  introduced.

## Verification

- Production build and independent TypeScript checks pass.
- All 58 Jest assertions pass with `npm test` and no `--forceExit`; the
  observability tests assert no local scripts and both script components
  under `VERCEL=1`.
- Hero, project-image, conversion, and timer regressions pass.
- Three local Lighthouse runs were compared before and after the boundary
  change; the median values above are the only performance evidence used.
- Real-user data, p75 metrics by route/device, and production Speed Insights
  enablement remain release verification work rather than established facts.
