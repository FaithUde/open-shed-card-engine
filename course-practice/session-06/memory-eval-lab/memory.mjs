import { fileURLToPath } from 'node:url';
import { openMemory } from './src/memory.mjs';
import { RULES, answerFrom } from './grounding/src/approved-sources.mjs';
if (process.versions.node !== '22.14.0') throw Error('Use Node 22.14.0.');
const [action, actor, purpose, style, focusRule, ttl, ...extra] = process.argv.slice(2);
if (extra.length || !['consent', 'remember', 'show', 'forget', 'inspect', 'answer'].includes(action))
  throw Error('Use: node memory.mjs consent|show|forget|inspect|answer ACTOR PURPOSE, or remember ACTOR PURPOSE short|detailed RULE [TTL_MS].');
if (action !== 'remember' && (style || focusRule || ttl)) throw Error('This command accepts only actor and purpose.');
const scope = { actor, purpose };
const memory = openMemory({ directory: fileURLToPath(new URL('./local-data/memory', import.meta.url)) });
try {
  let result;
  if (action === 'consent') result = memory.grantConsent(scope, { allow: true });
  if (action === 'remember') result = memory.save(scope, { style, focusRule }, { ttlMs: ttl === undefined ? 300000 : Number(ttl) });
  if (action === 'show') result = memory.context(scope);
  if (action === 'forget') result = memory.forget(scope);
  if (action === 'inspect') result = memory.inspect(scope);
  if (action === 'answer') {
    const remembered = memory.context(scope), preference = remembered.preference;
    const rule = RULES[preference?.focusRule ?? 'players'];
    result = { mode: 'deterministic_local_answer', modelCalled: false, memoryApplied: preference !== null,
      style: preference?.style ?? 'short', result: answerFrom(rule) };
  }
  console.log(JSON.stringify(result, null, 2));
} finally { memory.close(); }
