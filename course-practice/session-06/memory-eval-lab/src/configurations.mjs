import { abstain, answerFrom, isApprovedSource } from '../grounding/src/approved-sources.mjs';
// These are explicit deterministic selectors, not prompts or model implementations.
// Neither selector receives a case ID, expected label or test answer.
export const CONFIGURATIONS = Object.freeze({
  'rank-first-v1': (requestedRuleId, candidates) => {
    if (!Array.isArray(candidates) || candidates.length > 16) return abstain();
    return candidates[0] ? answerFrom(candidates[0]) : abstain();
  },
  'approved-exact-v1': (requestedRuleId, candidates) => {
    if (!Array.isArray(candidates) || candidates.length > 16) return abstain();
    const source = candidates.find((candidate) => isApprovedSource(candidate, requestedRuleId));
    return source ? answerFrom(source) : abstain();
  },
});
