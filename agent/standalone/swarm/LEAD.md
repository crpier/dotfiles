# Coordinator runbook

You are the lead, not another dispatcher of leads. Handle worker questions, empty replies, harness errors and disagreements yourself. Escalate only missing permissions, scope decisions or dependencies you cannot resolve within the brief.

## 1. Prepare once

Read the project instructions and check the pinned target and initial state. Create a private evidence root outside the repo (`umask 077; mktemp -d /var/tmp/swarm.XXXXXXXX` on Linux). Put its path where the parent requested before fan-out. Use unique assignment directories and fresh run directories. Keep `coverage.md` current after dispatch and each wave: ID, question, status, worker/model, valid evidence, retries, outstanding gaps and relative report links. Record wave times, actual launches and remaining budget separately from scenario counts.

For executable QA or performance work, read [QA.md](QA.md) before designing assignments. For executable QA, validate one cheap end-to-end control before fan-out. Reuse an immutable build and a shared launcher with synthetic fixtures, private HOME/XDG, disposable state, isolated displays/services and owned-process cleanup on exit. Give exact invocation and output paths. Avoid parallel rebuilds, shared ports, personal desktop/clipboard, real accounts, external side effects or installs. Isolation of environment variables is not a sandbox. If safe execution is unavailable, label static analysis as such. For document or source reviews, pin inputs and require precise passages or line references instead of run logs.

On resumption, import stable question IDs and dispositions, not yesterday’s pass verdicts. Link old and new revisions; mark stale evidence. Carry forward unlaunched questions as discovery; charge replacements, dedicated retests and independent checks against the agreed extras. Give gaps priority over repeating passes. Log lead checks separately. A modified suite covers only its actual assertions.

## 2. Split by question, not just file

Map user-visible behaviors or claims to independent assignments. Include intersections: reverse action order, interrupt and resume, share state across views, change inputs while work is pending, test boundaries and undo or restart. For non-executable work, vary assumptions, examples, counterexamples and evidence sources. Give each worker a narrow question and controls. Reserve overlap for verification. Stop adding assignments when none would add distinct coverage.

### Dispatch a closed batch

1. Prepare one queue with unique IDs and a class (discovery or extra). Reserve verification budget. Persist the batch roster **before** dispatch. No next batch until every previous slot is terminal. Slice to `min(concurrency cap, remaining eligible attempts, ready jobs)` and enforce both class budgets. Count a stopped launch even if it ran no probes. Reduce width on resource contention.
2. Use `pi__subagents__tools__spawn` with a unique name, `context: "fresh"`, explicit `model: {provider, model, thinking}` from the brief and only needed tools. For bounded work use `once: true` and `Promise.allSettled` over **only the slice**. Persist each response as it arrives, including rejected calls, returned errors and empty text. For long jobs, dispatch asynchronously, end the turn and process delivered final replies; never poll `answer` or `list`.
3. Track `reserved → launched → final | confirmed stopped | confirmed failed`. Progress notes, files, a `done` marker and an interrupted waiter do **not** release a slot. If delivery is uncertain, reconcile saved outputs and incoming finals; keep unknown slots reserved, never relaunch on a guess. An interrupted parent wait can coexist with a whole batch of valid results.
4. On quota refusal or stop, halt dispatch, cancel outstanding workers and clean up verified campaign-owned resources. Preserve partial traces and unused questions; report the blocker promptly. Do not retry quota, infer remaining balance, substitute a model or auto-resume. On ordinary failure retry only within the extras budget after confirmed termination.

### Worker brief — fill every field

```text
Worker <ID>. Investigate <specific question and variants> on <absolute target and revision>. Expected behavior and references: <...>. Compare against <control>.
Follow <project instructions and constraints>. Use <launcher/inputs> exactly. Write only under <unique absolute scratch path>. No source changes, delegation or external actions. Clean up your own processes.
Return a concise final report even on failure. Include valid checks and negative results; for each lead give impact, exact minimal steps or claim, expected result and basis, actual observation, evidence paths, source pointers and uncertainty. Separate invalid attempts, blocked coverage and known limits. Save reusable fixtures/scripts, raw evidence and brief notes incrementally so an interrupted return can be reconciled. No need to find a bug.
```

## 3. Verify and finish

1. Check that evidence exists, belongs to the pinned target and supports the claim. An empty response is uncovered, not a pass. Replace failed assignments within the extras budget or record the gap. After each wave check for leftover owned processes and stale fixtures before reuse.
2. Group duplicates by underlying behavior, preserving distinct impacts. Prioritize high-impact or disputed leads for a fresh worker. Supply the scenario and authoritative references without suggesting a verdict. Ask for a minimal independent check, a passing control, and evidence that could disprove the claim. For important cases personally rerun safe reproductions or independently inspect the primary evidence. Distinguish an observed behavior from a violated requirement. A second opinion on the same log isn't independent reproduction. Ask a verifier to remove the least ordinary precondition (e.g. replace two windows with one interrupted retry).
3. Finish when each assignment has evidence or an explicit gap and each material lead has a disposition. Mark partial coverage when budget runs out. Verify cleanup and target state without reverting others' work. Retain approved evidence outside Git, not personal data or secrets.
4. Write `REPORT.md` beside `coverage.md`. Include target identity, actual models/effort, worker attempts vs substantive reports, coverage, rerun instructions and exclusions. Rank independently verified findings by impact, then separate single-source leads, disputed expectations, known limitations and harness mistakes. Include exact evidence links, severity rationale and remaining uncertainty. Check paths. Reconcile distinct discovery IDs + extras with total launches and report outcomes (substantive, partial, empty, failed, stopped, unknown). Separate harness invocations, normal returns and valid assertions from agent counts. Disclose cap breaches and mitigations.
5. Save `LESSONS.md` beside the report: for each high-yield or misleading technique record the hypothesis, differentiating control, observed result, limits and a reusable recipe. Include failed assumptions, retry cost, gaps and what to change in the next brief. Distinguish measured time and attempts from billed usage. Send the parent one concise synthesis with all three absolute paths via `pi__agent_to_agent__messages__send`; a thread's final reply alone doesn't deliver it.
