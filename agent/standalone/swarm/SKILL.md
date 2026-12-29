---
name: swarm
description: Use when the user asks to swarm a task or coordinate waves of cheap agents for broad QA, review, or investigation. One lead in a separate thread manages discovery, independent verification and a single evidence-backed report.
---

# Swarm

Use breadth for discovery and independent evidence for judgment. Default to investigation, not fixes. Creating, discussing or inspecting a swarm is not a request to launch one.

## Parent — own the brief and the decision

For a worked example of campaign accounting, choosing the next angle or interpreting results, see [Campaign examples](EXAMPLES.md).

1. Pin the objective, success criteria, exact target (absolute path and revision/build or equivalent), exclusions, relevant instructions, data permissions and resource limits. Resolve only ambiguities that would change scope or authorization. Check for an existing campaign before starting another.
2. Set a ceiling, not a quota. For a broad project use up to 36 distinct discovery assignments in fixed batches, plus up to 12 extra attempts total for replacements and independent checks. Scale down for smaller targets, expensive fixtures or a tighter user budget. Default: at most **five concurrent workers total** including verifiers and replacements. Use OpenCode Go regular `deepseek-v4.1-flash` (not Fast), thinking `low`. Stop on quota errors; return partial evidence rather than switching pools. Honor user overrides. Resolve the provider ID at runtime with `pi__providers__model_provider__models`; never silently substitute a model, effort or provider. Only send material approved for that provider.
   On resumption, supply prior ledger paths and remaining budgets. Separate unattempted questions, failed attempts, verification of prior fixes and genuinely new discovery. A new build needs new evidence.
3. Use **one separate coordinator thread**, not an ordinary subagent: only a session main agent can spawn workers. For a requested swarm with this delegation, use `spawn_thread` in the intended workspace. Keep a capable lead distinct from the cheap worker pool. Give it the self-contained brief below; threads don't inherit conversation history. If separate-thread delegation or a return channel isn't available, resolve that before spending the budget. A delivery warning is not a reason to launch twice.

```text
You are the sole swarm lead. Read <absolute path to this skill's LEAD.md> and follow it. Do not start another lead.
Parent session: <actual parent session ID>. Return by pi__agent_to_agent__messages__send.
Goal and done checks: <...>. Target and permitted inputs: <...>.
Instructions, reference commands, constraints, exclusions and cleanup: <...>.
Worker model: <resolved provider ID, model ID, thinking>. Caps: <discovery, extras, concurrent workers, other budgets>.
Prior evidence and coverage gaps: <paths or none>. Monitoring: <agreed evidence path or none>.
Use fixed batches, stop on quota refusal, and include transferable lessons with the report.
Own all assignments, routine decisions, retries, evidence and triage. Send only the consolidated result or a genuine blocker unless asked. No product changes unless explicitly authorized.
```

4. Record the lead session and distinguish dispatch from confirmed launches. Let the lead run in the background. For passive updates agree a ledger location before dispatch. Default here: check it every ten minutes in the parent session, without messaging the lead, polling workers or reading private session storage. Reuse an existing campaign schedule; cancel it on completion, cancellation or blocker. If cancellation fails, disclose it and retry from an authorized turn. Separate planned, active, finished, empty and verified counts. Estimate from wave durations and remaining triage only when evidence supports it. On cancellation, relay the stop to the lead for worker shutdown and cleanup.
5. On delivery, read the report, coverage ledger and lessons. Reconcile discovery IDs separately from launches across resumed phases. Spot-check the highest-impact evidence against the target and stated expectations. Report ranked findings, uncertainty, gaps, actual counts, evidence paths and recommended next action. Do not infer exhaustive coverage or proceed to fixes from a discovery request. If fixes are subsequently authorized, turn minimal repros into red/green tests, rerun original probes against the combined candidate and run unmodified project gates. Keep test-only fixtures out of the release.
