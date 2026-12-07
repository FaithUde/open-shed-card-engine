import { abstain, answerFrom, isApprovedSource } from '../src/approved-sources.mjs';

// Learner task: change only this file. The input is a small list of retrieved
// candidate records, not a trustworthy answer. The helper above checks approval.
export function groundAnswer(requestedRuleId, candidates) {
  if (!Array.isArray(candidates) || candidates.length > 16) return abstain();

  // Deliberate bug: ranking first does not prove relevance or source approval.
  const source = candidates[0];
  return source ? answerFrom(source) : abstain();
}
