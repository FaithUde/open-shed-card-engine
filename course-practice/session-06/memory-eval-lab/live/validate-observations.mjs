import { readFile } from 'node:fs/promises';
import { validateObservations } from './protocol.mjs';
if (process.argv.length !== 2) throw Error('This validator reads only local-data/live-observations.json.');
const document = JSON.parse(await readFile(new URL('../local-data/live-observations.json', import.meta.url), 'utf8'));
console.log(JSON.stringify(validateObservations(document), null, 2));
