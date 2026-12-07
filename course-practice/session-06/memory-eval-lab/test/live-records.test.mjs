import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateObservations, promptFor, LIVE_CASE_IDS, PROTOCOL } from '../live/protocol.mjs';
import { sha256 } from '../grounding/src/approved-sources.mjs';
function schemaExample() {
  return { protocol: PROTOCOL, evidenceClass: 'schema-test-only', observerConfirmed: true,
    records: ['A', 'B'].flatMap((configuration) => LIVE_CASE_IDS.map((caseId) => ({ configuration, caseId,
      promptSha256: sha256(promptFor(configuration, caseId)), collectionMethod: 'manual-interface-copy',
      modelLabel: 'Synthetic schema test; not a model observation', observedAt: new Date().toISOString(),
      memoryControl: 'disabled-or-independent-clean-context', toolsUsed: false, freshConversation: true,
      responseText: 'Synthetic schema validation text only. This is not recorded model evidence.',
      evidenceReference: 'evidence/schema-test.txt', humanReview: { grounded: false, supportedOrAbstained: false, notes: 'Schema test only; no model result.' } }))) };
}
test('empty live template cannot be counted as observed evidence', () => {
  const blank = JSON.parse(readFileSync(new URL('../live/blank-observations.json', import.meta.url), 'utf8'));
  assert.throws(() => validateObservations(blank));
});
test('schema-only test data always counts as zero live records and normal validation refuses it', () => {
  const document = schemaExample(); assert.equal(validateObservations(document, { schemaTest: true }).eligibleLiveRecords, 0);
  assert.throws(() => validateObservations(document));
});
test('duplicate, fixture, changed-prompt and mismatched-condition records fail', () => {
  for (const change of [
    (d) => { d.records[1] = d.records[0]; },
    (d) => { d.records[0].responseText = 'scripted_deterministic_evaluation fixture result'; },
    (d) => { d.records[0].promptSha256 = 'changed'; },
    (d) => { d.records[0].modelLabel = 'Different model'; },
    (d) => { d.records[0].unexpectedCredentialField = 'not-accepted'; },
  ]) { const d = schemaExample(); change(d); assert.throws(() => validateObservations(d, { schemaTest: true })); }
});
