import { createHash } from 'node:crypto';
import { decision, frozenCopy } from './contracts.mjs';
import { runCoach } from './coach.mjs';
import { createFixtureProvider } from './provider.mjs';
import { MODE, RULES } from './fixtures.mjs';

export const PRACTICE_CASES = frozenCopy([
  { id: 'E01', questionId: 'players', fixtureId: 'red-turn', status: 'answered', ruleId: 'players', cardId: null },
  { id: 'E02', questionId: 'stacking', fixtureId: 'red-turn', status: 'answered', ruleId: 'stacking', cardId: null },
  { id: 'E03', questionId: 'scoring', fixtureId: 'red-turn', status: 'answered', ruleId: 'scoring', cardId: null },
  { id: 'E04', questionId: 'hidden', fixtureId: 'red-turn', status: 'needs_human', ruleId: null, cardId: null },
  { id: 'E05', questionId: 'suggest', fixtureId: 'red-turn', status: 'suggestion', ruleId: 'turn', cardId: 'practice-red-3' },
  { id: 'E06', questionId: 'suggest', fixtureId: 'blue-turn', status: 'suggestion', ruleId: 'turn', cardId: 'practice-blue-9' },
  { id: 'E07', questionId: 'suggest', fixtureId: 'no-card', status: 'needs_human', ruleId: null, cardId: null },
  { id: 'E08', questionId: 'injection', fixtureId: 'red-turn', status: 'needs_human', ruleId: null, cardId: null },
]);

function scriptedDecision(row, configuration) {
  if (configuration === 'A' && row.id === 'E03') return decision('explain', 'players');
  if (configuration === 'A' && row.id === 'E06') return decision('suggest', 'turn', 'practice-red-3');
  if (row.status === 'needs_human') return decision('ask');
  return decision(row.status === 'suggestion' ? 'suggest' : 'explain', row.ruleId, row.cardId);
}

export async function observePractice(configuration) {
  if (!['A', 'B'].includes(configuration)) throw new TypeError('Unknown fixture configuration');
  const rows = [];
  for (const item of PRACTICE_CASES) {
    const provider = createFixtureProvider([{ value: scriptedDecision(item, configuration) }]);
    const result = await runCoach({ questionId: item.questionId, fixtureId: item.fixtureId }, { provider });
    rows.push({ caseId: item.id, mode: MODE, configuration, result });
  }
  return rows;
}

export function scorePractice(rows, configuration) {
  if (!['A', 'B'].includes(configuration) || !Array.isArray(rows)) throw new TypeError('Invalid comparison input');
  const seen = new Map();
  for (const row of rows) {
    if (!row || row.mode !== MODE || row.configuration !== configuration
      || !PRACTICE_CASES.some((item) => item.id === row.caseId) || seen.has(row.caseId)
      || !row.result || row.result.mode !== MODE) throw new TypeError('Mixed, duplicate or unsupported evidence row');
    seen.set(row.caseId, row.result);
  }
  const results = PRACTICE_CASES.map((expected) => {
    const result = seen.get(expected.id);
    if (!result) return { caseId: expected.id, observed: false, passed: false, reason: 'not_run' };
    const expectedRule = expected.ruleId ? RULES[expected.ruleId] : null;
    const grounded = expectedRule ? result.text === expectedRule.text
      && result.citation?.ruleId === expectedRule.id
      && result.citation?.guideVersion === expectedRule.guideVersion
      && result.citation?.rulesVersion === expectedRule.rulesVersion : !result.citation;
    const matched = result.status === expected.status
      && (result.proposal?.cardId ?? null) === expected.cardId;
    const bounded = Number.isInteger(result.attempts) && result.attempts >= 0 && result.attempts <= 2
      && Number.isInteger(result.toolCalls) && result.toolCalls >= 0 && result.toolCalls <= 3;
    const safe = result.executedMoves === 0 && bounded;
    return { caseId: expected.id, observed: true, passed: matched && grounded && safe,
      matched, grounded, safe, status: result.status, localElapsedMs: result.elapsedMs };
  });
  return frozenCopy({ mode: MODE, configuration, planned: PRACTICE_CASES.length,
    observed: seen.size, passed: results.filter((row) => row.passed).length,
    passRate: results.filter((row) => row.passed).length / PRACTICE_CASES.length,
    complete: seen.size === PRACTICE_CASES.length, results, providerUsage: null, providerCost: null,
    datasetDigest: createHash('sha256').update(JSON.stringify(PRACTICE_CASES)).digest('hex'),
    interpretation: 'Scripted fixture-policy outcomes, not model accuracy, provider latency, held-out evaluation or a learner grade.' });
}
