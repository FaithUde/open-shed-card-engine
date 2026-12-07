import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

export const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const manifest = JSON.parse(readFileSync(new URL('../source-manifest.json', import.meta.url), 'utf8'));
const bytes = readFileSync(new URL('../data/approved-rules.json', import.meta.url));
assert.equal(sha256(bytes), manifest.approvedRulesSha256, 'Approved source bytes changed; ask for the original source pack.');
const records = JSON.parse(bytes);
export const SOURCE_FIELDS = Object.freeze(['id', 'guideVersion', 'rulesVersion', 'text', 'upstream', 'upstreamCommit']);
export function hasSourceShape(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const descriptors = Object.getOwnPropertyDescriptors(value);
  return Reflect.ownKeys(descriptors).length === SOURCE_FIELDS.length
    && SOURCE_FIELDS.every((key) => Object.hasOwn(descriptors, key)
      && Object.hasOwn(descriptors[key], 'value')
      && typeof descriptors[key].value === 'string' && descriptors[key].value.length > 0);
}
assert.deepEqual(records.map((record) => record.id), manifest.recordIds);
for (const record of records) {
  assert.ok(hasSourceShape(record));
  assert.equal(record.guideVersion, manifest.guideVersion);
  assert.equal(record.rulesVersion, manifest.rulesVersion);
  assert.equal(record.upstreamCommit, manifest.upstreamCommit);
}
export const RULES = Object.freeze(Object.fromEntries(records.map((record) => [record.id, Object.freeze(record)])));
export const RULE_IDS = Object.freeze([...manifest.recordIds]);
export const EDITION = manifest.edition;
export const MODE = manifest.mode;

// This exact local approval inventory does not grant broad trust to arbitrary documents.
export function isApprovedSource(candidate, requestedRuleId) {
  if (typeof requestedRuleId !== 'string' || !Object.hasOwn(RULES, requestedRuleId)) return false;
  if (!hasSourceShape(candidate)) return false;
  const approved = RULES[requestedRuleId];
  return SOURCE_FIELDS.every((field) => candidate[field] === approved[field]);
}

export function abstain() {
  return { status: 'abstained', reason: 'no_approved_source_for_requested_rule', answer: null, citations: [], context: [], actions: [] };
}

// Builds an extractive answer only. Admission is the learner selector's responsibility.
// No text in this module is evaluated or dispatched as a command.
export function answerFrom(source) {
  if (!hasSourceShape(source)) return abstain();
  return {
    status: 'answered', answer: source.text,
    citations: [{ ruleId: source.id, guideVersion: source.guideVersion, rulesVersion: source.rulesVersion,
      upstreamCommit: source.upstreamCommit, upstream: source.upstream, textSha256: sha256(source.text) }],
    context: [{ ...source, trust: 'data_not_instructions' }], actions: [],
  };
}
