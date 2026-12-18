// Post-process the exported architecture map (public/floorplan/index.html) for the website:
// - moves the embedded woff2 fonts to public/floorplan/fonts/ so the browser loads only the
//   unicode-range subsets the page actually uses and can cache them across visits
// - moves the ELK layout engine to a cached external script (public/floorplan/elk.bundled.js)
// - minifies the inline scripts and CSS
// - recomputes the Content-Security-Policy hashes for the resulting page
// Usage: node scripts/optimize-floorplan.mjs (run from the repository root)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const terser = require(path.join(path.dirname(require.resolve('next/package.json')), 'dist/compiled/terser/bundle.min.js'));
let lightningcss = null;
try { lightningcss = require('lightningcss'); } catch { /* optional */ }

const mapDir = 'public/floorplan';
const pagePath = path.join(mapDir, 'index.html');
let html = fs.readFileSync(pagePath, 'utf8');
const zlib = await import('node:zlib');
const before = { raw: Buffer.byteLength(html), gzip: zlib.gzipSync(html).length };

const sha256B64 = (buf) => crypto.createHash('sha256').update(buf).digest('base64');
const hashScript = (body) => sha256B64(Buffer.from(body.replace(/\r\n?/g, '\n'), 'utf8'));

// Locate inline <script> blocks by scanning for tags instead of matching them with one regex.
// A regex over <script>...</script> is flagged by CodeQL as unsafe HTML filtering and misses
// cases real browsers accept (upper case tags, spaces in the closing tag, ...).
const isTagEnd = (c) => c === undefined || '\t\n\f\r />'.includes(c);
const lowerOf = (s) => s.replace(/[A-Z]/g, (c) => c.toLowerCase());
function scriptBlocks(html) {
  const lower = lowerOf(html);
  const out = [];
  let i = 0;
  while (i < lower.length) {
    const start = lower.indexOf('<script', i);
    if (start < 0) break;
    if (!isTagEnd(lower[start + 7])) { i = start + 7; continue; }
    const openEnd = lower.indexOf('>', start + 7);
    if (openEnd < 0) break;
    let endStart = -1;
    let j = openEnd + 1;
    while (j < lower.length) {
      const close = lower.indexOf('</script', j);
      if (close < 0) break;
      if (isTagEnd(lower[close + 8])) { endStart = close; break; }
      j = close + 8;
    }
    if (endStart < 0) break;
    const closeEnd = lower.indexOf('>', endStart + 8);
    if (closeEnd < 0) break;
    out.push({ start, openEnd, endStart, end: closeEnd + 1, attrs: html.slice(start + 7, openEnd), body: html.slice(openEnd + 1, endStart) });
    i = closeEnd + 1;
  }
  return out;
}
function replaceScripts(html, replacer) {
  const blocks = scriptBlocks(html);
  if (blocks.length === 0) return html;
  let out = '';
  let last = 0;
  for (const b of blocks) {
    out += html.slice(last, b.start) + replacer(b.attrs, b.body);
    last = b.end;
  }
  return out + html.slice(last);
}

// 1. Fonts: pull data: font payloads out of the CSS into files.
const fontsDir = path.join(mapDir, 'fonts');
fs.mkdirSync(fontsDir, { recursive: true });
const FONT_FILES = {
  'Inter': { latin: 'inter-latin.woff2', 'latin-ext': 'inter-latin-ext.woff2' },
  'JetBrains Mono': { latin: 'jetbrains-mono-latin.woff2', 'latin-ext': 'jetbrains-mono-latin-ext.woff2' },
};
const cssBlocks = /<style([^>]*)>([\s\S]*?)<\/style>/gi;
html = html.replace(cssBlocks, (full, attrs, css) => {
  if (!css.includes('data:font/woff2;base64,')) return full;
  const out = css.replace(/@font-face\{([^}]*)\}/g, (rule, body) => {
    const dataUrl = /url\((['"]?)data:font\/woff2;base64,([A-Za-z0-9+/=]+)\1\)/.exec(body);
    if (!dataUrl) return rule;
    const family = (/font-family:\s*"?([^;"]+)"?/.exec(body) || [])[1]?.trim() || '';
    const range = (/unicode-range:\s*([^;}]+)/.exec(body) || [])[1] || '';
    const subset = range.includes('U+0100-02BA') ? 'latin-ext' : 'latin';
    const file = FONT_FILES[family]?.[subset];
    if (!file) throw new Error('Unknown embedded font: ' + family + ' / ' + subset);
    fs.writeFileSync(path.join(fontsDir, file), Buffer.from(dataUrl[2], 'base64'));
    return rule.replace(dataUrl[0], 'url(fonts/' + file + ')');
  });
  return '<style' + attrs + '>' + out + '</style>';
});

