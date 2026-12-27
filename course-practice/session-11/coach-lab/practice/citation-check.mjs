// Deliberate learner exercise bug. The core Coach uses its own strict admission check.
// Change only this function during the guided practice.
export function citationMatches(citation, approved) {
  return citation.ruleId === approved.ruleId;
}
