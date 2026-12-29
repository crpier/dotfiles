---
name: roam-reliability
description: Audit Pi Roam tool failures, compare usage windows or review the weekly local reliability report.
---
Run `~/.local/bin/roam-reliability` for the latest rolling week versus the preceding week; `--days 1` compares 24-hour windows. The weekly snapshot is `~/.local/state/roam-reliability/latest.txt`. This desktop trial worker-store reader is read-only. Report coverage errors rather than guessing.

Counts are outer tool results, not nested calls or task outcomes. Durations overlap; don't infer CPU use or user wait. Aborts are separate. Search misses and masked pipeline statuses are hints, not confirmed bugs. Exact-command recovery only tracks identical retries within one conversation and window; changed commands are not proof of recovery. Confirm recurring issues in the requested transcripts before recommending changes. Never export raw commands or tool outputs.

The v2 breakdown assigns each non-aborted error one provisional label. Tool input diagnostics suggest agent/tool use; missing executables or libraries suggest infrastructure; explicit failed test or compiler verdicts suggest development feedback. A simple, silent, status-1 lookup is only a likely negative probe. Keep ambiguous errors (including missing files and shell deadlines) unclassified until investigated. Mixed logs can contain unrelated diagnostics. Compare raw rates alongside category counts, not a purported adjusted success rate.
