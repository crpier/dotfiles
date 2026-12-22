# Pi Roam profile

This directory is the portable source for my Pi Roam plugins and settings. It is
separate from the classic Pi extensions in `../pi-extensions/`. The matching
upstream release is Pi Roam **1.10.0, build 202612211633**. Check `profile.json`
before changing versions. Keep the checkout in place so Pi can find its sources.

## Set up another Pi

Install the matching Pi Roam build on the target machine. Run the following from
this checkout as the OS user that will run Pi Roam, with Python 3 and npm
available. Pick the actual Pi Roam `--dir` path for that install:

```bash
pi_dir="$HOME/.local/share/pi-roam-personal"
npm ci --ignore-scripts --prefix pi-roam-plugins/web-tools
python3 scripts/configure_pi_roam.py                        # preview generated pi.json
python3 scripts/configure_pi_roam.py --apply --dir "$pi_dir"
pi-roam --dir "$pi_dir"
pi-roam --dir "$pi_dir" config check
pi-roam --dir "$pi_dir" plugin list
```

The helper renders machine-local absolute plugin paths from `profile.json`. It
registers eight plugin folders and turns off Radius (the personal profile uses
private Tailscale access for the homelab instead). The helper leaves any existing
different `pi.json` alone; merge the preview if you want to keep local overrides.
On an existing Pi, remove its old registrations for the same plugins before
switching source paths to avoid duplicate plugin names. Don’t replace the Pi’s
state directory or share it between machines. The original desktop trial still
uses its original local source registrations unless explicitly migrated.

Review changes before pulling them into a running Pi. After updating a plugin’s
source or its lockfile in this checkout, reinstall its locked dependencies when
needed and use `pi-roam --dir "$pi_dir" apply`. Restart for changes to startup
configuration. Only give the service user read access to reviewed plugin sources;
plugins execute code on the machine.

## What stays separate

- Configure model providers and sign in on the new Pi. Never commit owner links,
  OAuth, API keys, MCP secrets, or browser profiles. Web Tools reads its search
  credentials from the server’s environment (see `web-tools/README.md`).
- Session history, workspaces, backups, machines, and the identity and access
  settings of each Pi are not part of this checkout. Network/TLS and the boot
  service belong to the host deployment; the homelab keeps those in its NixOS
  configuration.
- `patches/session-cost/` is a version-specific patch to the built-in Transcript
  plugin, not an installable plugin. Follow its README to check and apply it
  separately. Don’t patch a package in the Nix store in place.
