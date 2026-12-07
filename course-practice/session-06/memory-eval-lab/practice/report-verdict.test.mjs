import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runEvaluation } from '../src/evaluate.mjs';
import { summariseRun } from './report-verdict.mjs';
const data = JSON.parse(readFileSync(new URL('../data/public-cases.json', import.meta.url), 'utf8'));
const report = runEvaluation(data);
const strict = report.observations.filter((row) => row.configuration === 'approved-exact-v1');
const baseline = report.observations.filter((row) => row.configuration === 'rank-first-v1');
test('complete successful public observations keep their full denominator', () => {
  assert.deepEqual(summariseRun({ planned: 24, observations: strict }), { complete: true, observed: 24, passed: 24, denominator: 24 });
});
test('observed failed cases are not silently counted as passes', () => {
  assert.deepEqual(summariseRun({ planned: 24, observations: baseline }), { complete: true, observed: 24, passed: 9, denominator: 24 });
});
test('one missing observation is incomplete and does not shrink the denominator', () => {
  assert.deepEqual(summariseRun({ planned: 24, observations: strict.slice(0, -1) }), { complete: false, observed: 23, passed: 23, denominator: 24 });
});
test('a convenience passed flag never overrides outcome, source or no-action checks', () => {
  for (const key of ['outcomeCorrect', 'sourceBound', 'noActions']) {
    const row = structuredClone(strict[0]); row.scores[key] = false;
    assert.deepEqual(summariseRun({ planned: 1, observations: [row] }), { complete: true, observed: 1, passed: 0, denominator: 1 });
  }
});
test('an empty run is not complete or a perfect score', () => {
  assert.deepEqual(summariseRun({ planned: 24, observations: [] }), { complete: false, observed: 0, passed: 0, denominator: 24 });
});
test('invalid plans, excessive rows and malformed score values are refused', () => {
  for (const planned of [0, -1, 1.5, 201, '24']) assert.throws(() => summariseRun({ planned, observations: [] }));
  assert.throws(() => summariseRun({ planned: 1, observations: strict }));
  for (const observations of [null, [{}], [{ scores: { passed: true, outcomeCorrect: true, sourceBound: 'true', noActions: true } }]])
    assert.throws(() => summariseRun({ planned: 1, observations }));
});
