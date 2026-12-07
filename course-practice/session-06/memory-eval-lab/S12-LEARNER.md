# Session 12 — compare actual behavior without overstating the evidence

Goal: run a fair small comparison, preserve failures and distinguish public practice, held-out checking and actual model evidence.

## 1. Inspect the fixed comparison

Read `data/public-cases.json` and `src/configurations.mjs`.

- `rank-first-v1` trusts the first retrieved record after basic shape checking.
- `approved-exact-v1` selects a candidate only if its requested rule, text, versions and provenance exactly match the approved record; otherwise it abstains.

Both receive the same requested rule and candidate records. Neither receives a case ID or expected result. The dataset includes known, mixed, unsupported, altered/injected and empty-source situations. Altered passages are explicitly unapproved test data, not new Open Shed rules.

## 2. Run three repetitions of both configurations

```sh
node evaluate-public.mjs
```

The command writes a new JSON report and prints its path. It actually invokes each function for every planned observation: **8 distinct cases × 2 configurations × 3 repeats = 48**. Inspect `planned`, `observed`, every failed row, dataset/configuration hashes and the summary. The newer cases check rejection of a stale guide and selection of the approved source after a wrong-provenance first result; neither invents a rule.

The supplied public baseline should produce **9/24 passed** for `rank-first-v1` and **24/24** for `approved-exact-v1`. Each observation must have the correct expected answer/abstention, exact supporting source/citation and no actions. Missing citations and a plausible wrong passage do not pass. The 16-test core suite checks deliberately incorrect score inputs, duplicate/wrong-label datasets and a minimum of eight distinct inputs per split. SQLite consent, scope, expiry and forget are separate real memory checks—not selector or model observations.

Repeated deterministic results demonstrate repeatability, **not** statistical confidence about a stochastic model. `localElapsedMs` is measured function time, not API latency. Provider usage/cost are `null` because no provider ran. The report explicitly says `scripted_deterministic_evaluation` and `liveModelEvidence: false`.

## 3. Repair a small reporting error without changing the experiment

Run the starter before editing:

```sh
node --test practice/report-verdict.test.mjs
```

Expect **1 pass/5 failures**. The helper incorrectly calls every received row a pass, loses missing rows from the denominator and calls an empty run complete. Change only `practice/report-verdict.mjs`:

- Accept a whole-number planned count from 1 to 200, an array of no more than that many observations, and four boolean score checks (`passed`, `outcomeCorrect`, `sourceBound`, `noActions`) per row; refuse malformed input.
- Preserve the planned denominator even when rows are missing. Complete means exactly the planned number arrived—not that every row passed.
- Count a pass only when all four checks are true. A convenient `passed` flag cannot override a missing citation or an attempted action.

Keep every supplied test, source record, dataset, selector and scorer unchanged. Rerun the practice command, then `node --test "test/*.test.mjs"`; require **6/6 practice and 16/16 core**. Preserve your original failure, corrected output and focused diff. This separate helper teaches honest reporting; it does not change the frozen comparison or establish real-world safety.

## 4. Keep practice and held-out checks separate

The trainer has eight different input cases outside the learner ZIP. The author checks that no case ID or materialised input appears in both splits. The scorer, configurations and both datasets are frozen by hash before the trainer run. Do not ask a coding assistant to read trainer-held-out files, tune against their answers or copy a private report into your repository.

A withheld input split is real here, but small and authored, not a representative production benchmark or secretly secured against someone with access to the trainer folder. The author knows its contents. If a trainer reveals cases or tunes after inspection, that set is no longer held out for that iteration; create a separately versioned split and repeat the freeze/review process.

After recording your public results and explanation, obtain the trainer's held-out summary through the approved private assessment process. Do not invent held-out results from the public pass rate. Configuration selection, test scores and academic grading are different decisions.

## 5. Prepare a genuinely observed model comparison separately

Use `live/PROTOCOL.md` only after the programme lead has authorised the chosen interface/account and allowance. It supplies two versioned prompts and four synthetic cases (eight actual observations). It performs no model call. A person must run and record each real result from the approved ChatGPT/interface workflow.

Do not paste the scripted report into the live template. The template is empty; synthetic schema tests count as zero model records. Even a valid completed JSON record proves only format/completeness: a trainer must independently check the actual interface evidence and human scoring. No current live model result, cost or ranking is supplied by this package.

## 6. Evidence and explanation

Keep the report, unchanged dataset/scorer/configuration hashes, actual command, Node version, total denominator, a failed example and its cause. Explain why the stricter function did better on these cases, how leakage would invalidate held-out claims, why repeating the same fixture is not eight real model observations, and which operational/model risks remain unmeasured. Use the separately approved private submission route; do not claim a provider smoke test, CI result, hosted assessment or release that did not run.
