import { groundAnswer } from './practice/ground-answer.mjs';
import { cases } from './src/fixtures.mjs';
import { EDITION, MODE } from './src/approved-sources.mjs';

if (process.versions.node !== '22.14.0') throw new Error('Use the trainer-prepared Node 22.14.0. No installation is performed.');
const [name = 'all', ...extra] = process.argv.slice(2);
const selected = cases().filter((entry) => name === 'all' || entry.id === name);
if (extra.length || !selected.length) throw new Error('Use: node demo.mjs [all|players|mixed|scoring|unknown|stale|injected]');
console.log(JSON.stringify({ edition: EDITION, mode: MODE, modelCalled: false, gameActionsAvailable: false,
  note: 'Results come from the learner selector. The starter deliberately trusts the first candidate; inspect results before calling them grounded.',
  observations: selected.map(({ id, ruleId, question, candidates }) => ({ id, question, requestedRuleId: ruleId,
    candidates, result: groundAnswer(ruleId, candidates) })) }, null, 2));
