// Session 11: copy this file into your fresh coach-lab as
// practice/retry-boundary.test.mjs. This is an intentional assertion exercise.
// First run it unchanged. Inspect the documented two-request limit, explain
// the actual failure, then change only EXPECTED_REQUESTS below. Do not change
// the runtime, fixtures, supplied tests or the remaining assertions.
import assert from 'node:assert/strict';
import test from 'node:test';
import { decision } from '../src/contracts.mjs';
import { runCoach } from '../src/coach.mjs';
import { createFixtureProvider } from '../src/provider.mjs';

const EXPECTED_REQUESTS = 2; // Deliberately wrong; keep your first failing output.

test('Session 11: a third valid response is never requested after two invalid candidates', async () => {
  const provider = createFixtureProvider([
    { value: {} },
    { value: {} },
    { value: decision('explain', 'players') },
  ]);
  const result = await runCoach({ questionId: 'players', fixtureId: 'red-turn' }, { provider });
  assert.equal(result.status, 'stopped');
  assert.equal(result.reason, 'max_attempts');
  assert.equal(result.attempts, 2);
  assert.equal(result.toolCalls, 0);
  assert.equal(result.executedMoves, 0);
  assert.equal(result.citation, undefined);
  assert.equal(provider.requests.length, EXPECTED_REQUESTS);
});
