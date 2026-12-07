// Deliberately incomplete reporting helper. Repair only this file.
// This exercise does not change the frozen evaluator, selectors or datasets.
export function summariseRun({ planned, observations }) {
  // BUG: arriving rows are not necessarily passes, and missing rows disappear.
  return { complete: true, observed: observations.length, passed: observations.length, denominator: observations.length };
}
