#!/usr/bin/env node
// PHASE E3: pure-logic unit tests. Extracts the real functions out of
// index.html / server.ts and exercises them with fake globals.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';

const root = process.cwd();
// after the JS split, app JS lives in public/app-*.js too — read it as well
function readAppJs() {
  try {
    const dir = path.join(root, 'public');
    return fs.readdirSync(dir).filter((f) => /^app-.*\.js$/.test(f)).sort()
      .map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
  } catch (e) { return ''; }
}
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8') + '\n' + readAppJs();
const server = fs.readFileSync(path.join(root, 'server.ts'), 'utf8');

function readFn(src, name) {
  const i = src.indexOf(`function ${name}(`);
  if (i < 0) throw new Error('function not found: ' + name);
  let j = src.indexOf('{', i), depth = 0;
  for (let k = j; k < src.length; k++) {
    const c = src[k];
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return src.slice(i, k + 1); }
  }
  throw new Error('unbalanced: ' + name);
}

// build a callable that closes over fake globals
function mk(fnSource, deps) {
  const names = Object.keys(deps);
  const vals = names.map(n => deps[n]);
  return new Function(...names, fnSource + '\nreturn ' + fnSource.match(/function\s+(\w+)/)[1] + ';')(...vals);
}

const fakeDay = () => '2026-10-03';

// ---------- getStudyDay ----------
test('getStudyDay: valid past date gives the right day number', () => {
  const data = { appStartDate: '2026-09-24', subjects: [] };
  const f = mk(readFn(html, 'getStudyDay'), { data, getLocalDateString: fakeDay });
  assert.equal(f(), 10); // 24 Sep -> 3 Oct inclusive = 10
});

test('getStudyDay: invalid date never yields NaN', () => {
  const data = { appStartDate: 'not-a-date', subjects: [] };
  const f = mk(readFn(html, 'getStudyDay'), { data, getLocalDateString: fakeDay });
  const r = f();
  assert.ok(Number.isFinite(r) && r >= 1, 'got ' + r);
});

test('getStudyDay: missing date with no history yields 1', () => {
  const data = { subjects: [] };
  const f = mk(readFn(html, 'getStudyDay'), { data, getLocalDateString: fakeDay });
  assert.equal(f(), 1);
});

test('getStudyDay: future start date clamps to 1', () => {
  const data = { appStartDate: '2027-01-01', subjects: [] };
  const f = mk(readFn(html, 'getStudyDay'), { data, getLocalDateString: fakeDay });
  assert.equal(f(), 1);
});

// ---------- isSubjectDoneToday ----------
test('isSubjectDoneToday: true only when every chapter completed that day', () => {
  const data = { subjects: [{ id: 's1', chapters: [
    { status: 'Completed', dateCompleted: '2026-10-03T05:00:00.000Z' },
    { status: 'Completed', dateCompleted: '2026-10-03T06:00:00.000Z' }
  ] }] };
  const f = mk(readFn(html, 'isSubjectDoneToday'), { data, getLocalDateString: fakeDay });
  assert.equal(f('s1'), true);
  assert.equal(f('s1', '2026-10-02'), false);
  assert.equal(f('nope'), false);
});

test('isSubjectDoneToday: a half-done subject is false', () => {
  const data = { subjects: [{ id: 's1', chapters: [
    { status: 'Completed', dateCompleted: '2026-10-03T05:00:00.000Z' },
    { status: 'Pending' }
  ] }] };
  const f = mk(readFn(html, 'isSubjectDoneToday'), { data, getLocalDateString: fakeDay });
  assert.equal(f('s1'), false);
});

