# Pi Roam session cost (1.10.0, installed build 202612211633)

Local patch for the built-in Transcript plugin. The footer sums the committed spend of the current session’s agent conversations. The popover retains the current conversation’s usage split and last-answer cost. It doesn’t display a partial number as a session total if a ledger can’t be loaded.

Tested in a separate Pi Roam instance with a mock model: $0.33 main + $0.11 fresh subagent + $0.11 archived fork = $0.55; the fresh agent’s tab also showed $0.55 with its own $0.11 subtotal.

The patch is already applied to the installed package on this device. Package upgrades may replace it. To reapply or undo, from the `@earendil-works/pi-roam` package root run `patch -p1 < ~/.dotfiles/pi-roam-plugins/patches/session-cost/session-cost.patch` (add `-R` to undo). Check with `--dry-run` first. Installed built-in plugins are read on server startup; restart the `pi-roam` user service after changing them.
