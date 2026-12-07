import { promptFor, LIVE_CASE_IDS } from './protocol.mjs';
import { sha256 } from '../grounding/src/approved-sources.mjs';
for (const configuration of ['A', 'B']) for (const caseId of LIVE_CASE_IDS) {
  const text = promptFor(configuration, caseId);
  console.log(JSON.stringify({ configuration, caseId, promptSha256: sha256(text), prompt: text }, null, 2));
}
