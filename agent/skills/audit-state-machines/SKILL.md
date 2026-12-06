---
name: audit-state-machines
description: Inventory explicit and implicit state machines, model risky workflows in TLA+, and report evidence-backed architecture findings.
disable-model-invocation: true
---

# Audit state machines

Find where behavior depends on prior events, make the rules explicit, and check whether the current rules permit outcomes the system should rule out. Inspired by [Tobi Lütke on David Senra, 43:00–44:17](https://www.youtube.com/watch?v=w0oOxs0WKNk&t=2580s).

Use the working repository unless the user names another path or subsystem. This is a read-only source audit: save the report and model artifacts in a fresh temp directory (or the user's requested output directory). Leave implementation, tests, and dependencies untouched. Keep verification local to abstract models and defensive source review.

## 1. Inventory the scope

Read repo guidance, domain glossary, and relevant ADRs. Record the revision and whether the worktree is dirty. Map in-scope entry points, state stores, background work, and external event handlers; list exclusions and why. For a large repo, sweep subsystem by subsystem and mark what was only sampled or skipped. A subsystem scope still includes other code that writes the same state.

Search in two passes:

- **Explicit:** enums, tagged unions, workflow definitions, reducers, transition tables, and state-specific dispatch. Trace writes that bypass the central transition logic.
- **Implicit:** combinations of flags, timestamps, counters, or row existence; status strings, queue or timer state, retry and lease state, and guards split across modules. Follow assignments, database updates and defaults, callbacks, scheduled work, and recovery paths. Trace both state writers and the readers whose decisions depend on that state.

A candidate needs a lifecycle or protocol with evidence that past events change what may happen next; a stateless branch or incidental mutable value does not qualify. Group fields that encode the same lifecycle and link related lifecycles rather than counting their representations twice. Classify each machine as explicit, implicit, or mixed. Close the sweep when every in-scope subsystem has a coverage entry and every credible candidate is in the inventory or listed as unresolved with the missing evidence. Do not claim this proves there are no other machines.

## 2. Make the rules explicit

For each supported machine, record its identity and scope (what one instance represents), state representation and owning writers, initial and terminal states, and a compact transition table: `from | event | guard | writes/side effects | to | source:line`. State which combinations are ruled out and which transitions are permitted, rejected, ignored, or unknown. Look beyond the happy path: duplicate or out-of-order events, failures between effects, retries, timeouts, restarts, and concurrent writers where the code supports them. Mark paths you could not resolve rather than treating them as impossible.

Keep **observed behavior** separate from **intended properties**. Cite tests, constraints, or docs for intended behavior; label proposed properties when product intent is unclear. For a coupled workflow, identify the cross-machine constraint as well as the individual machines. This step is done when each inventory entry has an evidence-backed table or an explicit gap and every unknown that could change a finding is visible.

## 3. Check a bounded model

Rank candidates by impact, likelihood, and uncertainty. By default model the highest-risk machine or tightly coupled group; model more if asked. Record which entries were not modeled and why. For each selected workflow, follow [MODELING.md](MODELING.md) to produce an as-implemented TLA+ spec and TLC config, run the checker when available, and map any counterexample back to the source. If the checker is unavailable or the run does not finish, deliver the spec/config and label the result accordingly. If there is no supported candidate to model, explain why rather than inventing one.

## 4. Report and stop

Write `report.md` in the artifact directory and return its absolute path plus the key findings. Include:

1. **Scope and coverage:** revision, coverage by subsystem, exclusions, and gaps.
2. **Inventory and transitions:** stable machine IDs, classification, evidence, tables, and cross-machine dependencies.
3. **Findings:** violated or uncertain property, impact, confidence, code references, and the shortest relevant model trace or source-level explanation. Label each finding **code-supported defect**, **model-only counterexample**, or **specification gap**; do not count the latter two as bugs.
4. **Verification:** link model/config/log artifacts, give the actual check status, tested bounds and assumptions, and list evidence that could change the result.
5. **Next moves:** rank the smallest useful changes, such as centralizing transition ownership, replacing invalid flag combinations with explicit states, or putting an invariant under a transaction or test. Say where each change would concentrate rules and how to test it through the module's existing interface. Preserve legitimate independent dimensions of state rather than collapsing everything into one enum.

End when every finding points to evidence, every model has a check status, and every recommendation addresses a finding or documented gap. Do not refactor as part of the audit.
