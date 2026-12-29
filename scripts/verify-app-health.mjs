#!/usr/bin/env node
/**
 * Study Tracker — Automated Practical E2E Health Watchdog (`npm run audit-app`)
 * Verifies version parity, JS syntax, strict per-provider Bearer Key enforcement,
 * unique Bearer Key lock, mandatory AI Instructions anti-bypass, check_job_aggregator_urls,
 * Terminate 401 shield, Firestore write budget, Android WebView passive touchscroll,
 * 4-line Special Day modal, 30-day popup pacer, and cleans 100% of synthetic test data!
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();
const BASE_URL = process.env.AUDIT_BASE_URL || 'http://127.0.0.1:3000';
const LIVE_URL = 'https://prstudytracker.ai.studio';
const TEST_UID = `audit_health_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

const results = [];
let createdKeyIds = [];
let createdClientIds = [];

function record(name, pass, detail = '') {
    results.push({ name, pass: Boolean(pass), detail: String(detail || '') });
    const icon = pass ? '✅ PASS' : '❌ FAIL';
    console.log(`${icon} | ${name}${detail ? ` — ${detail}` : ''}`);
}

function sha256Base64Url(input) {
    return crypto.createHash('sha256').update(input).digest('base64')
        .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function fetchJson(url, opts = {}) {
    const res = await fetch(url, opts);
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch (_) {}
    return { status: res.status, headers: res.headers, text, json };
}

function readText(rel) {
    return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function extractFirst(str, regex) {
    const m = str.match(regex);
    return m ? m[1] : null;
}

async function main() {
    console.log(`\n🛡️  Study Tracker Practical E2E Health Audit\n    Target: ${BASE_URL}\n    Test UID: ${TEST_UID}\n`);

    try {
        // 1. Version Parity Check across files & localhost/api/version
        const serverTs = readText('server.ts');
        const indexHtml = readText('index.html');
        const swJs = readText('public/sw.js');
        const app1Js = readText('public/app-1.js');
        const app2Js = readText('public/app-2.js');
        const app4Js = readText('public/app-4.js');

        const vServer = extractFirst(serverTs, /const APP_VERSION\s*=\s*['"]([0-9]+\.[0-9]+\.[0-9]+)['"]/);
        const vIndex = extractFirst(indexHtml, /window\.ST_APP_VERSION\s*=\s*['"]([0-9]+\.[0-9]+\.[0-9]+)['"]/);
        const vSw = extractFirst(swJs, /study-tracker-shell-v([0-9]+\.[0-9]+\.[0-9]+)/);
        const vApp1 = extractFirst(app1Js, /study-tracker-shell-v([0-9]+\.[0-9]+\.[0-9]+)/);
        const vApp2 = extractFirst(app2Js, /study-tracker-shell-v([0-9]+\.[0-9]+\.[0-9]+)/);

        const localVerRes = await fetchJson(`${BASE_URL}/api/version`);
        const vRunning = localVerRes.json?.version || localVerRes.json?.appVersion || null;

        const allMatch = Boolean(vServer && vServer === vIndex && vServer === vSw && vServer === vApp1 && vServer === vApp2 && vServer === vRunning);
        record(
            '1. Version Parity (files + running server)',
            allMatch,
            `server.ts=${vServer}, index=${vIndex}, sw=${vSw}, app1=${vApp1}, app2=${vApp2}, /api/version=${vRunning}`
        );

        // Live published version comparison (informational, does not fail local audit)
        try {
            const liveVerRes = await fetchJson(`${LIVE_URL}/api/version`, { signal: AbortSignal.timeout(4500) });
            const vLive = liveVerRes.json?.version || liveVerRes.json?.appVersion || 'unknown';
            console.log(`ℹ️  INFO | Published Live Version (${LIVE_URL}/api/version): ${vLive}${vLive !== vServer ? ' (Needs Publish/Deploy to sync!)' : ' (In Sync)'}`);
        } catch (_) {
            console.log(`ℹ️  INFO | Published Live Version check skipped (offline/timeout).`);
        }

        // 2. Frontend JS Syntax Check (`node --check`)
        let syntaxOk = true;
        let syntaxErr = '';
        for (const f of ['public/app-1.js', 'public/app-2.js', 'public/app-3.js', 'public/app-4.js', 'public/sw.js']) {
            try {
                execSync(`node --check ${f}`, { cwd: ROOT, stdio: 'pipe' });
            } catch (e) {
                syntaxOk = false;
                syntaxErr = `${f}: ${e.stderr?.toString() || e.message}`;
                break;
            }
        }
        record('2. Frontend JS Syntax (`node --check`)', syntaxOk, syntaxOk ? 'app-1, app-2, app-3, app-4, sw clean' : syntaxErr);

        // 3. Frontend Performance, Name Guard, 4-Line Modal & 30-Day Popup Pacer Static Checks
        const hasPermNonPassiveTouchEnd = /document\.addEventListener\(\s*['"]touchend['"]\s*,\s*\([^)]*\)\s*=>[\s\S]{0,900}passive:\s*false/.test(app4Js);
        const hasBrandNameGuard = app1Js.includes('window.isInvalidOrBrandStudentNameV241') && app2Js.includes('isInvalidOrBrandStudentNameV241');
        const hasPopupPacer = app1Js.includes('window.stStartupPopupPacerV241') && app4Js.includes('stStartupPopupPacerV241');
        const hasNo45sYenchatSpam = !app2Js.includes("registerInterval('yenchatBanner'");
        const has4LineSpecialDayModal = app4Js.includes('window.openSpecialDayDetailsModalV241') && app4Js.includes('"12-06"') && app2Js.includes('openSpecialDayDetailsModalV241');

        const swNavTimeoutMatch = swJs.match(/setTimeout\(\s*\(\)\s*=>\s*\{\s*if\s*\(!settled\)\s*\{\s*settled\s*=\s*true;\s*resolve\(cached\);\s*\}\s*\},\s*(\d+)\s*\)/);
        const swNavTimeoutMs = swNavTimeoutMatch ? parseInt(swNavTimeoutMatch[1], 10) : 0;
        record('3a. Android WebView Zero-Buffering Touch Scroll & Fresh SW HTML', !hasPermNonPassiveTouchEnd && indexHtml.includes('contain: layout style paint') && swNavTimeoutMs >= 1500, `No permanent non-passive touchend + GPU containment + swTimeout=${swNavTimeoutMs}ms`);
        record('3b. Student Name Brand-Guard (No "AI Study Tracker")', hasBrandNameGuard, 'isInvalidOrBrandStudentNameV241 active in app-1/app-2/app-4');
        record('3c. 30-Day Startup Banner/Popup Pacer & No 45s Spam', hasPopupPacer && hasNo45sYenchatSpam, 'stStartupPopupPacerV241 active; 45s yenchat interval removed');
        record('3d. Clickable 4-Line Special Day Details Modal', has4LineSpecialDayModal, 'Dec 6 + all special days wired on Dashboard, Calendar & Startup banner');

        // 4. OAuth Discovery + Consent HTML Check
        const prmRes = await fetchJson(`${BASE_URL}/.well-known/oauth-protected-resource`);
        const asRes = await fetchJson(`${BASE_URL}/.well-known/oauth-authorization-server`);
        const discoveryOk = prmRes.status === 200 && asRes.status === 200 && Array.isArray(asRes.json?.code_challenge_methods_supported) && asRes.json.code_challenge_methods_supported.includes('S256');
        record('4. OAuth Discovery (PRM + AS PKCE S256)', discoveryOk, `PRM=${prmRes.status}, AS=${asRes.status}`);

        // Snapshot REAL Firestore quota telemetry from .data/v274_quota_telemetry.json before OAuth flow
        const readQuotaWrites = () => {
            try {
                const qPath = path.join(ROOT, '.data', 'v274_quota_telemetry.json');
                if (!fs.existsSync(qPath)) return { writes: 0, writeUnits: 0 };
                const q = JSON.parse(fs.readFileSync(qPath, 'utf8'));
                return { writes: Number(q?.writes || q?.today?.writes || 0), writeUnits: Number(q?.writeUnits || q?.today?.writeUnits || 0) };
            } catch (_) { return { writes: 0, writeUnits: 0 }; }
        };
        const quotaBefore = readQuotaWrites();
        const writesBefore = quotaBefore.writes;

        // 5. Create Grok preset pending key + Claude preset pending key
        const grokKeyRes = await fetchJson(`${BASE_URL}/api/keys/provider-key`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: TEST_UID, provider: 'grok', label: 'Grok AI (xAI)' })
        });
        const claudeKeyRes = await fetchJson(`${BASE_URL}/api/keys/provider-key`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: TEST_UID, provider: 'claude', label: 'Claude AI (Anthropic)' })
        });
        const grokBearer = grokKeyRes.json?.key || grokKeyRes.json?.bearerKey || '';
        const claudeBearer = claudeKeyRes.json?.key || claudeKeyRes.json?.bearerKey || '';
        if (grokKeyRes.json?.id) createdKeyIds.push(grokKeyRes.json.id);
        if (claudeKeyRes.json?.id) createdKeyIds.push(claudeKeyRes.json.id);

        // Verify preset clicks do NOT pollute Connected List prematurely
        const listBeforeAuth = await fetchJson(`${BASE_URL}/api/keys/list?userId=${encodeURIComponent(TEST_UID)}`);
        const activeBeforeAuth = (listBeforeAuth.json?.keys || []).filter(k => String(k.status || '').toLowerCase() === 'active' && !k.awaitingFirstAuth);
        record(
            '5. Preset Keys Generated & Deferred From Connected List',
            Boolean(grokBearer && claudeBearer && activeBeforeAuth.length === 0),
            `grokKey=${grokBearer ? 'OK' : 'MISSING'}, claudeKey=${claudeBearer ? 'OK' : 'MISSING'}, activeBeforeAuth=${activeBeforeAuth.length}`
        );

        // 6. Register Claude AI DCR client + check Consent HTML
        const dcrClaude = await fetchJson(`${BASE_URL}/oauth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                client_name: 'Claude',
                redirect_uris: ['https://claude.ai/api/mcp/auth_callback'],
                grant_types: ['authorization_code', 'refresh_token'],
                response_types: ['code'],
                token_endpoint_auth_method: 'none'
            })
        });
        const claudeClientId = dcrClaude.json?.client_id || '';
        if (claudeClientId) createdClientIds.push(claudeClientId);

        const codeVerifier = crypto.randomBytes(32).toString('hex');
        const codeChallenge = sha256Base64Url(codeVerifier);
        const authGetUrl = `${BASE_URL}/oauth/authorize?response_type=code&client_id=${encodeURIComponent(claudeClientId)}&redirect_uri=${encodeURIComponent('https://claude.ai/api/mcp/auth_callback')}&state=st_audit_1&code_challenge=${encodeURIComponent(codeChallenge)}&code_challenge_method=S256&scope=mcp:tools`;
        const consentPage = await fetchJson(authGetUrl);
        const consentHasRelAction = consentPage.text.includes('action="/oauth/authorize/approve"');
        const consentHasBearerInput = consentPage.text.includes('name="bearerApiKey"');
        record('6. OAuth Consent Page (Relative Action + Bearer Key Input)', consentPage.status === 200 && consentHasRelAction && consentHasBearerInput, `status=${consentPage.status}`);

        // 7. CRITICAL CROSS-PROVIDER TEST: Paste Grok's Bearer Key while authorizing Claude AI -> MUST REJECT 401!
        const crossForm = new URLSearchParams({
            client_id: claudeClientId,
            redirect_uri: 'https://claude.ai/api/mcp/auth_callback',
            state: 'st_audit_cross',
            code_challenge: codeChallenge,
            code_challenge_method: 'S256',
            scope: 'mcp:tools',
            authMethod: 'bearer',
            bearerApiKey: grokBearer
        });
        const crossApprove = await fetch(`${BASE_URL}/oauth/authorize/approve`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: crossForm.toString(),
            redirect: 'manual'
        });
        const crossBody = await crossApprove.text();
        record(
            '7. Cross-Provider Bearer Key Lock (Grok key in Claude -> 401)',
            crossApprove.status === 401 && /Grok|Claude|गलत|PROVIDER/i.test(crossBody),
            `HTTP ${crossApprove.status}`
        );

        // 8. VALID PROVIDER TEST: Authorize Claude AI with Claude's OWN Bearer Key -> 302 ?code= -> PKCE Token -> MCP
        const validForm = new URLSearchParams({
            client_id: claudeClientId,
            redirect_uri: 'https://claude.ai/api/mcp/auth_callback',
            state: 'st_audit_valid',
            code_challenge: codeChallenge,
            code_challenge_method: 'S256',
            scope: 'mcp:tools',
            authMethod: 'bearer',
            bearerApiKey: claudeBearer
        });
        const validApprove = await fetch(`${BASE_URL}/oauth/authorize/approve`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: validForm.toString(),
            redirect: 'manual'
        });
        const loc = validApprove.headers.get('location') || '';
        let authCode = '';
        try { authCode = new URL(loc).searchParams.get('code') || ''; } catch (_) {}

        const tokenForm = new URLSearchParams({
            grant_type: 'authorization_code',
            code: authCode,
            client_id: claudeClientId,
            redirect_uri: 'https://claude.ai/api/mcp/auth_callback',
            code_verifier: codeVerifier
        });
        const tokenRes = await fetchJson(`${BASE_URL}/oauth/token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: tokenForm.toString()
        });
        const accessToken = tokenRes.json?.access_token || '';
        record(
            '8. Valid Provider OAuth PKCE S256 Exchange (Claude Key -> Claude)',
            validApprove.status === 302 && Boolean(authCode) && tokenRes.status === 200 && Boolean(accessToken),
            `approve=${validApprove.status}, token=${tokenRes.status}`
        );

        // 9. UNIQUE KEY LOCK: Attempt to reuse the already-connected Claude Bearer Key in a 2nd OAuth client -> MUST REJECT 401!
        const dcrClaude2 = await fetchJson(`${BASE_URL}/oauth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                client_name: 'Claude Desktop 2',
                redirect_uris: ['https://claude.ai/api/mcp/auth_callback'],
                grant_types: ['authorization_code'],
                response_types: ['code'],
                token_endpoint_auth_method: 'none'
            })
        });
        const claudeClientId2 = dcrClaude2.json?.client_id || '';
        if (claudeClientId2) createdClientIds.push(claudeClientId2);

        const reuseForm = new URLSearchParams({
            client_id: claudeClientId2,
            redirect_uri: 'https://claude.ai/api/mcp/auth_callback',
            state: 'st_audit_reuse',
            code_challenge: codeChallenge,
            code_challenge_method: 'S256',
            scope: 'mcp:tools',
            authMethod: 'bearer',
            bearerApiKey: claudeBearer
        });
        const reuseApprove = await fetch(`${BASE_URL}/oauth/authorize/approve`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: reuseForm.toString(),
            redirect: 'manual'
        });
        record(
            '9. Unique Bearer Key Lock (Already-Connected Key Reuse -> 401)',
            reuseApprove.status === 401,
            `HTTP ${reuseApprove.status}`
        );

        // 10. MCP Session + Mandatory AI Instructions Anti-Bypass + `check_job_aggregator_urls`
        const mcpHeaders = {
            'Content-Type': 'application/json',
            'Accept': 'application/json, text/event-stream',
            'Authorization': `Bearer ${accessToken}`
        };
        const initRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26', clientInfo: { name: 'Claude', version: '1.0' } } })
        });
        const mcpSessionId = initRes.headers.get('mcp-session-id') || '';
        if (mcpSessionId) mcpHeaders['mcp-session-id'] = mcpSessionId;

        const toolsRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} })
        });
        const toolNames = (toolsRes.json?.result?.tools || []).map(t => t.name);
        const hasJobUrlsTool = toolNames.includes('check_job_aggregator_urls') && toolNames.includes('get_ai_instructions');

        // Anti-bypass check: try calling add_upcoming_exam_form BEFORE get_ai_instructions!
        const bypassRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 3,
                method: 'tools/call',
                params: { name: 'add_upcoming_exam_form', arguments: { title: 'Audit Bypass Test Exam', formEndDate: '2026-12-31' } }
            })
        });
        const bypassBlocked = Boolean(bypassRes.json?.result?.isError) && /PREREQUISITE_REQUIRED|MUST_READ_AI_INSTRUCTIONS/i.test(bypassRes.text);

        // Now call get_ai_instructions & check_job_aggregator_urls cleanly
        const instrRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'get_ai_instructions', arguments: {} } })
        });
        const jobUrlsRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'check_job_aggregator_urls', arguments: {} } })
        });
        const instrOk = instrRes.status === 200 && /mandatoryJobSearchWorkflow|check_job_aggregator_urls/i.test(instrRes.text);
        const jobUrlsOk = jobUrlsRes.status === 200 && !jobUrlsRes.json?.result?.isError;

        record('10a. MCP Tools include `check_job_aggregator_urls` & `get_ai_instructions`', hasJobUrlsTool, `totalTools=${toolNames.length}`);
        record('10b. Mandatory AI Instructions Anti-Bypass Guard', bypassBlocked && instrOk && jobUrlsOk, `bypassBlocked=${bypassBlocked}, instrOk=${instrOk}, jobUrlsOk=${jobUrlsOk}`);

        // 10c. Selected & Rejected Recruitment Triage + Auto-Expiry Permanent Delete + AI Block
        const futureEnd = '2029-12-31';
        const pastEnd = '2020-01-15';
        const saveTriageRes = await fetchJson(`${BASE_URL}/api/user-data/${encodeURIComponent(TEST_UID)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                userId: TEST_UID,
                updatedAt: Date.now(),
                selectedRecruitments: [
                    { id: 'sel-active-1', sourceTaskId: 'sel-active-1', name: 'SSC CGL Audit Selected 2029', advtNo: 'ADVT/SEL/01', startDate: '2029-01-01', lastDate: futureEnd, updatedAt: Date.now(), triageStatus: 'selected' },
                    { id: 'sel-expired-1', sourceTaskId: 'sel-expired-1', name: 'Expired Selected Form 2020', advtNo: 'ADVT/EXP/99', startDate: '2020-01-01', lastDate: pastEnd, updatedAt: Date.now(), triageStatus: 'selected' }
                ],
                rejectedRecruitments: [
                    { id: 'rej-active-1', sourceTaskId: 'rej-active-1', name: 'RRB Group Z Audit Rejected 2029', advtNo: 'CEN/REJ/09', startDate: '2029-02-01', lastDate: futureEnd, updatedAt: Date.now(), triageStatus: 'rejected' },
                    { id: 'rej-expired-1', sourceTaskId: 'rej-expired-1', name: 'Expired Rejected Form 2020', advtNo: 'CEN/EXP/88', startDate: '2020-01-01', lastDate: pastEnd, updatedAt: Date.now(), triageStatus: 'rejected' }
                ]
            })
        });
        const examListAfterTriage = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({ jsonrpc: '2.0', id: 51, method: 'tools/call', params: { name: 'get_exams_and_history', arguments: { filter: 'all' } } })
        });
        const examPayloadText = examListAfterTriage.json?.result?.content?.[0]?.text || '{}';
        let examPayload = {};
        try { examPayload = JSON.parse(examPayloadText); } catch (_) {}
        const dExams = examPayload?.data || {};
        const autoPurgedOk = Number(dExams.selectedRecruitmentsCount) === 1 && Number(dExams.rejectedRecruitmentsCount) === 1 &&
            Array.isArray(dExams.existingEntriesIndex) &&
            dExams.existingEntriesIndex.some(x => x.list === 'rejected_recruitment' && /Audit Rejected/i.test(x.name)) &&
            dExams.existingEntriesIndex.some(x => x.list === 'selected_recruitment' && /Audit Selected/i.test(x.name));

        const reAddRejectedRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 52,
                method: 'tools/call',
                params: {
                    name: 'add_upcoming_recruitment',
                    arguments: {
                        recruitmentName: 'RRB Group Z Audit Rejected 2029',
                        advtNo: 'CEN/REJ/09',
                        endDate: futureEnd,
                        fee: '₹500',
                        officialUrl: 'https://rrb.gov.in',
                        notes: 'Test note'
                    }
                }
            })
        });
        const rejAddText = reAddRejectedRes.json?.result?.content?.[0]?.text || '';
        const rejectedBlockedOk = /RejectedByUser/i.test(rejAddText) && /"rejected"\s*:\s*true/i.test(rejAddText);

        const reAddSelectedRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 53,
                method: 'tools/call',
                params: {
                    name: 'add_upcoming_recruitment',
                    arguments: {
                        recruitmentName: 'SSC CGL Audit Selected 2029',
                        advtNo: 'ADVT/SEL/01',
                        endDate: futureEnd,
                        fee: '₹100',
                        officialUrl: 'https://ssc.gov.in',
                        notes: 'Test note'
                    }
                }
            })
        });
        const selAddText = reAddSelectedRes.json?.result?.content?.[0]?.text || '';
        const selectedBlockedOk = /"status"\s*:\s*"Duplicate"/i.test(selAddText) && /selected_recruitments/i.test(selAddText);

        const hasTriageMcpTools = toolNames.includes('get_selected_rejected_recruitments') && toolNames.includes('manage_selected_rejected_recruitments');

        // Test dedicated Selected & Rejected MCP tools (full Selected fields + compact Rejected + update_selected)
        const addSelMcpRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 54,
                method: 'tools/call',
                params: {
                    name: 'manage_selected_rejected_recruitments',
                    arguments: {
                        action: 'add_selected',
                        recruitmentName: 'RRB Technician Audit Selected 2029',
                        advtNo: 'CEN/TECH/29',
                        startDate: '2029-03-01',
                        lastDate: futureEnd,
                        expectedExamDate: '2029-09-15',
                        isExpectedDateEstimated: true,
                        fee: '₹500 (Gen/OBC)',
                        totalPosts: 9144,
                        eligibilityPercent: 50,
                        qualification: '10th + ITI (Fitter/Electrician)',
                        selectionProcess: 'CBT -> DV -> Medical',
                        syllabus: 'Maths, Reasoning, Science, Trade',
                        ageLimit: '18-33 years',
                        department: 'Ministry of Railways (RRB)',
                        salary: 'Level-2 (₹19,900)',
                        priority: 'High',
                        mode: 'Online',
                        officialUrl: 'https://indianrailways.gov.in',
                        notes: 'Apply before closing week'
                    }
                }
            })
        });
        const addSelText = addSelMcpRes.json?.result?.content?.[0]?.text || '{}';
        let addSelJson = {};
        try { addSelJson = JSON.parse(addSelText); } catch (_) {}
        const addedSelId = String(addSelJson?.selectedItem?.id || addSelJson?.entry?.id || addSelJson?.savedId || '');

        const updSelMcpRes = addedSelId ? await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 55,
                method: 'tools/call',
                params: {
                    name: 'manage_selected_rejected_recruitments',
                    arguments: {
                        action: 'update_selected',
                        triageId: addedSelId,
                        syllabus: 'CBT-1 + Trade Syllabus Updated 2029',
                        fee: '₹500 (₹400 Refundable after CBT)'
                    }
                }
            })
        }) : { json: {} };

        const getTriageMcpRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 56,
                method: 'tools/call',
                params: {
                    name: 'get_selected_rejected_recruitments',
                    arguments: { listType: 'all' }
                }
            })
        });
        const getTriageText = getTriageMcpRes.json?.result?.content?.[0]?.text || '{}';
        let getTriageJson = {};
        try { getTriageJson = JSON.parse(getTriageText); } catch (_) {}
        const mcpSelectedArr = Array.isArray(getTriageJson?.selectedRecruitments) ? getTriageJson.selectedRecruitments : [];
        const mcpRejectedArr = Array.isArray(getTriageJson?.rejectedRecruitments) ? getTriageJson.rejectedRecruitments : [];
        const matchedRichSel = mcpSelectedArr.find(x => x && x.id === addedSelId);
        const selectedFullParityOk = Boolean(
            matchedRichSel &&
            /10th \+ ITI/i.test(String(matchedRichSel.qualification || '')) &&
            /CBT -> DV/i.test(String(matchedRichSel.selectionProcess || '')) &&
            /Trade Syllabus Updated 2029/i.test(String(matchedRichSel.syllabus || '')) &&
            /Refundable/i.test(String(matchedRichSel.fee || '')) &&
            Number(matchedRichSel.totalPosts) === 9144 &&
            /Ministry of Railways/i.test(String(matchedRichSel.department || '')) &&
            /Level-2/i.test(String(matchedRichSel.salary || '')) &&
            /18-33/i.test(String(matchedRichSel.ageLimit || ''))
        );
        const rejectedAllowedKeys = new Set(['id', 'sourceTaskId', 'name', 'advtNo', 'startDate', 'lastDate', 'triageStatus', 'triagedAt', 'updatedAt', 'aiModel', 'jobSector', 'companyName']);
        const rejectedCompactOk = mcpRejectedArr.length === 1 &&
            Object.keys(mcpRejectedArr[0] || {}).every(k => rejectedAllowedKeys.has(k) || mcpRejectedArr[0][k] === undefined);

        // Verify explicitUserRequest safety guard blocks delete without confirmation, and succeeds WITH explicitUserRequest: true
        let guardBlockedOk = false;
        let guardAllowedOk = false;
        if (addedSelId) {
            const blockedDelRes = await fetchJson(`${BASE_URL}/api/mcp`, {
                method: 'POST',
                headers: mcpHeaders,
                body: JSON.stringify({
                    jsonrpc: '2.0',
                    id: 561,
                    method: 'tools/call',
                    params: {
                        name: 'manage_selected_rejected_recruitments',
                        arguments: { action: 'delete', listType: 'selected', triageId: addedSelId }
                    }
                })
            });
            guardBlockedOk = /USER_CONFIRMATION_REQUIRED|explicitUserRequest/i.test(blockedDelRes.text);

            const allowedDelRes = await fetchJson(`${BASE_URL}/api/mcp`, {
                method: 'POST',
                headers: mcpHeaders,
                body: JSON.stringify({
                    jsonrpc: '2.0',
                    id: 57,
                    method: 'tools/call',
                    params: {
                        name: 'manage_selected_rejected_recruitments',
                        arguments: { action: 'delete', listType: 'selected', triageId: addedSelId, explicitUserRequest: true }
                    }
                })
            });
            guardAllowedOk = !allowedDelRes.json?.result?.isError;
        }

        const uiTriageOk = indexHtml.includes('data-filter="selected_recruitments"') &&
            indexHtml.includes('data-filter="rejected_recruitments"') &&
            app1Js.includes('pruneAndNormalizeTriageListsClientV242') &&
            app2Js.includes('triage-select-recruitment-btn') &&
            app2Js.includes('triage-reject-recruitment-btn') &&
            app2Js.includes('openRecruitmentTriageConfirmModalV242') &&
            app2Js.includes('openTriageListActionConfirmModalV244') &&
            app2Js.includes('generateExamFormCardHTML(taskItem, { isSelected: true })') &&
            app2Js.includes('share-selected-recruitment-btn') &&
            app2Js.includes('edit-selected-recruitment-btn') &&
            app2Js.includes('resolveAiUpdateEntry');

        record(
            '10c. Selected & Rejected Triage (Auto-Expiry, AI Block, Full Selected Parity, explicitUserRequest Guard, UI)',
            Boolean(saveTriageRes.json?.success) && autoPurgedOk && rejectedBlockedOk && selectedBlockedOk && hasTriageMcpTools && Boolean(updSelMcpRes.json?.result && !updSelMcpRes.json?.result?.isError) && selectedFullParityOk && rejectedCompactOk && guardBlockedOk && guardAllowedOk && uiTriageOk,
            `saved=${Boolean(saveTriageRes.json?.success)}, autoPurged=${autoPurgedOk}, rejBlocked=${rejectedBlockedOk}, selBlocked=${selectedBlockedOk}, selFull=${selectedFullParityOk}, rejCompact=${rejectedCompactOk}, guard=${guardBlockedOk}/${guardAllowedOk}, ui=${uiTriageOk}`
        );

        // 10d. Private Jobs Dedicated MCP Tools + Scam Filter + Sector Isolation + Delta Sync Triage Payload
        const hasPrivateTools = toolNames.includes('get_private_jobs') && toolNames.includes('add_private_job') && toolNames.includes('manage_private_jobs');
        const addPrivRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 58,
                method: 'tools/call',
                params: {
                    name: 'add_private_job',
                    arguments: {
                        jobTitle: 'Tata Power Junior Electrical Engineer Trainee 2029',
                        companyName: 'Tata Power',
                        salary: '₹4.2 LPA',
                        jobLocation: 'Patna / Jamshedpur',
                        workMode: 'On-site',
                        experienceRequired: 'Fresher',
                        qualification: 'ITI Electrician / Diploma / B.Sc',
                        selectionProcess: 'Online Test -> Technical Interview -> HR',
                        lastDate: futureEnd,
                        officialUrl: 'https://www.tatapower.com/careers'
                    }
                }
            })
        });
        const addPrivOk = !addPrivRes.json?.result?.isError && /Tata Power|private/i.test(addPrivRes.text);

        const scamPrivRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 59,
                method: 'tools/call',
                params: {
                    name: 'add_private_job',
                    arguments: {
                        jobTitle: 'Back Office Urgent Hiring',
                        companyName: 'Quick Placement Consultancy',
                        salary: '₹25,000/month',
                        jobLocation: 'Delhi',
                        lastDate: futureEnd,
                        officialUrl: 'https://fake-job.example',
                        notes: 'Registration fee ₹500 refundable deposit required before interview'
                    }
                }
            })
        });
        const scamBlockedOk = /SCAM|UNSAFE|FEE|rejected|blocked/i.test(scamPrivRes.text);

        const getPrivRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 60,
                method: 'tools/call',
                params: { name: 'get_private_jobs', arguments: { section: 'all' } }
            })
        });
        const getPrivOk = !getPrivRes.json?.result?.isError && /Tata Power/i.test(getPrivRes.text) && !/SSC CGL Audit Selected/i.test(getPrivRes.text);

        // Verify manage_private_jobs full lifecycle: get -> update_opening -> move_to_selected -> duplicate block -> mark_applied from Selected -> update_applied
        const mgGetRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 601,
                method: 'tools/call',
                params: { name: 'manage_private_jobs', arguments: { action: 'get', section: 'upcoming' } }
            })
        });
        const mgGetOk = !mgGetRes.json?.result?.isError && /Tata Power/i.test(mgGetRes.text);

        const mgUpdRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 602,
                method: 'tools/call',
                params: { name: 'manage_private_jobs', arguments: { action: 'update_opening', jobTitle: 'Tata Power Junior Electrical Engineer Trainee 2029', salary: '₹4.8 LPA' } }
            })
        });
        const mgUpdOk = !mgUpdRes.json?.result?.isError && /4\.8 LPA/i.test(mgUpdRes.text);

        const mgMoveSelRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 603,
                method: 'tools/call',
                params: { name: 'manage_private_jobs', arguments: { action: 'move_to_selected', jobTitle: 'Tata Power Junior Electrical Engineer Trainee 2029', explicitUserRequest: true } }
            })
        });
        const mgMoveSelOk = !mgMoveSelRes.json?.result?.isError;

        const dupInSelRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 604,
                method: 'tools/call',
                params: {
                    name: 'add_private_job',
                    arguments: {
                        jobTitle: 'Tata Power Junior Electrical Engineer Trainee 2029',
                        companyName: 'Tata Power',
                        salary: '₹4.2 LPA',
                        lastDate: futureEnd,
                        officialUrl: 'https://www.tatapower.com/careers'
                    }
                }
            })
        });
        const dupInSelBlockedOk = /DuplicateSkipped|selected_private/i.test(dupInSelRes.text);

        const mgMarkAppliedRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 605,
                method: 'tools/call',
                params: { name: 'manage_private_jobs', arguments: { action: 'mark_applied', jobTitle: 'Tata Power Junior Electrical Engineer Trainee 2029' } }
            })
        });
        let mgMarkAppliedJson = {};
        try { mgMarkAppliedJson = JSON.parse(mgMarkAppliedRes.json?.result?.content?.[0]?.text || '{}'); } catch (_) {}
        const mgMarkAppliedOk = !mgMarkAppliedRes.json?.result?.isError && mgMarkAppliedJson?.exam?.jobSector === 'private' && /Tata Power/i.test(String(mgMarkAppliedJson?.exam?.companyName || ''));

        const mgUpdAppliedRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 606,
                method: 'tools/call',
                params: { name: 'manage_private_jobs', arguments: { action: 'update_applied', jobTitle: 'Tata Power Junior Electrical Engineer Trainee 2029', status: 'Next Stage', nextStageName: 'Technical Interview' } }
            })
        });
        const mgUpdAppliedOk = !mgUpdAppliedRes.json?.result?.isError && /Technical Interview/i.test(mgUpdAppliedRes.text);

        // Verify get_exams_and_history jobSector isolation
        const govtOnlyRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 607,
                method: 'tools/call',
                params: { name: 'get_exams_and_history', arguments: { filter: 'all', jobSector: 'govt' } }
            })
        });
        const privOnlyRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 608,
                method: 'tools/call',
                params: { name: 'get_exams_and_history', arguments: { filter: 'all', jobSector: 'private' } }
            })
        });
        const sectorFilterIsoOk = !/Tata Power/i.test(govtOnlyRes.text) && /Tata Power/i.test(privOnlyRes.text) && !/SSC CGL Audit/i.test(privOnlyRes.text);

        const deltaRes = await fetchJson(`${BASE_URL}/api/sync-delta/${encodeURIComponent(TEST_UID)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ clientHashes: {} })
        });
        const deltaHasTriage = Boolean(deltaRes.json?.success) && Array.isArray(deltaRes.json?.deltaPayload?.selectedRecruitments) && Array.isArray(deltaRes.json?.deltaPayload?.rejectedRecruitments) && Boolean(deltaRes.json?.serverHashes?.triageRecruitments);

        record(
            '10d. Private Jobs MCP (Dedicated Tools, Full Lifecycle, Fee-Scam Shield, Govt/Private Isolation, Delta Sync)',
            hasPrivateTools && addPrivOk && scamBlockedOk && getPrivOk && mgGetOk && mgUpdOk && mgMoveSelOk && dupInSelBlockedOk && mgMarkAppliedOk && mgUpdAppliedOk && sectorFilterIsoOk && deltaHasTriage,
            `tools=${hasPrivateTools}, add=${addPrivOk}, scam=${scamBlockedOk}, get=${mgGetOk}, upd=${mgUpdOk}, sel=${mgMoveSelOk}, selDup=${dupInSelBlockedOk}, applied=${mgMarkAppliedOk}, updApp=${mgUpdAppliedOk}, iso=${sectorFilterIsoOk}, delta=${deltaHasTriage}`
        );

        // 10e. Career Dual-Sector, Settings Hub Consolidation, Home AI CTA, Yenchat v2 & 12:00 AM Rollover Checks
        const chatHealthRes = await fetchJson(`${BASE_URL}/api/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ healthCheck: true })
        });
        const chatV2Ok = chatHealthRes.status === 200 && /gemini-4-hydrogen/i.test(chatHealthRes.text) && serverTs.includes("app.post('/api/chat/stream'");
        const app3Js = readText('public/app-3.js');
        const v244UiOk = indexHtml.includes('id="career-sector-switcher-bar"') &&
            indexHtml.includes('id="home-ai-automation-cta-card"') &&
            indexHtml.includes('id="settings-panel-analytics"') &&
            indexHtml.includes('id="settings-panel-report"') &&
            indexHtml.includes('id="settings-panel-import-export"') &&
            indexHtml.includes('id="settings-panel-install"') &&
            !indexHtml.includes('id="page-analytics"') &&
            !indexHtml.includes('id="page-install"') &&
            indexHtml.includes('id="askai-history-sidebar"') &&
            indexHtml.includes('id="askai-new-chat-btn"') &&
            indexHtml.includes('id="askai-history-search"') &&
            indexHtml.includes('id="sidebar-ask-ai-btn"') &&
            !indexHtml.includes('id="chatbot-mode-bar"') &&
            indexHtml.includes('data-translate="automation_nav"') &&
            app3Js.includes('/api/chat/stream') &&
            app3Js.includes('ask-ai-copy-reply-btn') &&
            app2Js.includes('scheduleExactMidnightCheckV244') &&
            app2Js.includes('mcp-career-automation-prompts');
        record(
            '10e. Career Hub + Settings Consolidation + Home AI Card + Minimal Ask AI + Automation + Midnight Rollover',
            chatV2Ok && v244UiOk,
            `chatV2=${chatV2Ok}, uiHooks=${v244UiOk}`
        );

        // 10f. Unlimited Subfolders + Nested Subfolders + Recursive Link Discovery inside Default "🤖 AI Instructions" URL Folder
        const sub1Res = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({ jsonrpc: '2.0', id: 701, method: 'tools/call', params: { name: 'manage_urls_and_folders', arguments: { action: 'add_folder', folderName: 'Govt Job Portals Audit', parentFolder: '🤖 AI Instructions' } } })
        });
        const sub2Res = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({ jsonrpc: '2.0', id: 702, method: 'tools/call', params: { name: 'manage_urls_and_folders', arguments: { action: 'add_folder', folderName: 'Private Job Portals Audit', parentFolder: '🤖 AI Instructions' } } })
        });
        const sub3NestedRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({ jsonrpc: '2.0', id: 703, method: 'tools/call', params: { name: 'manage_urls_and_folders', arguments: { action: 'add_folder', folderName: 'Entrance Degree Portals Audit', parentFolder: 'Govt Job Portals Audit' } } })
        });
        const lnk1Res = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({ jsonrpc: '2.0', id: 704, method: 'tools/call', params: { name: 'manage_urls_and_folders', arguments: { action: 'add_link', title: 'Sarkari Govt Portal Audit', url: 'https://ssc.gov.in', folderName: 'Govt Job Portals Audit' } } })
        });
        const lnk2Res = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({ jsonrpc: '2.0', id: 705, method: 'tools/call', params: { name: 'manage_urls_and_folders', arguments: { action: 'add_link', title: 'Tata Careers Portal Audit', url: 'https://www.tcs.com/careers', folderName: 'Private Job Portals Audit' } } })
        });
        const lnk3NestedRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({ jsonrpc: '2.0', id: 706, method: 'tools/call', params: { name: 'manage_urls_and_folders', arguments: { action: 'add_link', title: 'BSEB D.El.Ed Portal Audit', url: 'https://secondary.biharboardonline.com', folderName: 'Entrance Degree Portals Audit' } } })
        });
        const instRecRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({ jsonrpc: '2.0', id: 707, method: 'tools/call', params: { name: 'get_ai_instructions', arguments: {} } })
        });
        let instRecJson = {};
        try { instRecJson = JSON.parse(instRecRes.json?.result?.content?.[0]?.text || '{}'); } catch (_) {}
        const pFolder = instRecJson?.mandatoryAiInstructions?.protectedUrlFolder || {};
        const subsCreatedOk = !sub1Res.json?.result?.isError && !sub2Res.json?.result?.isError && !sub3NestedRes.json?.result?.isError;
        const linksCreatedOk = !lnk1Res.json?.result?.isError && !lnk2Res.json?.result?.isError && !lnk3NestedRes.json?.result?.isError;
        const recursiveSubfoldersOk = pFolder.maxSubfolders === null && pFolder.unlimitedSubfolders === true && Number(pFolder.subfoldersCount || 0) >= 3 && Number(pFolder.linksCount || 0) >= 3 &&
            Array.isArray(pFolder.links) && pFolder.links.some(l => /secondary\.biharboardonline\.com/i.test(String(l.url || '')) && /Entrance Degree Portals Audit/i.test(String(l.folderPath || '')));
        const aggRecRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({ jsonrpc: '2.0', id: 708, method: 'tools/call', params: { name: 'check_job_aggregator_urls', arguments: {} } })
        });
        let aggRecJson = {};
        try { aggRecJson = JSON.parse(aggRecRes.json?.result?.content?.[0]?.text || '{}'); } catch (_) {}
        const aggRecursiveOk = !aggRecRes.json?.result?.isError && Number(aggRecJson.subfoldersCheckedCount || 0) >= 3 && Number(aggRecJson.totalSavedJobUrls || 0) >= 3 && /D\.El\.Ed|Entrance/i.test(String(aggRecJson.instructionAfterCheck || ''));
        record(
            '10f. Unlimited Subfolders + Nested Recursive Links in Default 🤖 AI Instructions Folder',
            subsCreatedOk && linksCreatedOk && recursiveSubfoldersOk && aggRecursiveOk,
            `subs=${subsCreatedOk}, links=${linksCreatedOk}, recursive=${recursiveSubfoldersOk} (subCount=${pFolder.subfoldersCount}, linkCount=${pFolder.linksCount}), aggCheck=${aggRecursiveOk}`
        );

        // 10g. Mandatory Salary (Govt & Private), Entrance/Degree (D.El.Ed) Support & Rich Govt-Grade Private Notes
        const privNoSalRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 711,
                method: 'tools/call',
                params: {
                    name: 'add_private_job',
                    arguments: {
                        jobTitle: 'Infosys Systems Associate Audit 2029',
                        companyName: 'Infosys',
                        officialUrl: 'https://www.infosys.com/careers',
                        lastDate: futureEnd
                    }
                }
            })
        });
        const privNoSalBlockedOk = Boolean(privNoSalRes.json?.result?.isError) && /Salary|MANDATORY/i.test(privNoSalRes.text);
        const privNotesRichOk = /Salary \/ CTC \/ वेतन/i.test(addPrivRes.text) && /Selection Process/i.test(addPrivRes.text) && /Eligibility %/i.test(addPrivRes.text);

        const deledNotesNoSal = [
            '✅ Kabir Eligible: बिहार D.El.Ed संयुक्त प्रवेश परीक्षा 2029 (टीचर भर्ती हेतु अनिवार्य डिग्री)',
            '• Eligibility: 12वीं पास न्यूनतम 50% अंक, न्यूनतम आयु 17 वर्ष',
            '• Match: Kabir की योग्यता 100% मैच करती है',
            '• कुल पद: 30750 सीटें',
            '• Eligible पद: सभी 30750 सीटें',
            '• Fight: राज्य स्तरीय प्रवेश परीक्षा',
            '• ❌ बाकी posts: सभी सीटें पात्र',
            '• Selection Process: ऑनलाइन CBT प्रवेश परीक्षा -> काउंसलिंग -> कॉलेज आवंटन',
            '• आवेदन शुरू (Form Start): 10 Dec 2029 | Last date: 31 Dec 2029 | Mode: Online | Fee: ₹960',
            '• Site: https://secondary.biharboardonline.com | Exam: Feb 2030 (संभावित)',
            '• Eligibility %: 100%'
        ].join('\n');
        const govtNoSalRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 712,
                method: 'tools/call',
                params: {
                    name: 'add_upcoming_exam_form',
                    arguments: {
                        formName: 'Bihar D.El.Ed Entrance Exam 2029 Audit',
                        startDate: '2029-12-10',
                        endDate: futureEnd,
                        fee: '₹960',
                        officialUrl: 'https://secondary.biharboardonline.com',
                        notes: deledNotesNoSal
                    }
                }
            })
        });
        const govtNoSalBlockedOk = Boolean(govtNoSalRes.json?.result?.isError) && /Salary|Pay Scale/i.test(govtNoSalRes.text);

        const govtDeledOkRes = await fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 713,
                method: 'tools/call',
                params: {
                    name: 'add_upcoming_exam_form',
                    arguments: {
                        formName: 'Bihar D.El.Ed Entrance Exam 2029 Audit',
                        startDate: '2029-12-10',
                        endDate: futureEnd,
                        fee: '₹960',
                        salary: 'N/A — Entrance / Qualification Degree (Future Teacher Pay Scale: ₹25,000 – ₹45,000/month)',
                        qualification: '12th Pass (50%)',
                        selectionProcess: 'CBT Entrance -> Counselling',
                        officialUrl: 'https://secondary.biharboardonline.com',
                        notes: deledNotesNoSal
                    }
                }
            })
        });
        const govtDeledOk = !govtDeledOkRes.json?.result?.isError && /N\/A — Entrance|Future Teacher Pay Scale/i.test(govtDeledOkRes.text);
        record(
            '10g. Mandatory Salary (Govt & Private) + Entrance/Degree (D.El.Ed) + Rich Private Notes Parity',
            privNoSalBlockedOk && privNotesRichOk && govtNoSalBlockedOk && govtDeledOk,
            `privNoSalBlocked=${privNoSalBlockedOk}, privRichNotes=${privNotesRichOk}, govtNoSalBlocked=${govtNoSalBlockedOk}, deledWithFutureSalary=${govtDeledOk}`
        );

        // 10h. v2.19.0 Official Clock 5-Tab Full MCP Suite (Alarms cycle14+skip_next, Reminders, Timers, Stopwatch+SaveToNotes, Settings)
        const callMcp = async (id, name, argsObj) => fetchJson(`${BASE_URL}/api/mcp`, {
            method: 'POST',
            headers: mcpHeaders,
            body: JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: argsObj } })
        });
        const almAdd = await callMcp(801, 'manage_clock_alarms', { action: 'add', label: 'Cycle14 Audit Alarm', time: '06:30', repeatMode: 'cycle14', cycleDays: [1, 8] });
        let almId = '';
        try { const p = JSON.parse(almAdd.json?.result?.content?.[0]?.text || '{}'); almId = p?.alarm?.id || p?.alarms?.slice(-1)?.[0]?.id || ''; } catch (_) {}
        const almSkip = almId ? await callMcp(802, 'manage_clock_alarms', { action: 'skip_next', id: almId, date: '2029-12-15' }) : { json: { result: { isError: true } } };
        const almUndo = almId ? await callMcp(803, 'manage_clock_alarms', { action: 'undo_skip', id: almId, date: '2029-12-15' }) : { json: { result: { isError: true } } };
        const almDel = almId ? await callMcp(804, 'manage_clock_alarms', { action: 'delete_permanent', id: almId }) : { json: { result: { isError: true } } };
        const almOk = Boolean(almId) && !almAdd.json?.result?.isError && !almSkip.json?.result?.isError && !almUndo.json?.result?.isError && !almDel.json?.result?.isError;

        const remAdd = await callMcp(805, 'manage_clock_reminders', { action: 'add', title: 'Cycle14 Audit Reminder', time: '18:00', repeatMode: 'cycle14', cycleDays: [2, 9] });
        let remId = '';
        try { const p = JSON.parse(remAdd.json?.result?.content?.[0]?.text || '{}'); remId = p?.reminder?.id || p?.reminders?.slice(-1)?.[0]?.id || ''; } catch (_) {}
        const remSkip = remId ? await callMcp(806, 'manage_clock_reminders', { action: 'skip_next', id: remId, date: '2029-12-16' }) : { json: { result: { isError: true } } };
        const remDel = remId ? await callMcp(807, 'manage_clock_reminders', { action: 'delete_permanent', id: remId }) : { json: { result: { isError: true } } };
        const remOk = Boolean(remId) && !remAdd.json?.result?.isError && !remSkip.json?.result?.isError && !remDel.json?.result?.isError;

        const tmrAdd = await callMcp(808, 'manage_clock_timers', { action: 'add', label: 'Pomodoro Audit', durationSec: 1500 });
        let tmrId = '';
        try { const p = JSON.parse(tmrAdd.json?.result?.content?.[0]?.text || '{}'); tmrId = p?.timer?.id || p?.timers?.slice(-1)?.[0]?.id || ''; } catch (_) {}
        const tmrDel = tmrId ? await callMcp(809, 'manage_clock_timers', { action: 'delete', id: tmrId }) : { json: { result: { isError: true } } };
        const tmrOk = Boolean(tmrId) && !tmrAdd.json?.result?.isError && !tmrDel.json?.result?.isError;

        const swStart = await callMcp(810, 'manage_clock_stopwatch', { action: 'start' });
        const swLap = await callMcp(811, 'manage_clock_stopwatch', { action: 'lap', note: 'Lap 1 Audit' });
        const swPause = await callMcp(812, 'manage_clock_stopwatch', { action: 'pause' });
        const swSave = await callMcp(813, 'manage_clock_stopwatch', { action: 'save_to_notes', title: 'Stopwatch Audit Note' });
        const swReset = await callMcp(814, 'manage_clock_stopwatch', { action: 'reset' });
        const swOk = !swStart.json?.result?.isError && !swLap.json?.result?.isError && !swPause.json?.result?.isError && !swSave.json?.result?.isError && !swReset.json?.result?.isError;

        const clkSetUpd = await callMcp(815, 'manage_clock_settings', { action: 'update', format24h: true, defaultSnooze: 5 });
        const clkSetGet = await callMcp(816, 'manage_clock_settings', { action: 'get' });
        let clkSetParsed = {};
        try { clkSetParsed = JSON.parse(clkSetGet.json?.result?.content?.[0]?.text || '{}'); } catch (_) {}
        const clkSetOk = !clkSetUpd.json?.result?.isError && !clkSetGet.json?.result?.isError && clkSetParsed?.settings?.format24h === true && Number(clkSetParsed?.settings?.defaultSnooze) === 5;

        record(
            '10h. v2.19.0 Official Clock 5-Tab MCP Suite (Alarms cycle14+skip, Reminders, Timers, Stopwatch+Notes, Settings)',
            almOk && remOk && tmrOk && swOk && clkSetOk,
            `alarms=${almOk}, reminders=${remOk}, timers=${tmrOk}, stopwatch=${swOk}, settings=${clkSetOk}`
        );

        // 10i. v2.19.0 Study Alerts Master Toggle + Cycle14 & Strict Bidirectional Govt/Private Separation Shield
        const cmOff = await callMcp(820, 'manage_classmate_reminders', { action: 'master_toggle', masterEnabled: false });
        const cmOn = await callMcp(821, 'manage_classmate_reminders', { action: 'master_toggle', masterEnabled: true });
        const cmAdd = await callMcp(822, 'manage_classmate_reminders', { action: 'add', title: 'Maths Cycle14 Alert', time: '09:30', repeat: 'cycle14', repeatMode: 'cycle14', cycleDays: [1, 8] });
        let cmOffP = {}, cmOnP = {}, cmAddP = {};
        try { cmOffP = JSON.parse(cmOff.json?.result?.content?.[0]?.text || '{}'); } catch (_) {}
        try { cmOnP = JSON.parse(cmOn.json?.result?.content?.[0]?.text || '{}'); } catch (_) {}
        try { cmAddP = JSON.parse(cmAdd.json?.result?.content?.[0]?.text || '{}'); } catch (_) {}
        const cmMasterCycleOk = !cmOff.json?.result?.isError && cmOffP?.masterEnabled === false && !cmOn.json?.result?.isError && cmOnP?.masterEnabled === true && !cmAdd.json?.result?.isError && cmAddP?.reminder?.repeatMode === 'cycle14';

        const privInGovtBlocked = await callMcp(823, 'add_upcoming_exam_form', {
            formName: 'TCS Ninja Software Engineer Hiring 2029',
            startDate: '2029-12-10',
            endDate: futureEnd,
            fee: '₹0',
            salary: '₹3.6 LPA',
            qualification: 'Graduate',
            selectionProcess: 'NQT -> Interview',
            officialUrl: 'https://www.tcs.com/careers',
            notes: 'TCS private campus hiring'
        });
        const privInGovtOk = Boolean(privInGovtBlocked.json?.result?.isError) && /PRIVATE_JOB_IN_GOVT_TOOL_BLOCKED/i.test(privInGovtBlocked.text);

        const govtInPrivBlocked = await callMcp(824, 'add_private_job', {
            jobTitle: 'SSC CGL Combined Graduate Level 2029',
            companyName: 'Staff Selection Commission (SSC)',
            salary: '₹44,900 - ₹1,42,400',
            lastDate: futureEnd,
            officialUrl: 'https://ssc.gov.in'
        });
        const govtInPrivOk = Boolean(govtInPrivBlocked.json?.result?.isError) && /GOVT_JOB_IN_PRIVATE_TOOL_BLOCKED/i.test(govtInPrivBlocked.text);

        const sepAudit = await callMcp(825, 'separate_govt_private_recruitments', { action: 'audit' });
        const sepFix = await callMcp(826, 'separate_govt_private_recruitments', { action: 'fix' });
        const sepOk = !sepAudit.json?.result?.isError && !sepFix.json?.result?.isError;

        record(
            '10i. v2.19.0 Study Alerts Master+Cycle14 & Bidirectional Govt/Private Separation Shield',
            cmMasterCycleOk && privInGovtOk && govtInPrivOk && sepOk,
            `studyAlertsMasterCycle=${cmMasterCycleOk}, privInGovtBlocked=${privInGovtOk}, govtInPrivBlocked=${govtInPrivOk}, separatorTool=${sepOk}`
        );

        // 11. Connected List Visibility + Terminate Shield -> 401
        const listAfterAuth = await fetchJson(`${BASE_URL}/api/keys/list?userId=${encodeURIComponent(TEST_UID)}`);
        const activeAfterAuth = (listAfterAuth.json?.keys || []).filter(k => String(k.status || '').toLowerCase() === 'active' && !k.awaitingFirstAuth);
        const claudeActiveRow = activeAfterAuth[0];
        if (claudeActiveRow?.id && !createdKeyIds.includes(claudeActiveRow.id)) createdKeyIds.push(claudeActiveRow.id);

        let terminate401 = false;
        let removedFromList = false;
        if (claudeActiveRow?.id) {
            await fetchJson(`${BASE_URL}/api/keys/revoke`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId: TEST_UID, keyId: claudeActiveRow.id })
            });
            const afterTermCall = await fetch(`${BASE_URL}/api/mcp`, {
                method: 'POST',
                headers: mcpHeaders,
                body: JSON.stringify({ jsonrpc: '2.0', id: 6, method: 'tools/list', params: {} })
            });
            terminate401 = afterTermCall.status === 401;
            const listAfterTerm = await fetchJson(`${BASE_URL}/api/keys/list?userId=${encodeURIComponent(TEST_UID)}`);
            const activeAfterTerm = (listAfterTerm.json?.keys || []).filter(k => String(k.status || '').toLowerCase() === 'active' && !k.awaitingFirstAuth);
            removedFromList = activeAfterTerm.length === 0;
        }
        record(
            '11. Connected List & Permanent Terminate Shield (401)',
            activeAfterAuth.length === 1 && terminate401 && removedFromList,
            `activeBeforeTerm=${activeAfterAuth.length}, postTerm401=${terminate401}, removedFromList=${removedFromList}`
        );

        // 12. REAL Firestore Write Budget Check (reads live .data/v274_quota_telemetry.json)
        const quotaAfter = readQuotaWrites();
        const deltaWrites = Math.max(0, quotaAfter.writes - writesBefore);
        const deltaUnits = Math.max(0, quotaAfter.writeUnits - quotaBefore.writeUnits);
        record(
            '12. Firestore Quota Write Budget (Full E2E Flow <= 8 writes)',
            deltaWrites <= 8,
            `deltaWrites=${deltaWrites}, deltaUnits=${deltaUnits} (totalWrites=${quotaAfter.writes})`
        );
    } finally {
        // 100% AUTOMATIC CLEANUP of all synthetic audit data from disk
        try {
            const keysFile = path.join(ROOT, '.data', 'v270_ai_keys.json');
            if (fs.existsSync(keysFile)) {
                const store = JSON.parse(fs.readFileSync(keysFile, 'utf8'));
                let cleaned = 0;
                for (const [id, k] of Object.entries(store.keysById || {})) {
                    if (k?.userId === TEST_UID || createdKeyIds.includes(id)) {
                        delete store.keysById[id];
                        cleaned++;
                    }
                }
                for (const [tok, v] of Object.entries(store.keyHashToId || {})) {
                    if (!store.keysById?.[v]) delete store.keyHashToId[tok];
                }
                for (const cid of createdClientIds) {
                    if (store.oauthClientsById?.[cid]) {
                        delete store.oauthClientsById[cid];
                        cleaned++;
                    }
                }
                for (const [id, d] of Object.entries(store.pendingDraftsById || {})) {
                    if (d?.userId === TEST_UID) {
                        delete store.pendingDraftsById[id];
                        cleaned++;
                    }
                }
                for (const [c, v] of Object.entries(store.oauthCodesByCode || {})) {
                    if (v?.userId === TEST_UID || createdClientIds.includes(v?.clientId)) {
                        delete store.oauthCodesByCode[c];
                    }
                }
                for (const [rt, v] of Object.entries(store.oauthRefreshTokensByHash || {})) {
                    if (v?.userId === TEST_UID || createdClientIds.includes(v?.clientId)) {
                        delete store.oauthRefreshTokensByHash[rt];
                    }
                }
                if (cleaned > 0) {
                    fs.writeFileSync(keysFile, JSON.stringify(store, null, 2));
                }
            }
            const userDataFile = path.join(ROOT, '.data', `user_${TEST_UID}.json`);
            if (fs.existsSync(userDataFile)) fs.unlinkSync(userDataFile);
            console.log(`🧹 CLEANUP | Removed all synthetic audit records for ${TEST_UID}.`);
        } catch (cleanErr) {
            console.warn('⚠️ CLEANUP warning:', cleanErr?.message || cleanErr);
        }
    }

    const failed = results.filter(r => !r.pass);
    console.log(`\n═══════════════════════════════════════════════════════════`);
    console.log(`📊 AUDIT SUMMARY: ${results.length - failed.length}/${results.length} PASSED, ${failed.length} FAILED`);
    console.log(`═══════════════════════════════════════════════════════════\n`);
    process.exit(failed.length > 0 ? 1 : 0);
}

main().catch(err => {
    console.error('❌ Audit Fatal Error:', err);
    process.exit(1);
});
