import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const root = new URL('../', import.meta.url);
const required = ['README.md', 'package.json', 'src/coach.mjs', 'src/fixtures.mjs', 'src/provider.mjs', 'test/contracts.test.mjs'];
const missing = required.filter((name) => !existsSync(new URL(name, root)));
const ready = process.versions.node === '22.14.0' && missing.length === 0;
console.log(JSON.stringify({ mode: 'offline_setup_check', ready, node: process.versions.node,
  expectedNode: '22.14.0', requiredFilesPresent: missing.length === 0, missing,
  dependencies: 'none; no install', root: fileURLToPath(root),
  scope: 'Checks runtime/files only; not accounts, model access, CI, Hub access or learner understanding.' }, null, 2));
if (!ready) process.exitCode = 1;
