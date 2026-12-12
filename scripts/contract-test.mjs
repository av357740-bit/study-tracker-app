#!/usr/bin/env node
// PHASE E2: static MCP contract check (no running server needed).
// Every tool in MCP_TOOLS must have a dispatch branch, and every schema
// property should be read somewhere in the tool handler.
import fs from 'fs';
import path from 'path';

const root = process.cwd();
const src = fs.readFileSync(path.join(root, 'server.ts'), 'utf8');
let fails = 0, warns = 0;
const ok = (m) => console.log('  PASS   ' + m);
const fail = (m) => { console.log('  FAIL   ' + m); fails++; };
const warn = (m) => { console.log('  WARN   ' + m); warns++; };

console.log('\n===== contract-test =====\n');

// ---- slice MCP_TOOLS block ----
const start = src.indexOf('const MCP_TOOLS = [');
if (start < 0) { fail('MCP_TOOLS not found'); process.exit(1); }
let i = src.indexOf('[', start), depth = 0, end = -1;
for (let j = i; j < src.length; j++) {
  const c = src[j];
  if (c === '[' || c === '{') depth++;
  else if (c === ']' || c === '}') { depth--; if (depth === 0) { end = j; break; } }
}
const block = src.slice(i, end + 1);

// ---- collect tools: name + schema property keys ----
const tools = [];
const nameRe = /"name"\s*:\s*"([^"]+)"/g;
let m;
while ((m = nameRe.exec(block)) !== null) {
  const toolStart = m.index;
  const next = block.indexOf('"name"', nameRe.lastIndex);
  const slice = block.slice(toolStart, next < 0 ? block.length : next);
  const props = [];
  const pm = slice.match(/"properties"\s*:\s*\{([\s\S]*?)\}\s*\}?\s*,?\s*"required"/);
  const pmAny = slice.match(/"properties"\s*:\s*\{([\s\S]*)/);
  const propBlock = pm ? pm[1] : (pmAny ? pmAny[1] : '');
  const pk = /"([A-Za-z_][\w]*)"\s*:\s*\{/g;
  let p;
  while ((p = pk.exec(propBlock)) !== null) {
    if (p[1] !== 'type' && p[1] !== 'description' && p[1] !== 'enum' && p[1] !== 'properties') props.push(p[1]);
    if (props.length > 30) break;
  }
  tools.push({ name: m[1], props: [...new Set(props)] });
}
console.log(`  ${tools.length} MCP tools found`);

// ---- handler body ----
const hStart = src.indexOf('async function handleMcpToolCall');
const hEnd = hStart < 0 ? -1 : src.indexOf('\nasync function', hStart + 10);
const handler = hStart < 0 ? '' : src.slice(hStart, hEnd > 0 ? hEnd : src.length);
if (!handler) fail('handleMcpToolCall not found');

// ---- every tool must be dispatched ----
const undef = tools.filter(t => !handler.includes(`'${t.name}'`) && !handler.includes(`"${t.name}"`));
undef.length ? fail(`tools with no dispatch branch: ${undef.map(t => t.name).join(', ')}`)
             : ok(`all ${tools.length} tools have a dispatch branch`);

// ---- every schema property should be read somewhere in the handler ----
const unread = [];
for (const t of tools) {
  for (const prop of t.props) {
    if (prop === 'userId') continue; // handled centrally
    if (!new RegExp(`\\b${prop}\\b`).test(handler)) unread.push(`${t.name}.${prop}`);
  }
}
unread.length ? warn(`${unread.length} schema propert(ies) never read in handler: ${unread.slice(0, 12).join(', ')}${unread.length > 12 ? ' ...' : ''}`)
              : ok('every schema property is referenced in the handler');

console.log(`\n  ${fails} failed, ${warns} warnings\n`);
process.exit(fails ? 1 : 0);
