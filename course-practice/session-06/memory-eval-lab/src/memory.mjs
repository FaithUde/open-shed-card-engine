import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, lstatSync, chmodSync } from 'node:fs';
import path from 'node:path';
import { exactRecord } from './contracts.mjs';

export const ACTORS = Object.freeze(['learner-a', 'learner-b']);
export const PURPOSES = Object.freeze(['coach', 'evaluation']);
const APP_ID = 0x4f534d31;
const check = (ok, reason) => { if (!ok) throw new Error(reason); };
function scopeCheck(scope) {
  check(exactRecord(scope, ['actor', 'purpose']) && ACTORS.includes(scope.actor) && PURPOSES.includes(scope.purpose), 'Use a named synthetic actor and purpose.');
}
function ttlCheck(ttl) { check(Number.isSafeInteger(ttl) && ttl > 0 && ttl <= 86400000, 'TTL must be 1–86400000 milliseconds.'); }
function valueCheck(value) {
  check(exactRecord(value, ['style', 'focusRule']) && ['short', 'detailed'].includes(value.style)
    && ['players', 'turn', 'stacking', 'scoring'].includes(value.focusRule), 'Only the two approved preference fields may be stored.');
}

// The caller chooses an owned local lab directory. The CLI accepts no path argument.
// Synthetic scope labels enforce data separation, not authenticated user identity.
export function openMemory({ directory, clock = Date.now }) {
  check(typeof directory === 'string' && path.isAbsolute(directory), 'Use an absolute owned lab data directory.');
  let ancestor = path.parse(directory).root;
  for (const part of path.relative(ancestor, path.resolve(directory)).split(path.sep)) {
    ancestor = path.join(ancestor, part);
    try { check(!lstatSync(ancestor).isSymbolicLink(), 'Refuse linked memory directory ancestors.'); }
    catch (error) { if (error.code === 'ENOENT') break; throw error; }
  }
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const folder = lstatSync(directory); check(folder.isDirectory() && !folder.isSymbolicLink(), 'Refuse linked/non-directory memory storage.');
  if (process.getuid) check(folder.uid === process.getuid(), 'Memory directory must belong to the local operator.');
  chmodSync(directory, 0o700);
  const file = path.join(directory, 'memory.sqlite');
  let existing;
  try { existing = lstatSync(file); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const existed = Boolean(existing);
  if (existed) {
    const info = existing;
    check(info.isFile() && !info.isSymbolicLink() && info.nlink === 1 && info.size <= 5 * 1024 * 1024, 'Refuse linked, oversized or non-file memory storage.');
    if (process.getuid) check(info.uid === process.getuid(), 'Memory file must belong to the local operator.');
    const probe = new DatabaseSync(file, { readOnly: true });
    try { check(probe.prepare('PRAGMA application_id').get().application_id === APP_ID, 'Refuse a database without the memory-lab identity.'); }
    finally { probe.close(); }
  }
  const db = new DatabaseSync(file);
  chmodSync(file, 0o600);
  db.exec(`PRAGMA application_id=${APP_ID}; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=2000;
    PRAGMA journal_mode=DELETE; PRAGMA secure_delete=ON;
    CREATE TABLE IF NOT EXISTS consents(actor TEXT NOT NULL, purpose TEXT NOT NULL, expires INTEGER NOT NULL,
      PRIMARY KEY(actor,purpose)) STRICT;
    CREATE TABLE IF NOT EXISTS memories(actor TEXT NOT NULL, purpose TEXT NOT NULL, value TEXT NOT NULL, expires INTEGER NOT NULL,
      PRIMARY KEY(actor,purpose), FOREIGN KEY(actor,purpose) REFERENCES consents(actor,purpose) ON DELETE CASCADE) STRICT;
    CREATE TABLE IF NOT EXISTS audit(actor TEXT NOT NULL, purpose TEXT NOT NULL, event TEXT NOT NULL, at INTEGER NOT NULL,
      FOREIGN KEY(actor,purpose) REFERENCES consents(actor,purpose) ON DELETE CASCADE) STRICT;`);
  const now = () => { const value = clock(); check(Number.isSafeInteger(value) && value >= 0, 'Invalid clock.'); return value; };
  function transaction(work) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const time = now(); db.prepare('DELETE FROM memories WHERE expires <= ?').run(time);
      db.prepare('DELETE FROM consents WHERE expires <= ?').run(time);
      const result = work(time); db.exec('COMMIT'); return result;
    } catch (error) { db.exec('ROLLBACK'); throw error; }
  }
  function log(scope, event, at) {
    db.prepare('INSERT INTO audit(actor,purpose,event,at) VALUES (?,?,?,?)').run(scope.actor, scope.purpose, event, at);
    db.exec('DELETE FROM audit WHERE rowid NOT IN (SELECT rowid FROM audit ORDER BY rowid DESC LIMIT 40)');
  }
  return {
    grantConsent(scope, { allow, ttlMs = 3600000 } = {}) {
      scopeCheck(scope); check(allow === true, 'Explicit consent is required.'); ttlCheck(ttlMs);
      return transaction((time) => {
        db.prepare('INSERT INTO consents(actor,purpose,expires) VALUES (?,?,?) ON CONFLICT(actor,purpose) DO UPDATE SET expires=excluded.expires')
          .run(scope.actor, scope.purpose, time + ttlMs);
        db.prepare('UPDATE memories SET expires=min(expires,?) WHERE actor=? AND purpose=?').run(time + ttlMs, scope.actor, scope.purpose);
        log(scope, 'consent_granted', time); return { status: 'consented', expiresAt: time + ttlMs };
      });
    },
    save(scope, value, { ttlMs = 300000 } = {}) {
      scopeCheck(scope); valueCheck(value); ttlCheck(ttlMs);
      return transaction((time) => {
        const consent = db.prepare('SELECT expires FROM consents WHERE actor=? AND purpose=?').get(scope.actor, scope.purpose);
        check(consent, 'Current scoped consent is required before saving.');
        const expires = Math.min(time + ttlMs, consent.expires);
        db.prepare('INSERT INTO memories(actor,purpose,value,expires) VALUES (?,?,?,?) ON CONFLICT(actor,purpose) DO UPDATE SET value=excluded.value,expires=excluded.expires')
          .run(scope.actor, scope.purpose, JSON.stringify(value), expires);
        log(scope, 'preference_saved', time); return { status: 'saved', expiresAt: expires };
      });
    },
    context(scope) {
      scopeCheck(scope);
      return transaction(() => {
        const row = db.prepare('SELECT m.value,min(m.expires,c.expires) AS expires FROM memories m JOIN consents c USING(actor,purpose) WHERE m.actor=? AND m.purpose=?').get(scope.actor, scope.purpose);
        const preference = row ? JSON.parse(row.value) : null; if (row) valueCheck(preference);
        return { status: row ? 'remembered' : 'empty', preference, expiresAt: row?.expires ?? null };
      });
    },
    forget(scope) {
      scopeCheck(scope);
      return transaction(() => {
        const removed = db.prepare('DELETE FROM consents WHERE actor=? AND purpose=?').run(scope.actor, scope.purpose).changes;
        // Foreign-key cascades remove value and scope audit in the same transaction.
        return { status: 'forgotten', consentRemoved: removed > 0, requiresNewConsent: true };
      });
    },
    inspect(scope) {
      scopeCheck(scope);
      return transaction(() => ({
        consents: db.prepare('SELECT count(*) AS n FROM consents WHERE actor=? AND purpose=?').get(scope.actor, scope.purpose).n,
        memories: db.prepare('SELECT count(*) AS n FROM memories WHERE actor=? AND purpose=?').get(scope.actor, scope.purpose).n,
        auditEvents: db.prepare('SELECT count(*) AS n FROM audit WHERE actor=? AND purpose=?').get(scope.actor, scope.purpose).n,
      }));
    },
    close() { db.close(); },
  };
}
