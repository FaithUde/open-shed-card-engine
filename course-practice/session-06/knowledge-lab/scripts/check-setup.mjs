import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { EDITION, RULE_IDS } from '../src/approved-sources.mjs';
const files = ['README.md', 'package.json', 'source-manifest.json', 'data/approved-rules.json',
  'practice/ground-answer.mjs', 'practice/ground-answer.test.mjs', 'test/source-policy.test.mjs', 'demo.mjs'];
let failures = 0;
const check = (ok, message) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${message}`); if (!ok) failures++; };
check(process.versions.node === '22.14.0', `Node: expected 22.14.0; found ${process.versions.node}`);
for (const file of files) check(existsSync(fileURLToPath(new URL(`../${file}`, import.meta.url))), file);
check(RULE_IDS.length === 4, 'Four source records loaded with their pinned file hash');
console.log(`Edition: ${EDITION}`);
console.log(failures ? 'SETUP BLOCKED: ask the trainer to check the original pack and prepared Node.' : 'SETUP READY. No dependencies or model account are required.');
console.log('This check reads local files only. It does not certify the learner repair, a model, memory reset or hosted assessment.');
process.exitCode = failures ? 1 : 0;
