---
name: filmmaking
description: Plan, make, revise or review videos, films, trailers, explainers and animatics on this machine. Use for direction, pacing, motion continuity, isolated Bloodshot setup, local Qwen narration, ElevenLabs workflow, score, sound design and delivery QA.
---

**Film production is not engine development.** For film-only work (including entries under `src/examples/`, plates, scripts and edits), the user's production gate is film verification, picture review, audio QA and final decode. Do not run `./scripts/bloodshot check` or unfiltered `bloodshot test` for a film. This is the user's exception to the engine checkout's general gate, not a change to upstream policy. For engine changes, target affected tests during iteration; keep full required checks for engine milestones, upgrades and explicit suite requests. Read [delivery.md](delivery.md) before rendering: use the NVENC preview helper, not the Linux-incompatible `--backend nvenc` flag. No machine-wide CPU caps or concurrency changes.

Start from the new brief. This is a production method, not a house look. Keep each project's story, media, decisions and permissions independent. Ask for the missing creative decision that would most change the result, not a production questionnaire.

1. For storyboarding, jokes, reveals, pacing or scene changes read [direction.md](direction.md). Define the audience feeling and the visible change. If the person is writing, offer alternatives and keep proposed copy separate from their draft. For revisions start from the latest agreed cut, identify what must stay fixed, and change only what the feedback requires.
2. For new authored films use Bloodshot from the first moving proof. Read `~/.agents/skills/bloodshot/SKILL.md` and the Blood skill for Blood work. For a new project run the bootstrap below once. For an existing film resume its own worktree. For edits to existing footage use the simplest appropriate workflow. For specialist 3D shots read `~/.agents/skills/baku/SKILL.md`; use `~/.local/bin/ba` headless with a unique session name. Test a still and a short range before rendering a sequence.
3. Prove the riskiest transition or performance first. For substantial prototypes include intentional sound design, original score and narration where the format calls for it. Read [sound.md](sound.md) for speech, music or mixing. Time the picture to the actual take, not estimated reading speed. Keep a single edit map for narration, effects, picture and captions.
4. For camera moves, UI, morphs, crowds of objects and picture QA read [motion.md](motion.md). For texture atlases, clipping, draw limits, Baku sequence performance or beat-aligned trims see [recipes.md](recipes.md). Check motion separately from engine verification.
5. Follow [delivery.md](delivery.md) for export and regression checks. Use short proofs internally; present a complete playable cut for creative review unless the person requests an excerpt, audition or other narrower deliverable. Preserve previous versions and reproducible sources. Label mockups and state what was checked; distinguish transcript and meter checks from listening.
6. On approval, identify the exact approved cut and stop. Don’t reinterpret approval as permission to publish, delete sources or make another revision. If the person reopens the edit, branch the next version from the approved one.

## New Bloodshot project (Bash, this machine)

The helpers source a trusted, user-only Bash file at `~/.local/share/filmmaking/settings.bash` outside Git. Set `FILM_REPO` (absolute Git directory), `FILM_REV` (compatible commit), `FILM_COMPILER` (directory name under `~/.local/share/filmmaking/.toolchain/`), `WGPU_HOME` (GPU library prefix) and, for local narration, `FILM_VOICE_DIR` (directory containing `run/` and `check2.py`). Keep credentials out of this file. If setup is missing, ask for the local paths and pins.

```bash
root=$("$HOME/.agents/skills/filmmaking/new" film-slug) || exit 1
printf 'Keep this project path: %s\n' "$root"
cd "$root" && source target/env
```

Replace `film-slug` with a fresh descriptive lowercase slug. Save the returned absolute path; `cd` there and `source target/env` from the root in each new build shell. Read the repo instructions. The helper creates an isolated `pi/` worktree at the known compatible Bloodshot revision with private copies of the pinned compiler and packages, Linux compiler and export wrappers. No global PATH changes. `./scripts/bloodshot verify copper_relay` is the stock smoke test. Keep source and recipes under `production/<slug>/`, film entry under `src/examples/flagship/`, scratch plates and stems under `target/<slug>-assets/` (`target/<entry>` is the binary). Keep private source media outside Git. Save final versions under a new `~/Videos/<project>/` directory. Never mutate another production for setup.
