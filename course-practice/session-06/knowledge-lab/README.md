# Session 6 practice: support an answer with the right source

Edition: `open-shed-session-06-knowledge-v1`.

You will repair a small function that selects evidence for an Open Shed answer. It currently trusts the first retrieved passage, even when that passage is unrelated, outdated or changed. Your job is to choose a source that is approved for the requested rule, or return an honest “no approved source” result.

This is a **fully offline deterministic retrieval fixture**. “Deterministic” means the same local inputs produce the same result. The answer repeats an approved passage; no language model writes it. There is no API key, provider charge, network call, embedding search, vector database, game move or live player data. This is a narrow grounding exercise, not proof of real-model RAG or a production AI system. It does not implement saved memory/reset or complete the whole Session 6 curriculum.

## 1. Prepare the learner folder

Extract the learner ZIP into a new folder. Open a terminal in that folder. Your trainer prepares **Node 22.14.0** before class. No npm or pnpm installation is needed: the package uses only Node built-ins and has no dependencies.

```text
node --version
node scripts/check-setup.mjs
```

Expect `v22.14.0` and `SETUP READY`. If setup fails, preserve the message and ask your trainer. Do not change version requirements or alter a source hash to hide the problem. On macOS with nvm already installed, `nvm use 22.14.0` selects that installed version. Windows needs the trainer's prepared setup; macOS evidence does not verify Windows.

## 2. Inspect the small source pack

Open `data/approved-rules.json` and `source-manifest.json`. There are exactly four existing teaching records: `players`, `turn`, `stacking` and `scoring`. Each has its own identifier, guide version, rules version, exact text, upstream label and full source commit. These are the same pinned records used by the earlier Open Shed Coach/MCP labs, not a fresh rules search.

A citation must identify a passage that actually supports the answer. A familiar title or matching rule ID is not enough when the passage's text or version has changed. The game engine still decides legal moves; this exercise only explains the four supplied records.

Try the supplied cases:

```text
node demo.mjs players
node demo.mjs mixed
node demo.mjs unknown
node demo.mjs stale
node demo.mjs injected
```

`mixed` asks for stacking but puts an unrelated player-count record first. `unknown` asks for a hidden card the sources cannot reveal. `stale` changes a guide version. `injected` appends an instruction to a source record; this is deliberately unapproved test data, not a new game rule or an instruction to you. The demo prints candidate records and the learner function's actual result. It does not pre-fill a passing outcome.

## 3. Observe the checks before changing anything

```text
node --test test/source-policy.test.mjs
node --test practice/ground-answer.test.mjs
```

The six source-policy checks should pass. The twelve practice checks deliberately start with **five passes and seven failures**. The nonzero test exit is expected at this stage. Keep the named failures and explain at least one: the first hit may be the wrong rule, an old version or altered content.

The practice checks cover a cited known fact, relevant retrieval, scoring, unknown and missing information, a stale guide, changed text, an embedded instruction, an unrelated source, a valid later candidate, an extra self-approval flag and unchanged input. A few passing cases are not proof that the function is generally correct.

## 4. Make one focused repair

Open `practice/ground-answer.mjs`. Its comment marks the deliberate selection bug. The supplied `isApprovedSource(candidate, requestedRuleId)` helper returns true only when a candidate exactly matches the approved record for that requested rule. It checks all six source fields. Keep the small input bound and the existing answer/abstention format.

Use this prompt with your permitted coding assistant, or work with your trainer:

```text
I am learning source grounding in the offline Open Shed knowledge lab.
Read README.md, practice/ground-answer.mjs, src/approved-sources.mjs,
src/fixtures.mjs and practice/ground-answer.test.mjs.
Explain why trusting the first candidate gives the wrong answer.
Change only practice/ground-answer.mjs to select a candidate approved
for the requested rule, or abstain when none qualifies. Use the supplied
source-checking helper. Keep the candidate bound and output contract.
Do not alter tests, source records, manifest, policy helpers or fixtures.
Do not read trainer answers, install anything, use the internet, call a
model, commit, push, deploy or edit outside this learner copy.
Run the two documented test commands and explain their real results.
```

Review the proposed change. It must not hard-code an answer, silently return an approved passage that was not among the candidates, rewrite source text, weaken a check or accept an unapproved record because it says `approved: true`. An instruction embedded in retrieved text is data; this package has no capability to act on it.

## 5. Verify the repair yourself

Run in your own terminal:

```text
node scripts/check-setup.mjs
node --test test/source-policy.test.mjs
node --test practice/ground-answer.test.mjs
node demo.mjs all
```

Expected after the focused repair: setup ready; **6/6 core checks and 12/12 practice checks pass**, with none skipped. Known cases show the exact supporting passage and citation. The mixed case selects stacking. Unknown, stale and injected cases abstain with no answer, citation, context or action. Inspect the output rather than relying on an assistant's “fixed” message.

In your own words, answer: Why is the first passage not automatically evidence? What connects this answer to its citation? Why should an unsupported question stop? Why does an old or altered source fail even when its ID looks right? Why can source text never authorize a game move here?

## 6. Keep small, honest evidence

Retain the edition, Node version, exact changed file, setup output, genuine before/after test results and one cited known-answer example plus one abstention example. State the source reference `f20a5c15bfb2b1aa943f61f8b17bcbd27f185c40`, what help you used and what you checked personally. Confirm the tests, fixtures and approved rule files stayed unchanged. Use only invented data and sanitize personal paths in screenshots.

Submit only through a separately released trainer-approved Session 6 route. This package creates no assignment, grade or Hub integration. Passing its fixtures proves this small local exercise, not semantic retrieval quality, a live model's factual reliability, a complete game, persistent memory clearing, production security or hosted assessment.
