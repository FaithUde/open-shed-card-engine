# Source lineage and scope

The four six-field records in `data/approved-rules.json` are byte-for-value copies of `RULES` from the existing `open-shed-v1/mcp-lab/src/rules.mjs`. Their exact text, identifiers, guide/rules versions and upstream labels originate in `open-shed-v1/coach-lab/src/fixtures.mjs`; the MCP lab adds the already recorded source commit. `source-manifest.json` records the local source-file SHA-256 fingerprints used for this task and the approved JSON file's byte hash. No rule text has been invented or changed.

The upstream reference is `f20a5c15bfb2b1aa943f61f8b17bcbd27f185c40`, guide `open-shed-rules-guide-v1`, rules `merciless-baseline-v1`. These are concise independently authored teaching paraphrases, not commercial manual text or a complete registry. This task does not claim a new check of current upstream game code.

The Session 6 source guide asks learners to inspect approved information, verify citations, handle unknown questions and treat source instructions as untrusted. This lab implements only a narrow offline retrieval/grounding practice slice. The separate Coach lab contains synthetic in-memory preference/reset foundations; they are not imported here, and this lab makes no persistence or deletion claim.

The candidate records are local fixtures representing retrieval results. They are deliberately reorderable and may be stale or tampered. The fixed approval inventory is the trusted teaching reference; it is not an untrusted candidate that can approve itself. An answer is the exact admitted passage with a source-bound citation. No generated free-text answer, embedding lookup, model RAG pipeline or general prompt-injection detector is implemented.

The learner edits one function. Tests and helper modules remain unchanged. No game implementation, artwork, account data, real player state, trainer solution or application source is included in the learner ZIP. The `_trainer` directory is private operator material and is explicitly excluded by the packaging allowlist.