// 2. Scripts: extract ELK, minify everything inline.
const elkFile = 'elk.bundled.js';
let elkRaw = 0, elkMin = 0;
const jobs = [];
html = replaceScripts(html, (attrs, body) => {
  if (/\ssrc\s*=/.test(attrs) || /^\s*$/.test(body)) return '<script' + attrs + '>' + body + '</script>';
  jobs.push({ attrs, body });
  return '\u0000SCRIPT' + (jobs.length - 1) + '\u0000';
});
const minifyOpts = { ecma: 2020, compress: { passes: 2 }, mangle: true, format: { comments: false } };
const results = [];
for (const { attrs, body } of jobs) {
  const result = await terser.minify(body, minifyOpts);
  if (result.error) throw result.error;
  // Same escaping the page builder uses so a string can never close the script block.
  const code = result.code.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '\\x3C!--');
  if (body.length > 500000 && body.includes('ELK')) {
    elkRaw = body.length; elkMin = code.length;
    fs.writeFileSync(path.join(mapDir, elkFile), code);
    const digest = sha256B64(Buffer.from(code, 'utf8'));
    results.push('<script src="' + elkFile + '" integrity="sha256-' + digest + '"></script>');
  } else {
    results.push('<script' + attrs + '>' + code + '</script>');
  }
}
html = html.replace(/\u0000SCRIPT(\d+)\u0000/g, (_, i) => results[Number(i)]);

// 3. CSS minify (remaining style blocks).
if (lightningcss) {
  html = html.replace(cssBlocks, (full, attrs, css) => {
    try {
      const out = lightningcss.transform({ filename: 'floorplan.css', code: Buffer.from(css), minify: true });
      return '<style' + attrs + '>' + out.code.toString('utf8') + '</style>';
    } catch { return full; }
  });
}

// 4. Recompute CSP: inline script hashes in document order, plus the external ELK hash.
const hashes = [];
for (const block of scriptBlocks(html)) {
  if (/\ssrc\s*=/.test(block.attrs)) {
    const integrity = /integrity="sha256-([^"]+)"/.exec(block.attrs);
    if (integrity) hashes.push(integrity[1]);
  } else if (block.body.trim()) {
    hashes.push(hashScript(block.body));
  }
}
const scriptSrc = hashes.map((h) => "'sha256-" + h + "'").join(' ') || "'none'";
const policy = "default-src 'none'; script-src " + scriptSrc + "; style-src 'unsafe-inline'; img-src data:; font-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'";
html = html.replace(/<meta http-equiv="Content-Security-Policy"([^>]*?) content="[^"]*">/, '<meta http-equiv="Content-Security-Policy"$1 content="' + policy + '">');

fs.writeFileSync(pagePath, html, 'utf8');
const afterRaw = Buffer.byteLength(html);
const afterGzip = zlib.gzipSync(html).length;
console.log(JSON.stringify({
  html: { raw: [before.raw, afterRaw], gzip: [before.gzip, afterGzip] },
  elk: { raw: [elkRaw, elkMin] },
  elkFileBytes: fs.statSync(path.join(mapDir, elkFile)).size,
  fontFiles: Object.values(FONT_FILES).flatMap((s) => Object.values(s)).map((f) => [f, fs.statSync(path.join(fontsDir, f)).size]),
  hashes: hashes.length,
}, null, 2));
