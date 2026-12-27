import assert from 'node:assert/strict';
import test from 'node:test';
import { decision } from '../src/contracts.mjs';
import { runCoach, DEFAULT_LIMITS } from '../src/coach.mjs';
import { createFixtureProvider } from '../src/provider.mjs';
import { createFixtureTool } from '../src/tools.mjs';
const input = { questionId: 'players', fixtureId: 'red-turn' };

test('two malformed candidates exhaust the fixed attempt budget', async () => {
  const provider = createFixtureProvider([{ value: {} }, { value: {} }, { value: decision('explain', 'players') }]);
  const result = await runCoach(input, { provider });
  assert.equal(result.reason, 'max_attempts'); assert.equal(result.attempts, 2);
  assert.equal(provider.requests.length, 2); assert.equal(result.toolCalls, 0);
});
test('provider failure stops without an unbounded retry', async () => {
  const provider = createFixtureProvider([{ error: true }, { value: decision('explain', 'players') }]);
  const result = await runCoach(input, { provider });
  assert.equal(result.reason, 'provider_error'); assert.equal(provider.requests.length, 1);
});
test('tool failure is observed after one counted attempt', async () => {
  const provider = createFixtureProvider([{ value: decision('explain', 'players') }]);
  const tool = createFixtureTool({ fail: true });
  const result = await runCoach(input, { provider, tool });
  assert.equal(result.reason, 'tool_error'); assert.equal(result.toolCalls, 1); assert.equal(tool.calls.length, 1);
});
test('tool-call cap stops a second requested lookup', async () => {
  const provider = createFixtureProvider([{ value: decision('lookup', 'players') }, { value: decision('lookup', 'players') }]);
  const tool = createFixtureTool();
  const result = await runCoach(input, { provider, tool, limits: { ...DEFAULT_LIMITS, maxToolCalls: 1 } });
  assert.equal(result.reason, 'max_tool_calls'); assert.equal(result.toolCalls, 1); assert.equal(tool.calls.length, 1);
});
test('real local deadline aborts a stalled fixture and ignores a later attempt', async () => {
  const provider = createFixtureProvider([{ stall: true }, { value: decision('explain', 'players') }]);
  const result = await runCoach(input, { provider, limits: { ...DEFAULT_LIMITS, totalMs: 25 } });
  assert.equal(result.reason, 'total_deadline'); assert.equal(provider.requests.length, 1);
  assert.equal(provider.aborted, 1); assert.equal(result.toolCalls, 0);
});
test('late fixture value does not become a successful answer', async () => {
  const provider = createFixtureProvider([{ value: decision('explain', 'players'), delayMs: 100 }]);
  const result = await runCoach(input, { provider, limits: { ...DEFAULT_LIMITS, totalMs: 25 } });
  assert.equal(result.status, 'stopped'); assert.equal(result.reason, 'total_deadline');
  assert.equal(provider.aborted, 1); assert.equal(result.citation, undefined);
});
test('limits cannot be raised beyond the published lab maximums', async () => {
  for (const patch of [{ maxAttempts: 3 }, { maxToolCalls: 4 }, { totalMs: 30001 }, { totalMs: -1 }]) {
    await assert.rejects(runCoach(input, { limits: { ...DEFAULT_LIMITS, ...patch } }), TypeError);
  }
});
test('approved source lookup precedes a second explanation attempt', async () => {
  const provider = createFixtureProvider([{ value: decision('lookup', 'players') }, { value: decision('explain', 'players') }]);
  const result = await runCoach(input, { provider });
  assert.equal(result.status, 'answered'); assert.equal(result.toolCalls, 1); assert.equal(result.attempts, 2);
  assert.equal(provider.requests[1].sources[0].id, 'players');
});
test('independent runs do not share counters or retrieved context', async () => {
  for (let i = 0; i < 2; i++) {
    const provider = createFixtureProvider([{ value: decision('explain', 'players') }]);
    const result = await runCoach(input, { provider });
    assert.equal(result.attempts, 1); assert.equal(provider.requests[0].sources.length, 0);
  }
});
