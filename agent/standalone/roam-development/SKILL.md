---
name: roam-development
description: Develop, test or diagnose local Pi Roam plugins, SDK dependencies and instance selection.
---
1. Read `pi:pi-roam` and `pi:writing-plugins` through the docs tools. Check the active instance with `systemctl --user show pi-roam -p ExecStart` and pass its `--dir` explicitly for instance operations. The desktop trial isn't the CLI default. If needed use `~/.local/bin/pi-roam`.
2. Read `~/Projects/pi-roam-plugins/README.md` for release and verification conventions. In the isolated worktree check versions of Node, the SDK and CLI before installing anything. For the packaged 1.10.0 build, inspect `~/.local/share/pi/install/current/node_modules/@earendil-works/pi-roam` rather than expecting an identical npm release. Use matching local dependencies; keep generated files in the worktree. Never install into the live SDK or assume a local `.bin` exists.
3. Run focused tests first. For page tests use the repository's `scripts/page-deps.mjs` loader before the SDK testing/page import; check `scripts/node_modules` exists. On failure capture route, roles and console errors before retrying. Run `node scripts/quality.mjs` from the trusted repo root for full verification. Report missing prerequisites separately from product failures.
4. Check plugin ID and version against the manifest and package. Verification isn't deployment. Don't install temporary worktrees as permanent plugin sources or restart a running instance without approval.