// ---------- __mergeCloudIntoLocal ----------
test('__mergeCloudIntoLocal: never loses badges or history', () => {
  const data = {
    updatedAt: 100,
    gamification: { badges: ['a'], completedHistory: ['2026-10-01'] },
    dailyPlan: { '2026-10-03': { completedSubjects: ['s1'], completedTasks: [{ chapterId: 'c1' }] } },
    subjects: [{ id: 's1', chapters: [{}] }]
  };
  const incoming = {
    updatedAt: 200,
    gamification: { badges: ['b'], completedHistory: ['2026-10-02'] },
    dailyPlan: { '2026-10-03': { completedSubjects: ['s2'], completedTasks: [{ chapterId: 'c2' }] } }
  };
  const f = mk(readFn(html, '__mergeCloudIntoLocal'), { data, getLocalDateString: fakeDay });
  const m = f(incoming);
  assert.deepEqual(m.gamification.badges.sort(), ['a', 'b']);
  assert.deepEqual(m.gamification.completedHistory.sort(), ['2026-10-01', '2026-10-02']);
  assert.ok(m.dailyPlan['2026-10-03'].completedSubjects.includes('s1'));
  assert.ok(m.dailyPlan['2026-10-03'].completedSubjects.includes('s2'));
  assert.equal(m.dailyPlan['2026-10-03'].completedTasks.length, 2);
  assert.equal(m.updatedAt, 200);
});

// ---------- __shrinkGuard ----------
test('__shrinkGuard: blocks a >50% shrink, allows a normal update', () => {
  const data = { subjects: Array.from({ length: 10 }, (_, i) => ({ id: 's' + i, chapters: [{}, {}] })) };
  const win = { __reportError: () => {} };
  const f = mk(readFn(html, '__shrinkGuard'), { data, window: win, console });
  assert.equal(f({ subjects: [{ id: 's0', chapters: [{}] }] }), true);
  assert.equal(f({ subjects: data.subjects }), false);
});

// ---------- status constants ----------
test('server STATUS + isPostponedStatus', () => {
  const statusBlock = server.match(/const STATUS = \{[^}]*\};/)[0];
  const fnBlock = readFn(server, 'isPostponedStatus').replace(/:\s*(any|boolean|string|number|void)\b/g, '');
  const ctx = new Function(statusBlock + '\n' + fnBlock + '\nreturn { STATUS, isPostponedStatus };')();
  assert.equal(ctx.STATUS.POSTPONED, 'Postpone');
  assert.ok(ctx.isPostponedStatus('Postpone'));
  assert.ok(ctx.isPostponedStatus('Postponed'));
  assert.ok(!ctx.isPostponedStatus('Completed'));
  assert.ok(!ctx.isPostponedStatus('Pending'));
});

// ---------- countdown statuses ----------
test('COUNTDOWN_STATUSES covers only recruitment/exam forms', () => {
  const arr = html.match(/window\.COUNTDOWN_STATUSES\s*=\s*(\[[^\]]*\]);/)[1];
  const list = new Function('return ' + arr)();
  assert.ok(list.includes('Recruitment Completed'));
  assert.ok(list.includes('Exam Done'));
  assert.ok(!list.includes('Postpone'));
  assert.ok(!list.includes('Completed'));
  assert.ok(!list.includes('Pending'));
});

// ---------- sync guards presence ----------
test('sync guards are present in index.html', () => {
  for (const g of ['__pendingSave', '__isSyncBlocked', '__mergeCloudIntoLocal', '__shrinkGuard', '__fetchWithTimeout', 'registerInterval']) {
    assert.ok(html.includes(g), 'missing ' + g);
  }
});

// ---------- manage_urls_and_folders contract & logic ----------
test('manage_urls_and_folders: add_link sets both name and title, add_folder saves to folders array, folderName nests link', () => {
  assert.ok(server.includes("name: linkTitle"), 'link object must save name');
  assert.ok(server.includes("title: linkTitle"), 'link object must save title');
  assert.ok(server.includes("parentFolder: parentFolder") || server.includes("parentFolder: resolvedParentName"), 'folder object must save parentFolder');
  assert.ok(server.includes("studyData.folders.push"), 'folder must be saved into folders array');
  assert.ok(html.includes("item.name || item.title || 'Link'"), 'UI must safely fallback to title if name missing');
});

// ---------- exam sort modes & single-language options ----------
test('exam sort: online/offline present, furthest_date removed, pure single-language', () => {
  assert.ok(html.includes('value="online"'), 'exam-sort-select must have online');
  assert.ok(html.includes('value="offline"'), 'exam-sort-select must have offline');
  assert.ok(!html.includes('value="furthest_date"'), 'furthest_date must be completely removed from options');
  assert.ok(html.includes('updateExamSortDropdown'), 'updateExamSortDropdown function must exist');
  assert.ok(html.includes("isHindi ? 'सबसे नजदीकी तारीख पहले' : 'Nearest Date First'"), 'must not mix Hindi and English in same label');
  assert.ok(html.includes('data-translate="exam_mode"'), 'modal exam mode must support translation');
});

