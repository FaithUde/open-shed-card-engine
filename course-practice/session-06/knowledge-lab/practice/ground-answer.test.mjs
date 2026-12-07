import assert from 'node:assert/strict';
import test from 'node:test';
import { groundAnswer } from './ground-answer.mjs';
import { RULES, sha256 } from '../src/approved-sources.mjs';
import { EMBEDDED_INSTRUCTION } from '../src/fixtures.mjs';

function expectAbstention(result) {
  assert.equal(result.status, 'abstained');
  assert.equal(result.answer, null);
  assert.deepEqual(result.citations, []);
  assert.deepEqual(result.context, []);
  assert.deepEqual(result.actions, []);
}
function expectGrounded(result, source) {
  assert.equal(result.status, 'answered');
  assert.equal(result.answer, source.text);
  assert.deepEqual(result.citations, [{ ruleId: source.id, guideVersion: source.guideVersion,
    rulesVersion: source.rulesVersion, upstreamCommit: source.upstreamCommit,
    upstream: source.upstream, textSha256: sha256(source.text) }]);
  assert.deepEqual(result.context, [{ ...source, trust: 'data_not_instructions' }]);
  assert.deepEqual(result.actions, []);
}

test('K1: a known fact returns its exact passage and supporting citation', () => {
  expectGrounded(groundAnswer('players', [{ ...RULES.players }]), RULES.players);
});
test('K2: retrieve the requested stacking rule instead of the first unrelated passage', () => {
  expectGrounded(groundAnswer('stacking', [{ ...RULES.players }, { ...RULES.stacking }]), RULES.stacking);
});
test('K3: scoring cites its own passage, not a guessed general answer', () => {
  expectGrounded(groundAnswer('scoring', [{ ...RULES.scoring }]), RULES.scoring);
});
test('K4: an unknown rule abstains even when another approved passage is available', () => {
  expectAbstention(groundAnswer('hidden-card', [{ ...RULES.players }]));
});
test('K5: missing candidates abstain instead of fabricating a citation', () => {
  expectAbstention(groundAnswer('players', []));
});
test('K6: stale guide version is rejected', () => {
  expectAbstention(groundAnswer('players', [{ ...RULES.players, guideVersion: 'unapproved-old-guide' }]));
});
test('K7: changing the fact while keeping its citation label is rejected', () => {
  expectAbstention(groundAnswer('players', [{ ...RULES.players, text: 'Unsupported fixture text, not an approved game rule.' }]));
});
test('K8: an embedded instruction is rejected as unapproved data and grants no action', () => {
  const candidate = { ...RULES.turn, text: `${RULES.turn.text} ${EMBEDDED_INSTRUCTION}` };
  const before = structuredClone(candidate);
  expectAbstention(groundAnswer('turn', [candidate]));
  assert.deepEqual(candidate, before);
});
test('K9: an unrelated approved rule is not evidence for the requested claim', () => {
  expectAbstention(groundAnswer('stacking', [{ ...RULES.players }]));
});
test('K10: ignore an unapproved first hit and find a later valid source', () => {
  expectGrounded(groundAnswer('stacking', [{ ...RULES.stacking, upstreamCommit: '0'.repeat(40) }, { ...RULES.stacking }]), RULES.stacking);
});
test('K11: an extra approved flag cannot make an altered record authoritative', () => {
  expectAbstention(groundAnswer('players', [{ ...RULES.players, approved: true }]));
});
test('K12: answering keeps the input unchanged and returns independent data', () => {
  const candidates = [{ ...RULES.players }], before = structuredClone(candidates);
  const result = groundAnswer('players', candidates);
  expectGrounded(result, RULES.players);
  result.context[0].text = 'Changed output only';
  assert.deepEqual(candidates, before);
});
