---
name: council
description: Council review or feedback from three independent model delegates. Use when the user asks for a council.
---

# Council

Adapted from [tstack's Council skill](https://github.com/t3dotgg/tstack/blob/main/skills/council/SKILL.md).

Before an audit, address outstanding PR comments, fix known issues, and run
relevant checks. Give the council the updated implementation. If the user
wants to discard the implementation and explore new ideas, skip fixes to code
being replaced.

## Convene the council

Use three delegates. The default roster is the latest generally available
model in each of the GPT Astra, GPT Sol, and GPT Terra families. All three
may run through the same provider. Use a different roster only if explicitly
requested by the user.

In T3 Code, call `orchestrator_capabilities` to resolve the latest models
available to Pi. Use a search if the short catalog omits the relevant models.
Exclude specialized variants such as Healthcare. Use the exact catalog IDs
in `delegate_task` with `target.providerInstanceId` set to `pi` and
`target.options` set to `{"thinking":"high"}` when supported. Start one
asynchronous delegate per model in parallel. Outside T3 Code, use the
harness's subagent tools if they can target the requested models.

If a member is unavailable or the harness cannot launch it, report which
member is blocked and why instead of substituting.

Give each delegate the request and relevant context. For review or feedback,
ask delegates to inspect and report without modifying files. For a code
review, ask each delegate for a score out of 10.

## Use the results

Follow the harness's completion notifications. Check each finding against
the code as it arrives and plan fixes while the other delegates run. Wait
until reviewers are done with a shared checkout before editing it. If the
user marks a delegate non-blocking, do not wait for it or record its score;
treat its result as feedback if it arrives later.

Summarize useful findings, disagreements, and recommended next steps. Apply
agreed fixes within the original scope and request a fresh review. Count each
full review pass as one round. Repeat until the delegates are satisfied or
further changes would expand scope; report any remaining disagreement.

For a code review, report the number of rounds and a score table with one row
per delegate (using the actual model names) and one column per round. Use
`no score` when a delegate did not give one. If the work ends in a PR you may
edit, put this under `## Council review` in the PR description, before the
model and harness line if present. Otherwise, put it in the final reply. Do
not post a PR comment for the score table.
