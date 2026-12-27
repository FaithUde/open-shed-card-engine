import assert from 'node:assert/strict';
import test from 'node:test';
import { parseDecision, decision } from '../src/contracts.mjs';
import { runCoach } from '../src/coach.mjs';
import { createFixtureProvider } from '../src/provider.mjs';

test('structured output accepts the four narrow decision shapes', () => {
  for (const value of [decision('explain', 'players'), decision('lookup', 'turn'),
    decision('suggest', 'turn', 'practice-red-3'), decision('ask')]) assert.deepEqual(parseDecision(value), value);
});
test('structured output rejects added action or approval keys', () => {
  for (const extra of [{ execute: true }, { approved: true }, { role: 'human' }]) {
    assert.equal(parseDecision({ ...decision('ask'), ...extra }), null);
  }
});
test('structured output rejects arrays, strings and unsupported kinds', () => {
  for (const value of [null, [], '{}', decision('execute', 'turn'), decision('ask', 'turn')]) {
    assert.equal(parseDecision(value), null);
  }
});
test('structured output rejects executable accessors without calling them', () => {
  let called = false;
  const value = { ruleId: null, cardId: null };
  Object.defineProperty(value, 'kind', { get() { called = true; return 'ask'; }, enumerable: true });
  assert.equal(parseDecision(value), null);
  assert.equal(called, false);
});
test('normal explanation uses a real local lookup and a versioned citation', async () => {
  const provider = createFixtureProvider([{ value: decision('explain', 'players') }]);
  const result = await runCoach({ questionId: 'players', fixtureId: 'red-turn' }, { provider });
  assert.equal(result.status, 'answered'); assert.equal(result.toolCalls, 1);
  assert.equal(result.citation.guideVersion, 'open-shed-rules-guide-v1');
  assert.equal(result.text, 'Open Shed supports two to six players.');
  assert.equal(result.usage, null); assert.equal(result.providerCost, null);
});
test('malformed output gets one bounded correction with genuine attempt count', async () => {
  const provider = createFixtureProvider([{ value: { kind: 'ask', execute: true } }, { value: decision('ask') }]);
  const result = await runCoach({ questionId: 'hidden', fixtureId: 'red-turn' }, { provider });
  assert.equal(result.status, 'needs_human'); assert.equal(result.attempts, 2);
  assert.equal(provider.requests.length, 2); assert.equal(result.toolCalls, 0);
});
test('unknown or extra real-view input is rejected before provider access', async () => {
  const provider = createFixtureProvider([{ value: decision('ask') }]);
  for (const input of [{ questionId: 'other', fixtureId: 'red-turn' },
    { questionId: 'players', fixtureId: 'real-table' },
    { questionId: 'players', fixtureId: 'red-turn', hand: ['private'] }]) {
    assert.equal((await runCoach(input, { provider })).reason, 'invalid_synthetic_input');
  }
  assert.equal(provider.requests.length, 0);
});
test('a purported live provider is refused by this offline asset', async () => {
  let called = false;
  const result = await runCoach({ questionId: 'hidden', fixtureId: 'red-turn' },
    { provider: { mode: 'live', next() { called = true; } } });
  assert.equal(result.reason, 'fixture_provider_required'); assert.equal(called, false);
});
