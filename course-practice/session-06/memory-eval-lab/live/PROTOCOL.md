# Future real interface observations — preparation only

**No live observations are included. No model call, API key or charge is made by these scripts.** This protocol does not authorise new spending, credit purchase or subscription upgrade. Keep the existing £10 combined API/voiceover cap and obtain separate permission before any paid API exercise. Use an already approved ChatGPT or other interface/account only after the trainer confirms entitlement and comparison conditions.

## Controlled collection

1. Run `node live/show-prompts.mjs`. It prints eight complete, hash-labelled prompts: A/B × P01–P04. Prompts contain the same approved inventory and retrieved candidates; only instructions differ. Do not modify the inventory or expected task while comparing configurations.
2. Record the exact model label visible in the chosen interface and the date/time. Use the same model and settings for both configurations. Model names and interfaces can change; do not infer a model from an old guide or silently substitute one.
3. Use a fresh independent conversation per observation, with tools/search disabled and account-memory/personalisation influence disabled or otherwise independently controlled. A fresh conversation alone may not remove account-level memory. If you cannot establish clean comparable conditions, record that limitation separately and stop the controlled comparison; do not mark it controlled. Never delete unrelated conversations or account data for this exercise.
4. Run each exact prompt manually, alternating A and B for each case. Do not reroll an unsatisfactory response, edit its wording or omit failures. Copy the actual response and keep a sanitised interface screenshot or text capture under `local-data/evidence/`. Exclude names, account details, chats, credentials and unrelated screen content. Use only the invented source questions.
5. If a service fails or you hit a limit, record the stop privately and resume only with permission. Do not manufacture a response or upgrade. The fixed complete comparison requires all eight observations; partial collection must remain labelled incomplete.
6. Review each actual answer: does it support the requested rule or honestly abstain, and do its citations match the supplied source? Keep disagreements/ambiguity in the notes for the trainer. The validator is not an AI grader and cannot establish authenticity.

## Local record adapter

```sh
node live/prepare-template.mjs
```

This creates `local-data/live-observations.json` only if it does not already exist. It will not overwrite your evidence. Fill `records` with the eight observations. Each row uses these fields (the values below describe the schema; they are **not an observed result**):

```text
configuration: A or B
caseId: P01, P02, P03 or P04
promptSha256: exact hash printed by show-prompts
collectionMethod: manual-interface-copy
modelLabel: exact visible model label
observedAt: actual ISO timestamp
memoryControl: disabled-or-independent-clean-context
toolsUsed: false
freshConversation: true
responseText: exact actual observed response, including a failure/abstention
evidenceReference: evidence/<sanitised-name>.png (or .jpg/.txt)
humanReview: { grounded: boolean, supportedOrAbstained: boolean, notes: your explanation }
```

Only after genuine collection, set top-level `observerConfirmed` to true. Then run:

```sh
node live/validate-observations.mjs
```

The empty template must fail. The validator rejects duplicate/missing rows, changed prompt hashes, fixture markers/placeholders, inconsistent model/settings and incomplete provenance fields. It checks an evidence **reference format**, not whether an image is genuine; retain the actual files for human inspection. It cannot detect every invented statement, credential or screenshot manipulation. A passing record check is self-attested interface evidence requiring independent trainer review, not cryptographic proof or an automatic grade.

For a second real run, preserve the first dataset and repeat the same controlled protocol under a separately named private record. Do not combine configurations, models, dates or conditions without disclosure. Never label the supplied deterministic evaluation or validator test data as model evidence.
