import { mkdir, readFile, writeFile } from 'node:fs/promises';
const directory = new URL('../local-data/', import.meta.url);
await mkdir(directory, { recursive: true, mode: 0o700 });
await writeFile(new URL('live-observations.json', directory), await readFile(new URL('./blank-observations.json', import.meta.url)), { flag: 'wx', mode: 0o600 });
console.log('Created an empty local-data/live-observations.json. No model observations exist; validation must fail until real collection is complete.');
