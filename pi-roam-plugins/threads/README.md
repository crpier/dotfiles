# Threads

Local adaptation of [Dan Bachelder's Threads](https://github.com/dbachelder/pi-roam-threads/tree/b804a25), MIT. Installed as `crpier.threads` from this directory on Pi Roam 1.10.0. No changes to the built-in Coding plugin. Disable Threads to restore the stock sidebar.

The sidebar shows pinned sessions, an unlabelled inbox, Working, Snoozed and Settled. Open a row's context menu to pin, settle, snooze or undo. Drag pins into order. A settled session stays put when read; a newer message brings it back. New uses the last project. Auto-settle uses a fixed seven-day threshold and checks loaded sessions while the sidebar is open. It waits for request data, skips pinned and snoozed sessions and only settles idle sessions. There is no PR tracking, archive list, tree tab or migration. The footer offers request access when something needs attention.

Press `Ctrl+1` through `Ctrl+9` to open the corresponding session row from top to bottom. Folded groups and non-session rows don’t count. The shortcuts also work with the sidebar collapsed, and can be changed in Pi Roam’s keybindings. A regular browser tab may reserve these keys for tab switching.

Development: `tsc -p .`, `npm test`, `npm run test:page`, `pi-roam plugin check .`. Local dependencies were staged from the installed distribution for compatibility testing. The upstream lockfile targets a newer SDK; don't use npm ci to replace the staged SDK. Apply source changes through Pi Roam's Plugins controls.
