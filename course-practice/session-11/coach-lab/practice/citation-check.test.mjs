import assert from 'node:assert/strict';
import test from 'node:test';
import { citationMatches } from './citation-check.mjs';
const approved = { ruleId: 'stacking', guideVersion: 'open-shed-rules-guide-v1' };

test('accepts the same rule and guide version', () => {
  assert.equal(citationMatches({ ...approved }, approved), true);
});
test('rejects a different rule', () => {
  assert.equal(citationMatches({ ...approved, ruleId: 'players' }, approved), false);
});
test('rejects the same rule from a different guide version', () => {
  assert.equal(citationMatches({ ...approved, guideVersion: 'unapproved-v2' }, approved), false);
});
