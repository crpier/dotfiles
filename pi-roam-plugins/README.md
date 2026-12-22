# Pi Roam plugins

These are source snapshots, separate from the classic Pi extensions in `../pi-extensions/`. The existing Roam install still uses its original source directories; copying a plugin here does not redirect that install.

To install one of these folders into the running trial instance, use:

```sh
pi-roam plugin install "$HOME/.dotfiles/pi-roam-plugins/turn-bell" --dir "$HOME/.local/share/pi-roam-trial"
```

Substitute `cache-miss`, `inline-widgets`, `macchiato`, `session-naming`, `threads`, or `turn-stats` as desired. If the same plugin is already registered from another directory, remove that source first. For another Roam instance, select its own `--dir` or `--pi`. After updating a registered local source, run `pi-roam apply` against the same instance.

`patches/session-cost/` is a version-specific patch to the built-in Transcript plugin, not an installable plugin. See its README for reapplying or reverting it.
