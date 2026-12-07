import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, statSync, symlinkSync, existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openMemory } from '../src/memory.mjs';
const output = fileURLToPath(new URL('../output/memory-tests/', import.meta.url)); mkdirSync(output, { recursive: true });
const folder = () => mkdtempSync(path.join(output, 'case-'));
const A = { actor: 'learner-a', purpose: 'coach' }, B = { actor: 'learner-b', purpose: 'coach' }, other = { actor: 'learner-a', purpose: 'evaluation' };
const preference = { style: 'short', focusRule: 'turn' };
test('no memory is saved without explicit scoped consent', () => {
  const m = openMemory({ directory: folder() });
  try { assert.throws(() => m.save(A, preference), /consent/); assert.throws(() => m.grantConsent(A, { allow: false }), /consent/); assert.equal(m.context(A).preference, null); }
  finally { m.close(); }
});
test('actor and purpose isolate memory; only bounded preference fields can be stored', () => {
  const m = openMemory({ directory: folder() });
  try {
    m.grantConsent(A, { allow: true }); m.save(A, preference);
    assert.deepEqual(m.context(A).preference, preference); assert.equal(m.context(B).preference, null); assert.equal(m.context(other).preference, null);
    assert.throws(() => m.save(A, { ...preference, secret: 'not-accepted' }), /preference/);
    assert.throws(() => m.context({ actor: 'real-person', purpose: 'coach' }), /synthetic/);
    assert.throws(() => m.save(A, preference, { ttlMs: 86400001 }), /TTL/);
  } finally { m.close(); }
});
test('memory and consent expiry are enforced, including shortening consent', () => {
  let now = 1000; const m = openMemory({ directory: folder(), clock: () => now });
  try {
    m.grantConsent(A, { allow: true, ttlMs: 100 }); m.save(A, preference, { ttlMs: 1000 });
    assert.equal(m.context(A).expiresAt, 1100); now = 1050; m.grantConsent(A, { allow: true, ttlMs: 10 });
    assert.equal(m.context(A).expiresAt, 1060); now = 1060;
    assert.equal(m.context(A).preference, null); assert.deepEqual(m.inspect(A), { consents: 0, memories: 0, auditEvents: 0 });
    assert.throws(() => m.save(A, preference), /consent/);
  } finally { m.close(); }
});
test('short real wall-clock TTL expires without a simulated clock', async () => {
  const m = openMemory({ directory: folder() });
  try { m.grantConsent(A, { allow: true }); m.save(A, preference, { ttlMs: 10 }); await new Promise((resolve) => setTimeout(resolve, 30)); assert.equal(m.context(A).preference, null); }
  finally { m.close(); }
});
test('forget atomically removes one scope value/consent/audit but preserves another actor', () => {
  const m = openMemory({ directory: folder() });
  try {
    for (const scope of [A, B]) { m.grantConsent(scope, { allow: true }); m.save(scope, preference); }
    const oldContext = m.context(A); m.forget(A);
    assert.equal(m.context(A).preference, null); assert.deepEqual(m.inspect(A), { consents: 0, memories: 0, auditEvents: 0 });
    assert.deepEqual(m.context(B).preference, preference); assert.throws(() => m.save(A, preference), /consent/);
    assert.deepEqual(oldContext.preference, preference, 'Already returned caller copies cannot be remotely erased.');
  } finally { m.close(); }
});
test('a new Node process sees saved memory, then forget survives another process restart', () => {
  const directory = folder(), m = openMemory({ directory }); m.grantConsent(A, { allow: true }); m.save(A, preference); m.close();
  const env = Object.fromEntries(['PATH', 'HOME', 'TMPDIR'].filter((key) => process.env[key]).map((key) => [key, process.env[key]]));
  const read = () => {
    const code = `import {openMemory} from ${JSON.stringify(new URL('../src/memory.mjs', import.meta.url).href)}; const m=openMemory({directory:${JSON.stringify(directory)}}); console.log(JSON.stringify(m.context(${JSON.stringify(A)}))); m.close();`;
    const child = spawnSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8', env, timeout: 5000 });
    assert.equal(child.status, 0); return JSON.parse(child.stdout);
  };
  assert.deepEqual(read().preference, preference);
  const next = openMemory({ directory }); next.forget(A); next.close(); assert.equal(read().preference, null);
});
test('database permissions are local-owner only and linked storage is refused', () => {
  const directory = folder(), m = openMemory({ directory }); m.close();
  if (process.platform !== 'win32') { assert.equal(statSync(directory).mode & 0o777, 0o700); assert.equal(statSync(path.join(directory, 'memory.sqlite')).mode & 0o777, 0o600); }
  const linked = folder(), target = path.join(folder(), 'not-created.sqlite'); symlinkSync(target, path.join(linked, 'memory.sqlite'));
  assert.throws(() => openMemory({ directory: linked }), /linked/); assert.equal(existsSync(target), false);
});
test('an unrelated existing SQLite file is refused without changing its bytes', () => {
  const directory = folder(), file = path.join(directory, 'memory.sqlite'), db = new DatabaseSync(file);
  db.exec('CREATE TABLE unrelated(id INTEGER)'); db.close(); const before = readFileSync(file);
  assert.throws(() => openMemory({ directory }), /identity/); assert.deepEqual(readFileSync(file), before);
});
