#!/usr/bin/env node
// PHASE E1: static UI lint for index.html. No external deps.
import fs from 'fs';
import path from 'path';

const root = process.cwd();
function readAppJs() {
  try {
    const dir = path.join(root, 'public');
    return fs.readdirSync(dir).filter((f) => /^app-.*\.js$/.test(f)).sort()
      .map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  } catch (e) { return ''; }
}
const indexRaw = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const rawHtml = indexRaw + '\n' + readAppJs();
// scan markup only for ids/handlers — never JS string literals inside <script>
const html = indexRaw.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
let fails = 0, warns = 0;
const ok = (m) => console.log('  PASS   ' + m);
const fail = (m) => { console.log('  FAIL   ' + m); fails++; };
const warn = (m) => { console.log('  WARN   ' + m); warns++; };

console.log('\n===== lint-ui =====\n');

// 1. duplicate element ids
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
const dupes = [...new Set(ids.filter((v, i) => ids.indexOf(v) !== i))];
dupes.length ? fail(`duplicate ids: ${dupes.join(', ')}`) : ok(`no duplicate ids (${ids.length} ids)`);

// 2. literal getElementById targets (missing => WARN; all known ones are null-guarded)
const idSet = new Set(ids);
// ids the app builds at runtime (id="x" in markup, or id:'x' / .id = 'x' in JS)
const created = new Set([...rawHtml.matchAll(/\b(?:id|\.id)\s*[:=]\s*['"]([^'"]+)['"]/g)].map(m => m[1]));
const gets = [...new Set([...rawHtml.matchAll(/getElementById\(\s*['"]([^'"]+)['"]\s*\)/g)].map(m => m[1]))];
const missing = gets.filter(g => !idSet.has(g) && !created.has(g));
missing.length ? warn(`${missing.length} getElementById targets absent from markup (must stay null-guarded): ${missing.slice(0, 8).join(', ')}${missing.length > 8 ? ' ...' : ''}`)
               : ok(`every getElementById target exists in markup (${gets.length} ids)`);

// 3. CDN URLs must be version-pinned
const urls = [...rawHtml.matchAll(/<(?:script|link)[^>]+?(?:src|href)="(https?:\/\/[^"]+)"/g)].map(m => m[1]);
const cdnHost = /(unpkg\.com|jsdelivr\.net|cdnjs\.cloudflare\.com)/;
const pinned = (u) => /@\d/.test(u) || /\/libs\/[^/]+\/\d+\.\d+/.test(u) || /\/\d+\.\d+\.\d+\//.test(u);
const unpinned = urls.filter(u => cdnHost.test(u) && (/@latest\b/.test(u) || !pinned(u)));
unpinned.length ? fail(`unpinned CDN URLs: ${unpinned.join(', ')}`) : ok(`all ${urls.filter(u => cdnHost.test(u)).length} versioned CDN URLs are pinned`);

// 4. empty catch blocks (fail on named empty catches; warn transparently on bare/underscore empty catches)
const emptyCatch = [...rawHtml.matchAll(/catch\s*\(\s*(?!_)[A-Za-z_$][\w$]*\s*\)\s*\{\s*\}/g)];
emptyCatch.length ? fail(`${emptyCatch.length} empty catch block(s)`) : ok('no named silently-empty catch blocks');
const silentAnyCatch = [...rawHtml.matchAll(/catch\s*(?:\(\s*_\s*\))?\s*\{\s*\}/g)];
if (silentAnyCatch.length > 0) {
  warn(`${silentAnyCatch.length} bare/underscore empty catch block(s) (tracked for progressive cleanup)`);
}

// 5. inline handler names must be defined somewhere
const RESERVED = new Set(['if', 'for', 'while', 'return', 'switch', 'catch', 'typeof', 'new', 'this', 'else']);
const inlineNames = [...new Set([...html.matchAll(/\son[a-z]+="\s*([A-Za-z_$][\w$]*)\s*\(/g)].map(m => m[1]))].filter(n => !RESERVED.has(n));
const undef = inlineNames.filter(n => !new RegExp(`function\\s+${n}\\b|\\b${n}\\s*=|window\\.${n}\\s*=`).test(rawHtml));
undef.length ? fail(`inline handlers with no definition: ${undef.join(', ')}`) : ok(`all ${inlineNames.length} inline handler names are defined`);

// 6. content slated for removal in later phases (WARN until Phase 1B / 6 land)
for (const [label, re] of [['dpt-mode', /dpt-mode/gi], ['PWABuilder', /pwabuilder/gi], ['Median', /median\.co/gi]]) {
  const n = (html.match(re) || []).length;
  n ? warn(`${label} still referenced ${n} time(s) — scheduled for removal (Phase 1B / 6)`) : ok(`no ${label} references`);
}

console.log(`\n  ${fails} failed, ${warns} warnings\n`);
process.exit(fails ? 1 : 0);
