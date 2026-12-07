import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { runEvaluation } from './src/evaluate.mjs';
if (process.versions.node !== '22.14.0') throw Error('Use Node 22.14.0.');
if (process.argv.length !== 2) throw Error('This command uses the fixed public dataset and three repeats.');
const dataset = JSON.parse(await readFile(new URL('./data/public-cases.json', import.meta.url), 'utf8'));
const report = runEvaluation(dataset);
const directory = new URL('./local-data/evaluation/', import.meta.url); await mkdir(directory, { recursive: true, mode: 0o700 });
const target = new URL(`public-${randomUUID()}.json`, directory);
await writeFile(target, JSON.stringify(report, null, 2), { mode: 0o600, flag: 'wx' });
console.log(JSON.stringify({ mode: report.mode, liveModelEvidence: false, report: fileURLToPath(target), planned: report.planned,
  observed: report.observed, summaries: report.summaries }, null, 2));
