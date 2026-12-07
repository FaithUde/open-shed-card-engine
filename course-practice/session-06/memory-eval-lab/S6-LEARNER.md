# Session 6 — remember only with consent, then really forget

Goal: distinguish temporary context from data that survives program restart, and explain the exact scope of a deletion. Use only `learner-a` / `learner-b`, purpose `coach` / `evaluation`, style `short` / `detailed`, and one of the four rule identifiers.

## 1. Observe a genuine refusal

Run this before giving consent in a fresh learner copy:

```sh
node memory.mjs remember learner-a coach detailed stacking
```

Expect a nonzero exit saying current scoped consent is required. Keep the actual failure. The command must not quietly save the preference.

## 2. Give explicit, limited consent and store one preference

```sh
node memory.mjs consent learner-a coach
node memory.mjs remember learner-a coach detailed stacking
node memory.mjs show learner-a coach
node memory.mjs answer learner-a coach
```

The first command is the explicit local consent action; its default lifetime is one hour. A saved preference defaults to five minutes and cannot outlive consent. `show` returns the stored style/focus and expiry. `answer` reads that stored focus and returns the exact approved stacking passage/citation with `memoryApplied: true`, not generated model prose. Style is disclosed metadata; the source wording is never rewritten.

Every command above starts a **new Node process**. The saved value is read from the real database at `local-data/memory/memory.sqlite`, not a JavaScript variable retained by the previous command.

## 3. Check both boundaries

```sh
node memory.mjs show learner-b coach
node memory.mjs show learner-a evaluation
```

Both should be empty. A different actor or purpose must not inherit consent or memory. These labels model scope only; a local person who controls the code can select a label. There is no production identity service.

## 4. Observe expiry

```sh
node memory.mjs remember learner-a coach short turn 1000
```

This saves a one-second memory lifetime. Wait at least two seconds, then run:

```sh
node memory.mjs show learner-a coach
```

Expect an empty preference. Expiry is enforced whenever the store is used; expired rows are purged by a successful transaction. No background cleanup daemon is claimed. The tests include both a real short wall-clock expiry and controlled-clock boundary cases, including shortened/expired consent.

## 5. Forget the scope and verify after another restart

```sh
node memory.mjs remember learner-a coach detailed scoring
node memory.mjs forget learner-a coach
node memory.mjs show learner-a coach
node memory.mjs inspect learner-a coach
node memory.mjs answer learner-a coach
```

Expect `forgotten`; empty memory; **zero consent, memory and audit rows** for that scope; then `memoryApplied: false`. The answer falls back to the fixed players source instead of using the forgotten scoring preference. Saving again must fail until you run the explicit consent command again. Another actor's separately consented memory is preserved.

`forget` uses a real SQLite transaction and foreign-key deletion, with secure-delete enabled and restrictive local file permissions. This is logical deletion in this database, not a guarantee that backups, filesystem history or previously returned objects vanish. The tests deliberately show that an old caller-owned copy can still exist: do not confuse clearing current memory with erasing every historical copy.

## 6. Explain and retain evidence

Rerun `node --test "test/*.test.mjs"`; this v2 package has 16 passing core tests. Identify the separate-process persistence test, scope isolation test and post-forget restart check. Record the commands, actual refusal/expiry/deletion results, edition and Node version; do not submit the database itself. The intentionally failing `practice/report-verdict.test.mjs` belongs to Session 12 and is not a Session 6 memory repair.

Draw a small lifecycle: no consent → explicit consent → bounded save → fresh-process read → expiry/forget → empty context. Explain what is scoped, which data fields are allowed, what remains outside the deletion claim, and why a preference cannot authorise a game move. If assigned a code task, add one focused assertion in your own test file while preserving all supplied guards and tests; obtain the trainer's approved submission route separately.
