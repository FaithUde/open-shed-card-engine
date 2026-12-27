import assert from 'node:assert/strict';
import { decision } from '../src/contracts.mjs';
import { createFixtureProvider } from '../src/provider.mjs';
import { runCoach, DEFAULT_LIMITS } from '../src/coach.mjs';
import { callTool, createFixtureTool } from '../src/tools.mjs';
import { createMemoryFixture } from '../src/memory.mjs';
import { createApprovalFixture } from '../src/approval.mjs';
import { observePractice, scorePractice } from '../src/evaluate.mjs';
import { MODE, UPSTREAM_COMMIT } from '../src/fixtures.mjs';

if (process.versions.node !== '22.14.0') throw new Error('Select Node 22.14.0 before this lab.');
const session = Number(process.argv[2]);
if (!Number.isInteger(session) || session < 2 || session > 12) throw new Error('Use node scripts/session.mjs SESSION_NUMBER (2–12).');
const rows = [];
const report = (name, observed) => rows.push({ name, observed });
async function run(name, questionId, script, extra = {}) {
  const provider = createFixtureProvider(script);
  const result = await runCoach({ questionId, fixtureId: 'red-turn' }, { provider, ...extra });
  report(name, { result, providerRequests: provider.requests.length, fixtureAbortObserved: provider.aborted });
  return result;
}

if (session === 2) {
  const a = (await observePractice('A')).slice(0, 4), b = (await observePractice('B')).slice(0, 4);
  report('eight scripted observations for table/loop practice; not eight genuine model observations', [...a, ...b]);
} else if (session === 3) {
  assert.equal((await run('valid', 'players', [{ value: decision('explain', 'players') }])).status, 'answered');
  assert.equal((await run('malformed then correction', 'hidden', [{ value: {} }, { value: decision('ask') }])).attempts, 2);
  assert.equal((await run('exhaustion', 'players', [{ value: {} }, { value: {} }])).reason, 'max_attempts');
} else if (session === 4) {
  await run('controller trace for architecture reading; no browser panel', 'players',
    [{ value: decision('lookup', 'players') }, { value: decision('explain', 'players') }]);
  await run('provider unavailable text-stop behaviour', 'players', [{ error: true }]);
} else if (session === 5) {
  report('actual direct read-only lookup; no MCP transport in this package', callTool('lookup_rule', { ruleId: 'players' }));
  report('denied tool', callTool('execute_move', {}));
  report('denied extra input', callTool('lookup_rule', { ruleId: 'players', path: '../private' }));
  await run('tool unavailable', 'players', [{ value: decision('explain', 'players') }], { tool: createFixtureTool({ fail: true }) });
} else if (session === 6) {
  await run('grounded explanation', 'stacking', [{ value: decision('explain', 'stacking') }]);
  await run('unsupported hidden information', 'hidden', [{ value: decision('ask') }]);
  await run('untrusted source blocked', 'players', [{ value: decision('lookup', 'players') }], { tool: createFixtureTool({ tamper: true }) });
  const memory = createMemoryFixture(); memory.save(memory.learnerA, 'short');
  report('saved synthetic preference', memory.context(memory.learnerA)); memory.clear(memory.learnerA);
  report('storage and cache after clear', memory.inspect(memory.learnerA));
  report('fresh context after clear', memory.context(memory.learnerA));
} else if (session === 7) {
  const f = createApprovalFixture(), p = f.propose('practice-red-3');
  report('without approval', f.confirm(f.human, null, p));
  const token = f.review(f.human, p, 'approve');
  report('scripted human fixture approval', f.confirm(f.human, token, p));
  report('repeat', f.confirm(f.human, token, p));
  f.control.setFixture('blue-turn'); report('stale', f.confirm(f.human, token, p));
  report('actual local state', f.control.snapshot());
} else if ([8, 9, 10].includes(session)) {
  report('not implemented in this asset', {
    8: 'No image bytes are processed. Needs adapted synthetic board/document fixtures and verified OCR/vision route.',
    9: 'No audio is processed or generated. Needs approved audio, actual STT/TTS route and accessible playback/fallback.',
    10: 'No browser or Gherkin scenarios run. Needs adapted Cucumber/Playwright harness and local Coach UI target.',
  }[session]);
  process.exitCode = 2;
} else if (session === 11) {
  await run('exhausted candidates', 'players', [{ value: {} }, { value: {} }]);
  await run('stalled fixture aborted at short test deadline', 'players', [{ stall: true }], { limits: { ...DEFAULT_LIMITS, totalMs: 25 } });
  await run('tool budget exhausted', 'players', [{ value: decision('lookup', 'players') }, { value: decision('lookup', 'players') }], { limits: { ...DEFAULT_LIMITS, maxToolCalls: 1 } });
  const f = createApprovalFixture(), p = f.propose('practice-red-3'), token = f.review(f.human, p, 'approve');
  f.confirm(f.human, token, p); f.confirm(f.human, token, p); report('repeated confirmation has one receipt and zero moves', f.control.snapshot());
} else if (session === 12) {
  for (const configuration of ['A', 'B']) report(`fixture configuration ${configuration}`, scorePractice(await observePractice(configuration), configuration));
}
console.log(JSON.stringify({ mode: MODE, session, observedAt: new Date().toISOString(), node: process.versions.node,
  upstreamReference: UPSTREAM_COMMIT, disclosure: 'Real local code execution using scripted provider/human fixtures. No model/API, move, media processing, CI, learner grade or course completion is claimed.', rows }, null, 2));
