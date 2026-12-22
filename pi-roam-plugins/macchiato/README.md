# Catppuccin Macchiato

Recolors Pi Roam's dark interface with the [Catppuccin Macchiato palette](https://catppuccin.com/palette/). Select **Dark** under **Your settings → Appearance**, or leave it on **System** with a dark system theme. **Light** stays stock. Disable **Catppuccin Macchiato** in **Plugins** to restore the stock dark palette.

This is a local web plugin, not a patch to Pi Roam or a change to the desktop theme. It maps Pi Roam's color tokens, not terminal profiles or separately themed views. The two CSS rules are deliberately identical: one for explicit Dark, the other for System on a dark device.

Install from this directory with `pi-roam plugin install . --yes` (add `--dir <path>` if needed).
