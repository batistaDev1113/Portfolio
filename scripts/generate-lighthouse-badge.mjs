#!/usr/bin/env node
/**
 * scripts/generate-lighthouse-badge.mjs
 *
 * Reads LHCI's `.lighthouseci/lhr-*.json` output and writes a
 * Shields.io endpoint JSON to `public/lighthouse/latest.json`.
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
  console.error('❌ No .lighthouseci/ directory found. Did you run LHCI collect first?');
  process.exit(1);
}

// Find all LHR JSON files, sort by name (timestamp prefix ensures chronological order)
const lhrFiles = readdirSync(lhciDir)
  .filter(f => f.startsWith('lhr-') && f.endsWith('.json'))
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
const perf = Math.round(categories.performance.score * 100);
const a11y = Math.round(categories.accessibility.score * 100);
const bestPractices = Math.round(categories['best-practices'].score * 100);
const seo = Math.round(categories.seo.score * 100);
const agenticBrowsing = Math.round(categories['agentic-browsing'].score * 100);

// Derive color from minimum score
const minScore = Math.min(perf, a11y, bestPractices, seo, agenticBrowsing);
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
  message: `Perf ${perf} · A11y ${a11y} · BP ${bestPractices} · SEO ${seo} · Agentic ${agenticBrowsing}`,
  color,
};

const outputPath = 'public/lighthouse/latest.json';
mkdirSync('public/lighthouse', { recursive: true });
writeFileSync(outputPath, JSON.stringify(badgeData, null, 2));
console.log(`✓ Generated Shields.io badge JSON at ${outputPath}`);
console.log(`  Scores: perf=${perf} a11y=${a11y} bp=${bestPractices} seo=${seo} agentic=${agenticBrowsing} → color=${color}`);
