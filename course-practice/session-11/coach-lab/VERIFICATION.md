# Offline scaffold verification

Observed on 28 September 2026 with Node **22.14.0**, macOS arm64. This is operator-run evidence for a local fixture learning asset, not learner assessment or full-course release approval.

| Check | Actual result |
| --- | --- |
| Setup in an isolated copy | Exit 0, `ready: true` |
| Core before the learner exercise | 49 tests, 49 pass, zero failed/skipped; exit 0 |
| Distributed citation exercise | Three tests, two pass and one intended version-mismatch failure; exit 1 |
| Trainer reference repair in the isolated copy | Three tests, three pass and zero failed; exit 0 |
| Core after the reference repair | 49 tests, 49 pass, zero failed/skipped; exit 0 |
| Session demos 2, 3, 4, 5, 6, 7, 11 and 12 | Each executed and exited 0 with explicit scripted-fixture disclosures |
| Sessions 8, 9 and 10 | Each honestly reported the missing capability and exited 2, as specified |
| Learner practice source after rehearsal | Original SHA-256 unchanged; intentional bug retained |
| Quoted core test glob | `node --test "test/*.test.mjs"` ran all 49 tests successfully under the pinned runtime |

The rehearsal used a fresh temporary copy. The trainer reference and detailed operator receipt stay in the sibling trainer-private folder, outside the learner asset. No real model, API, MCP transport, image/audio processing, browser test, move execution, CI, deployment or Hub submission ran.

During development, one abort-counter assertion exposed that the fixture recorded cancellation after an asynchronous rejection; the adapter now records the observed abort signal synchronously. The subsequent complete rehearsal passed. A suggested directory-only test command was also checked, found unsupported by the pinned runtime and removed from the instructions. These were local authoring defects; neither is described as a production issue.

The controller's 25 ms fault-test deadlines exercise actual local timers. They are not provider latency measurements or remote cancellation guarantees. Local fixture A/B scores compare predetermined policy outputs, not models. Human approval in the automated examples is a scripted decision represented by a trusted local handle, not a real learner's approval or a production identity system.

Not verified: Windows, beginner timing, learner account access, genuine live-model runs, Coach browser integration, the separate MCP/image/voice/Gherkin tasks, hosted evidence/feedback workflows, protected distribution or trainer teaching approval. The full course remains incomplete until its separate requirements are met.
