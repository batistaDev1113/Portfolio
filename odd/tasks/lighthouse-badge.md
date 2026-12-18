# Feature: Lighthouse CI badge auto-published from main

Branch: `batistadev1113-lighthouse-badge` · Delivery: `single-pr` · Test runner: Jest (`npm test -- --watchAll=false`), Playwright (`npm run test:e2e`)

Objective: publish a verifiable Lighthouse score for the live site from CI on `main` and surface it on the portfolio case study, so the score is claimed from evidence rather than a hand-copied number.

## Specs

S1. A GitHub Actions workflow named `lighthouse` runs Lighthouse CI against the deployed production URL (`https://yuniorbatista.com`) on `push` to `main` and on `workflow_dispatch`, using an explicit `permissions: {}` block and pinned action versions, matching the existing sibling workflow pattern (`prod-smoke.yml`, `e2e-hero.yml`).

S2. The workflow runs LHCI with `--upload.target=temporary-public-storage` to produce a publicly viewable Lighthouse report URL, and generates a Shields.io endpoint JSON (`public/lighthouse/latest.json`) containing:
- `schemaVersion: 1`
- `label: "lighthouse"`
- `message` in the form `<performance> | <accessibility> | <best-practices> | <seo>`
- `color` derived from the lowest of the four scores (`brightgreen` >= 95, `green` >= 90, `yellow` >= 80, `orange` >= 60, `red` below 60)

S3. The workflow does not fail the build when a Lighthouse category score drops, but it does fail when the audit itself cannot run (network error, non-200 response, unparsable report). A score regression is reported, not silently swallowed and not turned into a merge blocker.

S4. `components/LighthouseBadge.tsx` accepts an optional `badgeUrl` prop; when provided it renders an `<img>` pointing at that URL with an alt text that names the audit source, and the existing inline score rendering stays unchanged when the prop is absent.

S5. `data/projects.json` gains, for the `portfolio` project only:
- `lighthouseBadgeUrl` — the Shields.io endpoint URL for the badge image
- `lighthouseReportUrl` — the URL to the verifiable LHCI report (GitHub Actions workflow page or LHCI temporary storage URL)
`types/project.ts` declares both as optional so other projects keep compiling unchanged.

S6. The project case study route renders the published badge image wrapped in a link to `lighthouseReportUrl` beneath the Outcome section when both are present, and renders nothing extra when they are absent. The "What I'd Improve Next" section also links to the report URL.

## Tasks

| ID | Spec | Route | Status | Evidence |
|---|---|---|---|---|
| T1 | S1, S2, S3 | inline | done | `.github/workflows/lighthouse.yml` + `scripts/generate-lighthouse-badge.mjs`; verified locally: LHCI collect → `98 \| 100 \| 100 \| 100`, color `brightgreen` |
| T2 | S4 | inline | done | 8/8 tests pass |
| T3 | S5, S6 | inline | done | `data/projects.json`, page render, types compile |
| T4 | S1-S6 | inline | done | Full Jest suite passes (48/48); workflow corrected to produce actual badge JSON; lint/typecheck clean |

## Log

L1. User request, verbatim: `/issue-fix How can we fix this issue and what do we need to do to accomplish that?`

L2. User request, verbatim: `take a look at my portfolio and look at the sections at the end of https://www.yuniorbatista.com/projects/portfolio on what i'd improve next and create a implementation plan on how we could tackle those improvements.`

L3. User request, verbatim: `The connector is connected now. Continue where you left off.`

L4. Scope decision: of the four "What I'd Improve Next" items, the user selected "Add Lighthouse CI badge" as the single improvement to implement in this feature.

L5. Scope note: the badge is published as a Shields.io endpoint JSON so the score is machine-verifiable from the repository without adding an external badge service account. The prior `LighthouseBadge` static numbers stay as-is; the published badge is additive.

L6. Clarification recorded during planning: `AGENTS.md` forbids weakening gates or contacting production without approval, so the workflow reads the public production URL only and never writes to the deployment.

L7. Workflow correction: `lhci autorun` with `--upload.target=temporary-public-storage` never writes `public/lighthouse/latest.json` to disk, so the artifact upload step referenced a file that did not exist. Fixed by switching to `--upload.target=filesystem`, adding `scripts/generate-lighthouse-badge.mjs` to read `.lighthouseci/lhr-*.json` and emit the Shields.io endpoint JSON, then uploading the generated artifact. Verified locally (scores `98 | 100 | 100 | 100` → `brightgreen`). Publishing the JSON to the `badge-data` branch (so the Shields.io URL resolves live) is deliberately out of scope: it requires `contents: write` and an explicit push decision.

L8. Verifiability fix (user feedback): workflow changed to `--upload.target=temporary-public-storage` to produce a real LHCI report URL; added `lighthouseReportUrl` to project data; page now wraps badge `<img>` in `<a href={lighthouseReportUrl}>` so users can click through to the actual Lighthouse report. Tested: full suite 48/48 pass, build succeeds, TypeScript clean.
