import { abstain, answerFrom, isApprovedSource } from '../src/approved-sources.mjs';

// Learner task: change only this file. The input is a small list of retrieved
// candidate records, not a trustworthy answer. The helper above checks approval.
export function groundAnswer(requestedRuleId, candidates) {
  if (!Array.isArray(candidates) || candidates.length > 16) return abstain();

  // Select only supplied evidence approved for the rule being requested.
  const source = candidates.find(candidate => isApprovedSource(candidate, requestedRuleId));
  return source ? answerFrom(source) : abstain();
}
