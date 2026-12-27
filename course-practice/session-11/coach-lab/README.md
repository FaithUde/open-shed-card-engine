# Open Shed offline practice Coach

This is a working, dependency-free learning scaffold using **scripted provider responses**. It contains no language model, API credential, internet request, real player information, move-execution function or deployment. The supplied code runs locally; it is not a finished hosted AI Coach or completion of every course session.

Use Node **22.14.0**. The commands below use Node directly, so no npm/pnpm installation is needed. Do not run `npm install`, `npm ci` or `pnpm install`. Open a terminal in your extracted `coach-lab` folder. Keep quoted paths if the folder name contains spaces. Your trainer prepares Node and editor access separately.

```text
node --version
node scripts/check-setup.mjs
node --test test/*.test.mjs
node scripts/session.mjs 3
```

Expected: the setup check reports `ready: true`; the supplied core suite reports **49 passing tests, zero failed and zero skipped**; Session 3 prints actual local observations for a valid answer, one corrected malformed output and exhausted attempts. The pinned Node version also accepts the quoted glob `node --test "test/*.test.mjs"`; do not substitute the directory alone as a test argument. A failing setup check is a support request, not permission to change the version pin or install random packages.

The separate practice command deliberately fails before your change. Do not confuse its expected failure with a broken core suite.

## What you are building on

The existing Open Shed game is referenced at commit `f20a5c15bfb2b1aa943f61f8b17bcbd27f185c40`, rules version `merciless-baseline-v1`. Its server computes `legalActions.playableCardIds`. Its `GameView` also contains player names, a join code and the viewer's private hand. A client-visible view is therefore not automatically appropriate model input.

This lab accepts only named invented fixtures. Its context includes the question, rules version, revision, permitted synthetic card IDs and approved source excerpts. It contains **no hand, opponent cards, names, table code, chat or draw order**. The red-turn fixture permits `practice-red-3`; the blue-turn fixture permits `practice-blue-9`; the no-card fixture permits neither. These are small teaching projections matching the upstream field meanings, not a reproduction of the engine or every game rule.

The flow is:

```text
named synthetic question and view
  → scripted provider decision
  → strict shape check
  → allowlisted rule lookup and exact version/content check
  → supported explanation, synthetic suggestion, ask or stop
```

A separate approval fixture can record a local confirmation of an exact synthetic suggestion. It never sends a command to the game and never plays a card. The human decisions in automated tests are scripted test inputs, not evidence that a real learner inspected the proposal.

## First walkthrough: observe, inspect, change, verify

1. Run the setup and core tests above. Keep your actual output and Node version.
2. Open `src/contracts.mjs`. A decision has exactly `kind`, `ruleId` and `cardId`. An extra `execute` or `approved` property is rejected. Shape validation is separate from checking whether the requested rule or card is permitted.
3. Run `node scripts/session.mjs 3`. Inspect `attempts`, `toolCalls`, the source citation and stop reason. Every row says `offline_scripted_fixture`; no row is a model result.
4. Run `node scripts/session.mjs 6`. Check the grounding and source-rejection cases. The tiny memory fixture stores only `short` or `detailed` for an opaque synthetic learner handle. Clearing removes both the saved value and the cached context. Process exit loses all memory; this does not prove durable deletion in a database.
5. Run `node scripts/session.mjs 7`. Compare missing approval, confirmed suggestion, repeated confirmation and stale state. Notice that one local receipt exists and `executedMoves` remains zero. The test also compares before/after view state; an empty action counter by itself would be weak evidence.
6. Complete the focused citation exercise below, review your change and run both the practice tests and core tests yourself.
7. Record the command, date, source edition, actual result, your change and your explanation. Use the trainer-approved private evidence route; this package adds no Hub upload field, grade or GitHub workflow.

## Your focused citation exercise

Open `practice/citation-check.mjs` and `practice/citation-check.test.mjs`. The helper currently checks the rule identifier but ignores the guide version. The core Coach uses its own strict source checker, so this deliberate exercise bug does not weaken the supplied runtime.

```text
node --test practice/citation-check.test.mjs
```

Expected before your change: **three tests; two pass; one fails**. The failing case uses the same rule from an unapproved guide version. Keep that real failure.

Ask Codex or Claude:

```text
Read README.md and the two practice/citation-check files.
Explain why the version-mismatch test fails. Change only
practice/citation-check.mjs so a citation matches only when both
ruleId and guideVersion match the approved object. Do not change
tests, install anything, read trainer-private material, access the
network, commit, push or edit outside this learner copy.
Run the practice tests and explain the result in simple English.
```

Review the function and rerun the practice command yourself. Expected after the focused fix: **three tests pass, zero fail**. Then rerun `node --test test/*.test.mjs`; the supplied 49 core tests should still pass. Explain why a valid-looking citation label can be wrong when its version changes. This exercise checks already parsed object fields; it is not a general untrusted-document validator.

## Exact session commands and what they prove

Run commands separately from this folder. Test names and actual output provide the evidence; a demo summary does not replace assertions.

