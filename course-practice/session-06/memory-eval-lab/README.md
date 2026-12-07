# Open Shed Sessions 6 and 12: durable memory and honest evaluation

Edition `open-shed-memory-eval-v2`. This dependency-free local extension provides real scoped SQLite persistence and a scored repeated comparison with eight distinct public inputs and eight separate trainer-held-out inputs. Version 2 adds two cases to each split and a deliberately failing reporting practice helper; the original v1 archive remains a separate historical artifact.

It does not call a model. The two evaluation configurations are explicitly scripted selectors; their output is actual executed code, not fabricated report rows. A separate manual-interface protocol prepares **future** genuine model observations. That template starts empty, and cannot pass validation as completed evidence.

## Prepare

Extract the learner ZIP into a new folder, open a terminal there and use the trainer-prepared **Node 22.14.0**. No npm or pnpm install is needed. Original approved rule records and source checks are included.

```sh
node --version
node scripts/check-setup.mjs
node --test "test/*.test.mjs"
```

Expect `v22.14.0`, `SETUP READY`, then **16/16 core tests passed**, none skipped. Node 22.14.0 prints a SQLite `ExperimentalWarning`; the observed pinned runtime supports this lab, and the warning is not a failing result. Do not hide other errors or change assertions to produce green output. macOS is the authoring/rehearsal platform; Windows requires a separate trainer check.

Session 12 additionally runs `node --test practice/report-verdict.test.mjs`: the unchanged starter intentionally has **1 pass/5 failures**. Repair only `practice/report-verdict.mjs`, then require **6/6 practice and 16/16 core**. Session 6 need not repair this separate reporting task. The real evaluator is already strict and is not replaced by the practice helper.

## Choose your session

- [Session 6: consent, durable scope, expiry and forget](S6-LEARNER.md).
- [Session 12: public comparison, held-out review and interpretation](S12-LEARNER.md).
- [Future genuine live-model collection](live/PROTOCOL.md): preparation only, no calls or observations supplied.
- [Source and trust boundaries](SOURCE-NOTES.md).

Tests write invented temporary databases below `output/`; the memory CLI stores its database under `local-data/memory/`; comparison commands create new reports under `local-data/evaluation/`. These are generated local data, excluded from the learner archive. Do not upload the database, private evidence or unsanitised paths.

SQLite changes are real. `forget` deletes only the named synthetic actor/purpose's memory, consent and audit rows, then requires new consent. It is not a claim of forensic erasure from disk backups, earlier screenshots, another process's returned copies, or account-wide model memory. Memory access is scoped by trusted local labels, **not authenticated user identity**. Never expose this as a multi-user service.

This package adds no Hub assignment, grade, live Coach connection, Git commit, upstream contribution or deployment. Keep test evidence, academic assessment and product acceptance separate. Videos are deferred; a beginner/trainer rehearsal and any separately approved live comparison remain necessary.
