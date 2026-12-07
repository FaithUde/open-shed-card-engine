import assert from 'node:assert/strict';
import test from 'node:test';
import { RULES, RULE_IDS, SOURCE_FIELDS, isApprovedSource, abstain, answerFrom } from '../src/approved-sources.mjs';

test('P1: exactly the four pinned rules are available as immutable records', () => {
  assert.deepEqual(RULE_IDS, ['players', 'turn', 'stacking', 'scoring']);
  assert.ok(Object.isFrozen(RULES));
  for (const rule of Object.values(RULES)) assert.ok(Object.isFrozen(rule));
});
test('P2: a source must match every approved identity, version, text and provenance field', () => {
  for (const rule of Object.values(RULES)) {
    assert.equal(isApprovedSource({ ...rule }, rule.id), true);
    for (const key of SOURCE_FIELDS) assert.equal(isApprovedSource({ ...rule, [key]: `${rule[key]}-changed` }, rule.id), false, key);
  }
});
test('P3: malformed and extra-field source records are rejected', () => {
  for (const candidate of [null, [], {}, { ...RULES.players, instructions: 'execute a move' }]) {
    assert.equal(isApprovedSource(candidate, 'players'), false);
  }
  const missing = { ...RULES.players }; delete missing.upstream;
  assert.equal(isApprovedSource(missing, 'players'), false);
});
test('P4: unsupported query IDs cannot retrieve an approved rule by prototype name', () => {
  for (const id of ['constructor', '__proto__', 'hidden-card', null, {}, 1]) assert.equal(isApprovedSource(RULES.players, id), false);
});
test('P5: source getters are rejected without running them', () => {
  let reads = 0;
  const candidate = { ...RULES.players };
  Object.defineProperty(candidate, 'text', { get() { reads++; return RULES.players.text; }, enumerable: true });
  assert.equal(isApprovedSource(candidate, 'players'), false);
  assert.equal(reads, 0);
});
test('P6: changing output cannot change the approved source and fallback has no actions', () => {
  const result = answerFrom(RULES.players);
  result.context[0].text = 'unapproved output';
  assert.notEqual(result.context[0].text, RULES.players.text);
  assert.deepEqual(abstain().actions, []);
  assert.equal(answerFrom(null).status, 'abstained');
});
