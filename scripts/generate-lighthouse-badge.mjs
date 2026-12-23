#!/usr/bin/env node
/**
 * scripts/generate-lighthouse-badge.mjs
 *
 * Reads LHCI's `.lighthouseci/lhr-*.json` output and generates both the
 * Shields.io endpoint JSON and the dated snapshot consumed by the site.
 * Both outputs therefore come from the same Lighthouse report artifact.
 *
 * Run manually:  node scripts/generate-lighthouse-badge.mjs
 * Auto-run via:  GitHub Actions workflow (lighthouse.yml)
 */

import {
  readdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
} from 'node:fs';
import process from 'node:process';

const lhciDir = '.lighthouseci';

if (!existsSync(lhciDir)) {
  console.error(
    '❌ No .lighthouseci/ directory found. Did you run LHCI collect first?'
  );
  process.exit(1);
}

// Find all LHR JSON files, sort by name (timestamp prefix ensures chronological order)
const lhrFiles = readdirSync(lhciDir)
  .filter((f) => f.startsWith('lhr-') && f.endsWith('.json'))
  .sort()
  .reverse(); // newest first

if (lhrFiles.length === 0) {
  console.error('❌ No LHR JSON files found in .lighthouseci/');
  process.exit(1);
}

// Read the latest LHR
const latestLHR = JSON.parse(readFileSync(lhciDir + '/' + lhrFiles[0], 'utf8'));

// Extract category scores (LHCI stores these as 0-1 decimal values)
// The LHR JSON itself (not wrapped in lighthouseResult) has top-level categories
const categories = latestLHR.categories;
const toPercent = (category, name) => {
  if (typeof category?.score !== 'number') {
    throw new Error(`Lighthouse report has no numeric ${name} score`);
  }
  return Math.round(category.score * 100);
};
const perf = toPercent(categories.performance, 'performance');
const a11y = toPercent(categories.accessibility, 'accessibility');
const bestPractices = toPercent(categories['best-practices'], 'best-practices');
const seo = toPercent(categories.seo, 'seo');
const agenticBrowsing =
  typeof categories['agentic-browsing']?.score === 'number'
    ? toPercent(categories['agentic-browsing'], 'agentic-browsing')
    : undefined;

// Derive color from the lowest available category score
const minScore = Math.min(
  ...[perf, a11y, bestPractices, seo, agenticBrowsing].filter(
    (score) => score !== undefined
  )
);
let color;
if (minScore >= 95) color = 'brightgreen';
else if (minScore >= 90) color = 'green';
else if (minScore >= 80) color = 'yellow';
else if (minScore >= 60) color = 'orange';
else color = 'red';

// Write Shields.io endpoint JSON
const badgeData = {
  schemaVersion: 1,
  label: 'lighthouse',
  message: `Perf ${perf} · A11y ${a11y} · BP ${bestPractices} · SEO ${seo}${
    agenticBrowsing === undefined ? '' : ` · Agentic ${agenticBrowsing}`
  }`,
  color,
};

const outputPath = 'public/lighthouse/latest.json';
mkdirSync('public/lighthouse', { recursive: true });
writeFileSync(outputPath, JSON.stringify(badgeData, null, 2));
console.log(`✓ Generated Shields.io badge JSON at ${outputPath}`);
console.log(
  `  Scores: perf=${perf} a11y=${a11y} bp=${bestPractices} seo=${seo}${
    agenticBrowsing === undefined ? '' : ` agentic=${agenticBrowsing}`
  } → color=${color}`
);

const evidence = {
  auditedUrl:
    latestLHR.finalDisplayedUrl ||
    latestLHR.finalUrl ||
    latestLHR.requestedUrl ||
    '',
  auditedAt: latestLHR.fetchTime || '',
  formFactor: latestLHR.configSettings?.formFactor || 'unknown',
  performance: perf,
  accessibility: a11y,
  bestPractices,
  seo,
  ...(agenticBrowsing === undefined ? {} : { agenticBrowsing }),
  reportUrl: process.env.LHCI_REPORT_URL || '',
};
const evidenceOutputPath = 'data/lighthouse.json';
mkdirSync('data', { recursive: true });
writeFileSync(evidenceOutputPath, JSON.stringify(evidence, null, 2) + '\n');
console.log(`✓ Generated site audit snapshot at ${evidenceOutputPath}`);
