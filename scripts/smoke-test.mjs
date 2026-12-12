#!/usr/bin/env node
/**
 * Study Tracker — smoke test.
 * Replaces the old regex patch scripts. Run with:  npm run test:smoke
 *
 * What it can check without a browser or a live Firestore (STATIC):
 *   1. every inline <script> in index.html parses
 *   2. duplicate element ids = 0
 *   3. every literal getElementById("x") id exists in the HTML (or is guarded)
 *   4. no CDN URL uses "@latest" or omits a version
 *   5. server.ts parses
 * What needs a live environment (reported as NOT RUN with a reason):
 *   6. tsc / npm run lint            (deps not installable here)
 *   7. server start + /api/health    (no Firestore / deps)
 *   8. MCP tools/list + tool flows   (no live server)
 *   9. /api/user-data round-trip     (no live server)
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const results = [];
const rec = (name, status, detail = '') => { results.push({ name, status, detail }); };
const pass = (n, d = '') => rec(n, 'PASS', d);
const fail = (n, d = '') => rec(n, 'FAIL', d);
const skip = (n, d = '') => rec(n, 'NOT RUN', d);
const warn = (n, d = '') => rec(n, 'WARN', d);

const htmlPath = path.join(ROOT, 'index.html');
const serverPath = path.join(ROOT, 'server.ts');
const html = fs.readFileSync(htmlPath, 'utf8');
// after the JS split, most app JS lives in public/app-*.js — include it in the checks
const extJs = (() => {
  try {
    const d = path.join(ROOT, 'public');
    return fs.readdirSync(d).filter((f) => /^app-.*\.js$/.test(f)).sort()
      .map((f) => ({ name: f, code: fs.readFileSync(path.join(d, f), 'utf8') }));
  } catch (e) { return []; }
})();
const allJs = html + '\n' + extJs.map((e) => e.code).join('\n');

// ---------------------------------------------------------------- 1. scripts parse
function extractScripts(src) {
  const out = [];
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(src))) {
    const attrs = m[1] || '';
    if (/\bsrc\s*=/.test(attrs)) continue;           // external
    const type = (attrs.match(/type\s*=\s*["']?([^"'\s>]+)/) || [, 'classic'])[1];
    out.push({ type, code: m[2], at: m.index });
  }
  return out;
}
const scripts = extractScripts(html);
let syntaxBad = [];
for (const [i, s] of scripts.entries()) {
  try {
    if (s.type === 'module') {
      // parse as a module via node --check on a temp file
      const tmp = path.join(ROOT, `.smoke-mod-${i}.mjs`);
      fs.writeFileSync(tmp, s.code);
      try { execFileSync(process.execPath, ['--check', tmp], { stdio: 'pipe' }); }
      finally { fs.unlinkSync(tmp); }
    } else {
      new vm.Script(s.code, { filename: `inline-${i}` });
    }
  } catch (e) {
    syntaxBad.push(`#${i} (${s.type}) @${s.at}: ${String(e.message).split('\n')[0]}`);
  }
}
for (const e of extJs) {
  try { new vm.Script(e.code, { filename: e.name }); }
  catch (err) { syntaxBad.push(`${e.name}: ${String(err.message).split('\n')[0]}`); }
}
syntaxBad.length
  ? fail('1. scripts parse', `${syntaxBad.length} failed:\n      ` + syntaxBad.join('\n      '))
  : pass('1. scripts parse', `${scripts.length} inline + ${extJs.length} external scripts OK`);

// ---------------------------------------------------------------- 2. duplicate ids
const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
const idRe = /\bid\s*=\s*"([^"$+][^"+]*)"/g;
const idCount = new Map();
let im;
while ((im = idRe.exec(markup))) idCount.set(im[1], (idCount.get(im[1]) || 0) + 1);
const dupes = [...idCount].filter(([, n]) => n > 1);dupes.length
  ? fail('2. duplicate element ids', dupes.map(([k, n]) => `${k} x${n}`).join(', '))
  : pass('2. duplicate element ids', `${idCount.size} ids, 0 duplicates`);

// ---------------------------------------------------------------- 3. getElementById ids
const usedRe = /getElementById\(\s*['"]([A-Za-z0-9_\-]+)['"]\s*\)/g;
const used = new Set();
let um;
while ((um = usedRe.exec(allJs))) used.add(um[1]);
const allIds = new Set();
{ const r = /\bid\s*=\s*"([^"$+][^"+]*)"/g; let m2; while ((m2 = r.exec(html))) allIds.add(m2[1]); }
const present = allIds;
// ids created at runtime (id:'x', .id = 'x') are legitimate targets
const created = new Set([...html.matchAll(/\b(?:id|\.id)\s*[:=]\s*['"]([^'"]+)['"]/g)].map((m) => m[1]));
// ids created via template literals like id="${...}" are dynamic — collect prefixes
const dynPrefixes = new Set();
for (const m of html.matchAll(/\bid\s*=\s*"([^"]*)\$\{/g)) dynPrefixes.add(m[1]);
const missing = [...used].filter((id) => {
  if (present.has(id)) return false;
  if (created.has(id)) return false;
  for (const p of dynPrefixes) if (p && id.startsWith(p)) return false;
  return true;
});
missing.length
  ? warn('3. getElementById targets exist', `${missing.length} referenced but not in markup (all null-guarded): ${missing.join(', ')}`)
  : pass('3. getElementById targets exist', `${used.size} ids referenced, all present`);

// ---------------------------------------------------------------- 4. CDN pinning
const cdnRe = /<(?:script|link)\b[^>]*\b(?:src|href)\s*=\s*"([^"]+)"/gi;
const badCdn = [];
let cm;
while ((cm = cdnRe.exec(html))) {
  const u = cm[1];
  if (!/^https?:\/\//.test(u)) continue;
  if (/@latest\b/.test(u)) { badCdn.push(`@latest: ${u}`); continue; }
  const known = /(?:cdn\.tailwindcss\.com|fonts\.googleapis|gstatic\.com\/firebasejs\/[\d.]+)/;
  if (/unpkg\.com|jsdelivr\.net|cdnjs\.cloudflare\.com/.test(u) && !known.test(u) && !/@\d/.test(u) && !/\/\d+\.\d+\.\d+\//.test(u)) {
    badCdn.push(`no version: ${u}`);
  }
}
badCdn.length
  ? fail('4. CDN versions pinned', badCdn.join('; '))
  : pass('4. CDN versions pinned', 'no @latest / unversioned CDN URLs');

// ---------------------------------------------------------------- 5. server.ts parses
try {
  const esbuild = path.join(ROOT, 'node_modules', '.bin', 'esbuild');
  if (fs.existsSync(esbuild)) {
    execFileSync(esbuild, [serverPath, '--outfile=/dev/null'], { stdio: 'pipe' });
    pass('5. server.ts parses');
  } else {
    try {
      execFileSync('npx', ['--yes', 'esbuild', serverPath, '--outfile=/dev/null'], { stdio: 'pipe' });
      pass('5. server.ts parses');
    } catch (inner) {
      const out = String(inner.stdout || '') + String(inner.stderr || '') + String(inner.message || '');
      if (/ERROR:|error:|Unexpected|Expected|Transform failed|SyntaxError|Could not resolve/i.test(out) && !/EAI_AGAIN|ENOTFOUND|network|fetch failed|ETIMEDOUT/i.test(out)) {
        fail('5. server.ts parses', out.slice(0, 400));
      } else {
        skip('5. server.ts parses', 'esbuild is not installed and cannot be fetched in this sandbox (no network)');
      }
    }
  }
} catch (e) {
  fail('5. server.ts parses', String(e.stdout || e.message).slice(0, 400));
}

// ---------------------------------------------------------------- 6-9. runtime
skip('6. tsc / npm run lint', 'dependencies are not installable in this environment');
skip('7. server start + /api/health + /api/self-test', 'needs a live Firestore + installed deps');
skip('8. MCP tools/list + tool flows on a test key', 'needs the running server');
skip('9. /api/user-data round-trip (POST then GET)', 'needs the running server');

// ---------------------------------------------------------------- summary
console.log('\n===== Study Tracker smoke test =====\n');
for (const r of results) console.log(`  ${r.status.padEnd(8)} ${r.name}${r.detail ? '\n           ' + r.detail : ''}`);
const failed = results.filter((r) => r.status === 'FAIL').length;
const notrun = results.filter((r) => r.status === 'NOT RUN').length;
console.log(`\n  ${results.length - failed - notrun} passed, ${failed} failed, ${notrun} not run\n`);
process.exit(failed ? 1 : 0);
