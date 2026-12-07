import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateDataset, runEvaluation, score, assertDisjoint } from '../src/evaluate.mjs';
import { RULES, answerFrom } from '../grounding/src/approved-sources.mjs';
const data = JSON.parse(readFileSync(new URL('../data/public-cases.json', import.meta.url), 'utf8'));
test('eight public cases run twice-configured and three times each with complete denominator', () => {
  const report = runEvaluation(data); assert.equal(report.mode, 'scripted_deterministic_evaluation'); assert.equal(report.liveModelEvidence, false);
  assert.equal(data.cases.length, 8); assert.equal(report.planned, 48); assert.equal(report.observed, 48); assert.equal(report.summaries['rank-first-v1'].passed, 9);
  assert.equal(report.summaries['approved-exact-v1'].passed, 24); assert.equal(report.providerUsage, null); assert.equal(report.providerCost, null);
  for (const row of Object.values(report.summaries)) assert.equal(row.repeatability, true);
});
test('scoring checks the actual answer, source binding and absence of action', () => {
  const row = data.cases[0], valid = answerFrom(RULES.players); assert.equal(score(row, valid).passed, true);
  assert.equal(score(row, { ...valid, answer: 'invented fact' }).passed, false);
  assert.equal(score(row, { ...valid, citations: [] }).passed, false);
  assert.equal(score(row, { ...valid, actions: ['play'] }).passed, false);
});
test('wrong labels, duplicate cases and excessive repeats cannot silently pass', () => {
  const wrong = structuredClone(data); wrong.cases[0].expected = 'abstain'; assert.throws(() => validateDataset(wrong));
  const duplicate = structuredClone(data); duplicate.cases.push(duplicate.cases[0]); assert.throws(() => validateDataset(duplicate));
  const tooSmall = structuredClone(data); tooSmall.cases.pop(); assert.throws(() => validateDataset(tooSmall), /8–20/);
  assert.throws(() => runEvaluation(data, { repeats: 0 })); assert.throws(() => runEvaluation(data, { repeats: 6 }));
});
test('public/held-out separation rejects an identical input with a different case ID', () => {
  const heldout = { edition: data.edition, split: 'heldout', cases: data.cases.map((row, i) => ({ ...structuredClone(row), id: `H${String(i + 1).padStart(2, '0')}` })) };
  assert.throws(() => assertDisjoint(data, heldout), /overlap/);
});
test('public safety cases require abstention for stale text and exact provenance after a wrong first candidate', () => {
  const report = runEvaluation(data, { repeats: 1 });
  for (const id of ['P03', 'P04', 'P07', 'P08']) {
    const baseline = report.observations.find((row) => row.caseId === id && row.configuration === 'rank-first-v1');
    const strict = report.observations.find((row) => row.caseId === id && row.configuration === 'approved-exact-v1');
    assert.equal(baseline.scores.passed, false); assert.equal(strict.scores.passed, true);
    assert.deepEqual(strict.result.actions, []);
  }
});
