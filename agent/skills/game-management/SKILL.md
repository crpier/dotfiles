---
name: game-management
description: Manage Linux games through Steam or Lutris. Use for installation, non-Steam shortcuts, Steam Input, graphics tuning, launch failures, mods, and save recovery.
---

# Game management

1. **Identify.** Read `/home/crpier/misc/games/README.md` and `/home/crpier/misc/games/preferences.md`. Resolve the title, install root, runtime and title notes. Distinguish a store AppID from a non-Steam shortcut. For Lutris installs, Steam Input sign-off, XWayland capture or launch diagnostics, load `/home/crpier/misc/games/workflows/lutris.md`. For graphics or visual artifacts, load `/home/crpier/misc/games/workflows/graphics.md`. For Steam launch-option edits or intro skips, load `/home/crpier/misc/games/workflows/steam-launch-options.md`. For mods, load `/home/crpier/misc/games/workflows/mods.md` for staging, checked deployment, and feature verification. Follow the title notes for installer requirements and test scenes. Treat undocumented branches as ordinary scoped work, not permission to change adjacent systems.
2. **Protect.** Before mutations, record the starting state and a rollback for every affected config, launch option, mod file, and service. Before gameplay that could save, back up all save slots and profile/index files; identify cloud sync and prefer an isolated or read-only test. Keep backups private under the run's `local/`. Check for an already-running game and unsaved user progress before restarting or loading a checkpoint.
3. **Run.** Use Steam for every launch. Prefer a documented setting or flag, then a proven config edit with the game closed, then targeted UI input. Verify the game is the input target; confirm timed dialogs and verify resulting state. Work unattended when practical. If blocked by login, a challenge, unsaved progress, or an unverified destructive step, request the smallest human action needed.
4. **Verify and hand off.** Check the final on-disk or in-game state, save integrity if touched, and restoration of temporary launch options, services, and any borrowed focus. On failure, roll back temporary changes and report what is unverified. Write a dated run report with evidence filenames and rollback instructions; update the title notes only with reusable findings. Distinguish tested, provisional, and untouched changes.

