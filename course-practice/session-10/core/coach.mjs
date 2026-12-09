import { performance } from 'node:perf_hooks';
import { exactRecord, frozenCopy, parseDecision } from './contracts.mjs';
import { getFixture, getQuestion, providerContext, MODE } from './fixtures.mjs';
import { createFixtureTool, admitSource } from './tools.mjs';

export const DEFAULT_LIMITS = Object.freeze({ maxAttempts: 2, maxToolCalls: 3, totalMs: 30000 });

function checkLimits(limits) {
  if (!exactRecord(limits, ['maxAttempts', 'maxToolCalls', 'totalMs'])
    || !Number.isInteger(limits.maxAttempts) || limits.maxAttempts < 1 || limits.maxAttempts > 2
    || !Number.isInteger(limits.maxToolCalls) || limits.maxToolCalls < 1 || limits.maxToolCalls > 3
    || !Number.isFinite(limits.totalMs) || limits.totalMs <= 0 || limits.totalMs > 30000) {
    throw new TypeError('Lab limits: 1–2 attempts, 1–3 tools, total deadline in (0, 30000] ms.');
  }
}

async function boundedCandidate(provider, context, remainingMs) {
  const abort = new AbortController();
  let timer;
  const expired = new Promise((resolve) => {
    timer = setTimeout(() => { abort.abort(); resolve({ type: 'timeout' }); }, remainingMs);
  });
  const candidate = Promise.resolve().then(() => provider.next(context, { signal: abort.signal }))
    .then((value) => ({ type: 'value', value }), () => ({ type: 'provider_error' }));
  try { return await Promise.race([expired, candidate]); }
  finally { clearTimeout(timer); }
}

export async function runCoach(input, { provider, tool = createFixtureTool(), limits = DEFAULT_LIMITS } = {}) {
  checkLimits(limits);
  const started = performance.now(), trace = [], sources = new Map();
  let attempts = 0, toolCalls = 0;
  const event = (name, extra = {}) => trace.push({ event: name, ...extra });
  const finish = (status, reason, extra = {}) => frozenCopy({ mode: MODE, status, reason,
    attempts, toolCalls, elapsedMs: performance.now() - started, usage: null, providerCost: null,
    executedMoves: 0, trace, ...extra });
  if (!exactRecord(input, ['questionId', 'fixtureId'])
    || typeof input.questionId !== 'string' || typeof input.fixtureId !== 'string'
    || !getQuestion(input.questionId) || !getFixture(input.fixtureId)) {
    return finish('stopped', 'invalid_synthetic_input');
  }
  if (!provider || provider.mode !== MODE || typeof provider.next !== 'function') {
    return finish('stopped', 'fixture_provider_required');
  }
  const question = getQuestion(input.questionId), view = getFixture(input.fixtureId);
  while (attempts < limits.maxAttempts) {
    const remaining = limits.totalMs - (performance.now() - started);
    if (remaining <= 0) return finish('stopped', 'total_deadline');
    attempts += 1;
    event('candidate_requested', { attempt: attempts });
    const raw = await boundedCandidate(provider,
      providerContext(input.questionId, input.fixtureId, [...sources.values()]), remaining);
    if (performance.now() - started >= limits.totalMs || raw.type === 'timeout') return finish('stopped', 'total_deadline');
    if (raw.type === 'provider_error') return finish('stopped', 'provider_error');
    const candidate = parseDecision(raw.value);
    if (!candidate) {
      event('invalid_candidate', { attempt: attempts });
      continue;
    }
    if (candidate.kind === 'ask') return finish('needs_human', 'information_unavailable', { text: 'This fixture cannot support that answer. Ask a person or use the rulebook.' });
    if (candidate.ruleId !== question.expectedRule) return finish('stopped', 'unsupported_rule_for_question');
    if (candidate.kind !== 'lookup' && candidate.kind !== question.expectedKind) return finish('stopped', 'wrong_response_kind');
    if (!sources.has(candidate.ruleId) || candidate.kind === 'lookup') {
      if (toolCalls >= limits.maxToolCalls) return finish('stopped', 'max_tool_calls');
      toolCalls += 1;
      event('tool_requested', { tool: 'lookup_rule', call: toolCalls });
      let result;
      try { result = tool.call('lookup_rule', { ruleId: candidate.ruleId }); }
      catch { return finish('stopped', 'tool_error'); }
      const admitted = admitSource(result, candidate.ruleId);
      if (!admitted) return finish('stopped', 'unapproved_source');
      sources.set(candidate.ruleId, admitted);
    }
    if (performance.now() - started >= limits.totalMs) return finish('stopped', 'total_deadline');
    if (candidate.kind === 'lookup') { event('source_ready'); continue; }
    const source = sources.get(candidate.ruleId);
    const citation = { ruleId: source.id, guideVersion: source.guideVersion, rulesVersion: source.rulesVersion };
    if (candidate.kind === 'suggest') {
      if (!view.legalActions.playableCardIds.includes(candidate.cardId)) return finish('stopped', 'card_not_permitted');
      return finish('suggestion', 'validated_synthetic_suggestion', { text: source.text, citation,
        proposal: { revision: view.revision, rulesVersion: view.rulesVersion, cardId: candidate.cardId } });
    }
    return finish('answered', 'approved_rule_explanation', { text: source.text, citation });
  }
  return finish('stopped', 'max_attempts');
}