| Session | Commands | Runnable coverage and remaining gap |
| --- | --- | --- |
| 2 | `node scripts/session.mjs 2` | Eight scripted observations for practising a comparison table and loop. **Not** the eight genuine model observations required by the full session. |
| 3 | `node --test test/contracts.test.mjs` then `node scripts/session.mjs 3` | Structured output, extra-key rejection, one correction, bounded stop, citation. No server/live model adapter or real smoke test. |
| 4 | `node scripts/session.mjs 4` | Actual controller trace and provider-error stop for architecture reading. No browser panel, loading UI or accessibility verification. |
| 5 | `node --test test/tools-and-sources.test.mjs` then `node scripts/session.mjs 5` | Actual in-process read-only rule calls, validation, denied tools and failure. **No MCP connection** is included. |
| 6 | `node --test test/tools-and-sources.test.mjs test/memory.test.mjs` then `node scripts/session.mjs 6` | Approved-source retrieval, supported deterministic text, source drift/injection fixture rejection, isolated preference and reset. No open-ended RAG or durable memory. |
| 7 | `node --test test/approval.test.mjs` then `node scripts/session.mjs 7` | Exact proposal, opaque fixture human handle, rejection, expiry, stale state and one confirmation receipt. No real person review, move or production authentication. |
| 8 | `node scripts/session.mjs 8` | Reports `not implemented` and exits **2**. No pixels, OCR or vision model are processed. |
| 9 | `node scripts/session.mjs 9` | Reports `not implemented` and exits **2**. No microphone, transcript, playback or speech service is provided. |
| 10 | `node scripts/session.mjs 10` | Reports `not implemented` and exits **2**. Node tests are not Gherkin or Playwright evidence. |
| 11 | `node --test test/reliability.test.mjs test/approval.test.mjs` then `node scripts/session.mjs 11` | Actual local timer abort, late-response rejection, bounded attempts/tools, source/tool failures and repeated confirmation. No distributed execution/delivery guarantees. |
| 12 | `node --test test/evaluation.test.mjs` then `node scripts/session.mjs 12` | Actual eight-case runs of two scripted policies, complete denominator, grounding checks and missing-row disclosure. No model quality, hidden assessment set or learner grade. |

Sessions 8–10 intentionally return a nonzero not-ready status so automation cannot mistake a description for a passing practical. The full course still needs their real targets and capabilities.

## Files worth reading

| File | Purpose |
| --- | --- |
| `src/fixtures.mjs` | Named synthetic situations, questions and small versioned rule pack |
| `src/contracts.mjs` | Exact parsed-object contract with no action/approval fields |
| `src/provider.mjs` | Scripted responses and local delay/failure/abort fixtures |
| `src/tools.mjs` | One allowlisted read-only tool and exact approved-source admission |
| `src/coach.mjs` | Two-attempt/three-tool/30-second maximum controller; lower limits used in fault tests |
| `src/memory.mjs` | In-process synthetic preferences and reset/cache checks |
| `src/approval.mjs` | Exact proposal confirmation with opaque local human handles; no execution function |
| `src/evaluate.mjs` | Public practice cases, actual fixture runs and honest planned-case denominator |
| `test/` | Passing core behaviour tests |
| `practice/` | Deliberate learner bug and its three tests |

## Interpretation, limits and help

- The provider returns predetermined decision objects. Final explanatory text comes from the approved local rule pack. This teaches the control boundary; it does not measure language understanding, general grounding or resistance to arbitrary prompt injection.
- The rule tool and memory are local JavaScript functions. No MCP protocol, HTTP server, embedding service or vector database is being claimed.
- The controller uses real local timers. Its maximum is 30 seconds total, two candidate attempts and three tool calls. Fault tests lower the deadline to 25 ms so they finish quickly. They prove local abort/stop behaviour, not a network provider's cancellation, billing or timing guarantee. Synchronous hostile code is not an OS-isolated process and cannot be preempted by this timer.
- A local operator owns the fixture and its controls. Opaque handles separate test roles inside the unmodified code, not against a person who rewrites the source. Approval records expire on a trusted test clock and have no persistence or distributed transaction.
- Dataset A has two deliberately weaker scripted decisions. A's six-of-eight and B's eight-of-eight results describe those scripts and this policy checker. They are not an AI model ranking. Missing cases remain in the denominator, and provider tokens/cost remain `null` because there is no provider usage.
- The public practice dataset is not a held-out grading key. Separate trainer-private references must never be copied into learner repositories, download archives, videos or their history. Only this `coach-lab` directory is the learner asset.
- If a supplied core check fails, keep the error, version and command and ask the trainer. Do not change assertions or limits to conceal a failure. If the deliberate practice failure is absent before your change, ask for a clean learner copy.
- macOS execution is recorded separately after rehearsal. Windows setup, beginner timing, actual AI access, protected teaching resources, instructor approval and the learner feedback/resubmission journey require their own verification.

For later upstream work, use the separate approved contribution workflow, actual learner branch/full commit and repository AI attestation. Local tests do not create a PR, run CI, award a pass or deploy the shared product.
