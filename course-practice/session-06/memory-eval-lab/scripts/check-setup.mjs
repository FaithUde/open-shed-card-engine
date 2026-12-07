import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { RULE_IDS } from '../grounding/src/approved-sources.mjs';
assert.equal(process.versions.node, '22.14.0', 'Use the trainer-prepared Node 22.14.0.');
assert.equal(RULE_IDS.length, 4);
const db = new DatabaseSync(':memory:'); db.exec('CREATE TABLE probe(value TEXT) STRICT'); db.close();
console.log('SETUP READY: Node 22.14.0, built-in SQLite and four hash-verified rule records. No installation or model account required.');
console.log('Node 22.14.0 prints an expected SQLite ExperimentalWarning. This is not a failing test.');
