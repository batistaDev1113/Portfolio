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
const before = { raw: Buffer.byteLength(html), gzip: 0 };
const stat = async () => { const zlib = await import('node:zlib'); return zlib.gzipSync(fs.readFileSync(pagePath)).length; };
before.gzip = await stat();

const sha256B64 = (buf) => crypto.createHash('sha256').update(buf).digest('base64');
const hashScript = (body) => sha256B64(Buffer.from(body.replace(/\r\n?/g, '\n'), 'utf8'));

// 1. Fonts: pull data: font payloads out of the CSS into files.
const fontsDir = path.join(mapDir, 'fonts');
fs.mkdirSync(fontsDir, { recursive: true });
const FONT_FILES = {
  'Inter': { latin: 'inter-latin.woff2', 'latin-ext': 'inter-latin-ext.woff2' },
  'JetBrains Mono': { latin: 'jetbrains-mono-latin.woff2', 'latin-ext': 'jetbrains-mono-latin-ext.woff2' },
};
const cssBlocks = /<style([^>]*)>([\s\S]*?)<\/style>/g;
html = html.replace(cssBlocks, (full, attrs, css) => {
  if (!css.includes('data:font/woff2;base64,')) return full;
  let out = css.replace(/@font-face\{([^}]*)\}/g, (rule, body) => {
    const dataUrl = /url\((['"]?)data:font\/woff2;base64,([A-Za-z0-9+/=]+)\1\)/.exec(body);
    if (!dataUrl) return rule;
    const family = (/font-family:\s*"?([^;"]+)"?/.exec(body) || [])[1]?.trim() || '';
    const range = (/unicode-range:\s*([^;}]+)/.exec(body) || [])[1] || '';
    const subset = range.includes('U+0100-02BA') ? 'latin-ext' : 'latin';
    const file = FONT_FILES[family]?.[subset];
    if (!file) throw new Error('Unknown embedded font: ' + family + ' / ' + subset);
    const buf = Buffer.from(dataUrl[2], 'base64');
    fs.writeFileSync(path.join(fontsDir, file), buf);
    return rule.replace(dataUrl[0], 'url(fonts/' + file + ')');
  });
  // The remaining @font-face rules are small enough to leave readable.
  return '<style' + attrs + '>' + out + '</style>';
});

// 2. Scripts: extract ELK, minify everything inline.
const elkFile = 'elk.bundled.js';
const elkHashes = [];
let elkRaw = 0, elkMin = 0;
const scriptRe = /<script([^>]*)>([\s\S]*?)<\/script>/gi;
const pending = [];
html = html.replace(scriptRe, (full, attrs, body) => {
  if (/\ssrc\s*=/.test(attrs)) return full; // already external
  if (/^\s*$/.test(body)) return full;
  pending.push({ attrs, body });
  return '\u0000SCRIPT' + (pending.length - 1) + '\u0000';
});
const minifyOpts = { ecma: 2020, compress: { passes: 2 }, mangle: true, format: { comments: false } };
const results = [];
for (let i = 0; i < pending.length; i++) {
  const { attrs, body } = pending[i];
  const result = await terser.minify(body, minifyOpts);
  if (result.error) throw result.error;
  let code = result.code;
  // Same escaping the page builder uses so a string can never close the script block.
  code = code.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '\\x3C!--');
  if (body.length > 500000 && body.includes('ELK')) {
    elkRaw = body.length; elkMin = code.length;
    fs.writeFileSync(path.join(mapDir, elkFile), code);
    const digest = sha256B64(Buffer.from(code, 'utf8'));
    elkHashes.push(digest);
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
html = html.replace(/<script([^>]*)>([\s\S]*?)<\/script>/gi, (full, attrs, body) => {
  if (/\ssrc\s*=/.test(attrs)) {
    const integrity = /integrity="sha256-([^"]+)"/.exec(attrs);
    if (integrity) hashes.push(integrity[1]);
    return full;
  }
  if (body.trim()) hashes.push(hashScript(body));
  return full;
});
const scriptSrc = hashes.map((h) => "'sha256-" + h + "'").join(' ') || "'none'";
const policy = "default-src 'none'; script-src " + scriptSrc + "; style-src 'unsafe-inline'; img-src data:; font-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'";
html = html.replace(/<meta http-equiv="Content-Security-Policy"([^>]*?) content="[^"]*">/, '<meta http-equiv="Content-Security-Policy"$1 content="' + policy + '">');

fs.writeFileSync(pagePath, html, 'utf8');
const afterRaw = Buffer.byteLength(html);
const afterGzip = await stat();
const elkBytes = fs.statSync(path.join(mapDir, elkFile)).size;
console.log(JSON.stringify({
  html: { raw: [before.raw, afterRaw], gzip: [before.gzip, afterGzip] },
  elk: { raw: [elkRaw, elkMin] },
  elkFileBytes: elkBytes,
  fontFiles: Object.values(FONT_FILES).flatMap((s) => Object.values(s)).map((f) => [f, fs.statSync(path.join(fontsDir, f)).size]),
  hashes: hashes.length,
}, null, 2));
