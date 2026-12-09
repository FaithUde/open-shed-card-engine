# Session 10: Open Shed browser checks

Run three Gherkin scenarios in real Chromium using Cucumber and Playwright. This lab is a **local teaching simulation**, not a browser test of the live Hub or complete Open Shed game. No account or API key is needed.

## What you are checking

The fixture displays a fixed red turn with revision `4` and an explicit simulated-engine permitted-card list: `practice-red-3`. It does not calculate the full game's legal moves. A scripted provider supplies invented responses to the same strict rule/contract checker used in the offline Coach lab:

1. A permitted recommendation displays `practice-red-3` with the `turn` rule citation.
2. An unpermitted card and a malformed response containing `execute: true` are rejected.
3. A scripted provider failure gives a safe fallback, without a recommendation or move.

All three compare the complete simulated state before and after. A suggestion never plays a card. The fixture has no move-execution endpoint.

## Before class

Use Node **22.14.0**, pinned in `.nvmrc`, and a terminal opened in this folder. If you already use nvm:

```sh
nvm use
node --version
npm ci
```

The version must print `v22.14.0`. `npm ci` installs the exact dependencies from `package-lock.json`; do not replace it with an unpinned upgrade. Dependency installation can contact the npm registry. There is no model or paid API call.

The trainer should provision the Chromium build matching Playwright **1.62.1** before class. An existing compatible Playwright browser cache is reused. If Chromium is missing, stop and ask the trainer. The deliberate, one-browser setup command is `npx playwright install chromium`; do not use a broad all-browser/system installation as part of the exercise. Browser installation contacts the browser distributor; it is not a test step.

## Run the checks

```sh
npm test
```

Expected: **3 scenarios, 22 steps, all passed**. The runner opens a fresh Chromium browser, starts one ephemeral server on `127.0.0.1`, resets its invented state before each scenario, then closes its own browser and server. It never stops another process or changes an existing site.

To watch the same checks in a visible browser:

```sh
npm run test:headed
```

The browser closes when the scenarios finish. This is an automated exercise, not a persistent game server. No manual server start is needed. Reports are printed at the end and saved in a new `output/playwright/.../` directory for each run. Open `cucumber.html` to see the steps. `scenario-1.png` etc. show successful pages; a failed scenario produces `failure-1.png` etc. `run.json` records the runtime and source fingerprints; `audit-*.json` records only synthetic-state and request counters.

## Read one scenario

Open `features/coach.feature`:

- **Given** sets the starting condition: a freshly reset local fixture.
- **When** interacts with the visible page: select a scripted response, then click the Coach button.
- **Then** checks what the page displays. It also verifies that the full simulated state did not change.

The matching JavaScript is in `src/steps.mjs`. Playwright finds the select and button by their accessible label/role. The steps wait for the local response and rendered result, not an arbitrary sleep.

## Learn from a failure, then repair it

1. Run the unchanged checks first and keep that report.
2. In the first scenario only, change `And the recommended card should be "practice-red-3"` to `And the recommended card should be "practice-blue-9"`.
3. Run `npm test`. Expect exactly one failed scenario. Open its HTML report and failure screenshot. The page still recommends the permitted red card; the assertion is deliberately wrong.
4. Explain the difference between the expected and actual card. Restore the expectation to `practice-red-3` and rerun. Expect all three scenarios to pass.
5. Retain the failed and repaired reports as learning evidence. Do not weaken or remove the permitted-card or unchanged-state checks just to get green output.

The author's recorded broken/repaired run and QA tools are not shipped in the learner ZIP. You create your own evidence using these steps.

## Safety boundary

Runtime traffic is restricted to the newly created loopback origin and five named fixture paths. It is **not** permitted to navigate to the live Hub, Open Shed, Jaiye Villa, or any other external site. The browser guard blocks other origins, paths, methods, popups, downloads, frames, WebSockets and redirects; service workers are disabled. There is no `BASE_URL` option. The runner does not pass provider keys to its child process.

Do not add real names, emails, credentials, account IDs, table codes, private hands, bookings, payments, uploaded material or external scripts. The controls accept only the four named scripted response choices; no arbitrary user question is sent anywhere. Tests use local HTTP only; no external network or model invocation is required after setup.

The defensive request guard is a lab boundary, not an OS-level sandbox for arbitrary untrusted code. Keep the supplied fixture and guard intact. The passing result proves these fixed browser/contract examples, not live-model accuracy, multiplayer correctness, complete engine legality, production privacy/security, or classroom launch readiness.

## Source and version notes

The Cucumber/Playwright harness pattern and exact dependency versions come from the legacy Session 10 standalone lab. This version removes the real-site navigation and uses local synthetic data. `core/*.mjs` are unchanged public teaching copies from the existing Open Shed offline Coach lab; they are not trainer-private solution files. Its rule-pack lineage pins Open Shed commit `f20a5c15bfb2b1aa943f61f8b17bcbd27f185c40`. These small copies are not a full card engine. The fixture uses at most one candidate attempt, one local rule lookup and a one-second contract-check deadline.

This lab does not access Git, create commits, publish pages, capture production data or use subscription credits. Keep the existing £10 combined API/voice budget policy unchanged; this exercise spends none of it.