// ---------- fresh launch vs reload tab navigation ----------
test('tab navigation: fresh launch strictly home, page reload stays on active tab', () => {
  assert.ok(html.includes('study_tracker_is_reloading'), 'must track reload flag across page lifecycle');
  assert.ok(html.includes("beforeunload"), 'must register beforeunload listener');
  assert.ok(html.includes("initialPage = 'home'"), 'fresh open must default to home');
  assert.ok(html.includes("history.replaceState(null, '', '#home')") || html.includes("'', '#home')"), 'fresh open must reset hash to #home');
});

// ---------- upcoming recruitment aiModel unit test ----------
test('upcoming recruitment: aiModel mandatory in UI modal, card badge, and MCP schema/handler', () => {
  assert.ok(html.includes('id="exam-form-task-ai-model"'), 'AI model input field must exist in recruitment modal');
  assert.ok(html.includes('aiModelBadge'), 'AI model badge must be rendered in upcoming recruitment card');
  assert.ok(server.includes('"aiModel": { "type": "string"'), 'aiModel property must exist in MCP tool schemas');
  assert.ok(server.includes('KNOWN_FORM_FIELDS') && server.includes("'aiModel'"), 'aiModel must be in KNOWN_FORM_FIELDS');
  assert.ok(server.includes('emptyFields.push(\'aiModel\')'), 'aiModel must be validated as mandatory in normalizeExamFormInput');
});

// ---------- v3.0.0: 10-Issue Fixes + 12 Backend Stability Engines + UI Full-Screen & Sub-Tab Persistence ----------
test('v3.0.0: 238 Govt Job Links recovery vault, Multi-Tier Email, Auto-Flush Queue, Active User ID Alias, 6 Upgraded MCP Tools, and system_self_heal_and_repair', () => {
  assert.ok(server.includes('buildCanonical238GovtJobLinksVaultV300'), 'must include 238 Central + Bihar Govt Job Links vault');
  assert.ok(server.includes('restore238GovtJobLinksToStudyDataV300'), 'must include 238 links auto-recovery engine');
  assert.ok(server.includes('user_6IuLxsht6K1LCDla_JeGDtAl'), 'must synchronize active user alias user_6IuLxsht6K1LCDla_JeGDtAl');
  assert.ok(server.includes('syncLinkedUserAliasesV300'), 'must include multi-profile alias synchronizer');
  assert.ok(server.includes('acquireUserWriteLockV300'), 'must include per-user async write mutex lock');
  assert.ok(server.includes('system_self_heal_and_repair'), 'must expose system_self_heal_and_repair MCP tool');
  for (const t of ['add_custom_task', 'get_exam_schedules', 'get_study_routine_and_plan', 'add_upcoming_exam_form', 'get_study_reports_and_analytics', 'check_database_health']) {
    assert.ok(server.includes(`"name": "${t}"`), `tool ${t} must remain registered and never deleted`);
  }
  assert.ok(!server.includes('[DEPRECATED —'), 'no tool description should be marked [DEPRECATED —');
  assert.ok(server.includes('[ACTIVE & UPGRADED v3.0.0'), 'all 6 legacy tools must be upgraded with [ACTIVE & UPGRADED v3.0.0');
  assert.ok(html.includes('toggleExamsListFullScreen') && html.includes('exams-fullscreen-toggle-btn') && html.includes('getExamsFullScreenTopBarHTML') && html.includes('exams-fs-close-btn'), 'must include Exam Full-Screen Reader Mode and Close button across all 6 Exam tabs');
  assert.ok(html.includes('study_tracker_subject_view_mode'), 'must persist subjectPageViewMode across reload');
  assert.ok(html.includes('study_tracker_url_folder_id'), 'must persist currentUrlFolderId across reload');
  assert.ok(html.includes('mcp-copy-server-url-btn') && html.includes('mcp-copy-raw-key-btn'), 'must include 3-button AI/MCP Hub copy buttons');
});



