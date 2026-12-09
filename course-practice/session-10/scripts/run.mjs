import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const sourceFiles = ['.nvmrc', '.gitignore', 'README.md', 'package.json', 'package-lock.json', 'cucumber.mjs',
  'features/coach.feature', 'fixture/server.mjs', 'fixture/index.html', 'fixture/app.js', 'fixture/styles.css',
  'src/safety.mjs', 'src/world.mjs', 'src/hooks.mjs', 'src/steps.mjs', 'scripts/run.mjs',
  'core/contracts.mjs', 'core/fixtures.mjs', 'core/tools.mjs', 'core/coach.mjs', 'core/provider.mjs'];
export const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
export async function fingerprints() {
  return Object.fromEntries(await Promise.all(sourceFiles.map(async (file) => [file, sha256(await readFile(path.join(root, file)))])));
}
export async function runSuite({ label = 'learner', featureText, headed = false } = {}) {
  if (process.versions.node !== '22.14.0') throw Error('Use the pinned Node 22.14.0 (.nvmrc) before running this lab.');
  if (!/^[a-z-]+$/.test(label)) throw Error('Use a fixed report label.');
  const stamp = new Date().toISOString().replaceAll(':', '-');
  const dir = path.join(root, 'output/playwright', `${stamp}-${label}-${randomBytes(3).toString('hex')}`);
  await mkdir(dir, { recursive: true });
  let feature = path.join(root, 'features/coach.feature');
  if (featureText !== undefined) { feature = path.join(dir, 'deliberately-broken.feature'); await writeFile(feature, featureText); }
  const hashes = await fingerprints();
  await writeFile(path.join(dir, 'source-sha256.json'), JSON.stringify(hashes, null, 2));
  const args = [path.join(root, 'node_modules/@cucumber/cucumber/bin/cucumber.js'),
    '--config', 'cucumber.mjs', path.relative(root, feature),
    '--format', `json:${path.join(dir, 'cucumber.json')}`, '--format', `html:${path.join(dir, 'cucumber.html')}`];
  // No API keys or user-provided BASE_URL pass through to the test child.
  const env = Object.fromEntries(['PATH', 'HOME', 'TMPDIR', 'DISPLAY', 'XAUTHORITY'].filter((key) => process.env[key]).map((key) => [key, process.env[key]]));
  Object.assign(env, { LAB_REPORT_DIR: dir, LAB_HEADED: headed ? '1' : '0', FORCE_COLOR: '0', CUCUMBER_PUBLISH_QUIET: 'true' });
  const child = spawn(process.execPath, args, { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let stdout = '', stderr = '', timedOut = false;
  child.stdout.on('data', (bytes) => { stdout += bytes; process.stdout.write(bytes); });
  child.stderr.on('data', (bytes) => { stderr += bytes; process.stderr.write(bytes); });
  const timer = setTimeout(() => { timedOut = true; child.kill('SIGTERM'); }, 90000);
  const result = await new Promise((resolve, reject) => { child.once('error', reject); child.once('close', (code, signal) => resolve({ code, signal })); }).finally(() => clearTimeout(timer));
  await writeFile(path.join(dir, 'stdout.txt'), stdout);
  await writeFile(path.join(dir, 'stderr.txt'), stderr);
  const report = { label, startedAt: stamp, node: process.versions.node, exitCode: result.code, signal: result.signal, timedOut,
    mode: 'loopback-only-scripted-fixture', featureSha256: sha256(await readFile(feature)), sourceHashes: hashes };
  await writeFile(path.join(dir, 'run.json'), JSON.stringify(report, null, 2));
  console.log(`Reports: ${dir}`);
  return { ...report, dir };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.slice(2).some((arg) => arg !== '--headed')) throw Error('Only --headed is supported; there is no external URL option.');
  const result = await runSuite({ headed: process.argv.includes('--headed') });
  process.exitCode = result.exitCode ?? 1;
}
