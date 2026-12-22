## [0.5.1]

### Added

- The plugin is on npm as `@dbachelder/pi-roam-threads`. Installs from git keep working.

## [0.5.0]

### Added

- A machine whose name starts with an emoji shows it on its sessions' rows instead of the laptop or server icon.
- A project whose name starts with an emoji shows it instead of its two letters.
- The MIT license.

## [0.4.0]

### Changed

- The plugin is `dbachelder.threads`, in the repository `pi-roam-threads`; it was `dbachelder.session-groups`, in
  `pi-roam-inbox`. Pi Roam keeps a plugin's data under its name, so snoozed and settled sessions are back in the Inbox,
  pull requests found before are gone from the rows, and the folds start over. Remove the old one when you install it.
- The Groups tab is called Threads.

## [0.3.0]

### Added

- Snooze for 1–24 hours or 1–14 days, until an hour on one of the next 14 days, or until any date and time.
- New starts in the project of the last session you created.

### Changed

- The quick snooze times are T3 Code's: 30 minutes, 1 hour, tomorrow, next week and indefinitely. In 3 hours and This
  evening are gone.
- Working, Snoozed, Settled and Archived are at the bottom of the sidebar.
- The Inbox has no header and doesn't fold.
- The groups' headers are larger and brighter than the sessions' names, their counts at the line's end.
- Settled and Archived show their counts too, folded or not.
- Search and New share a line.
- Groups and Projects are underlined tabs in line with the sessions' names, not a boxed switch.

### Fixed

- Tab reaches a row's Snooze and Settle.

## [0.2.0]

### Added

- A second line on each session: its machine, its project, and links to its pull requests with their state.
- Snooze and Settle on the row under a pointer, or Wake now and Move to Inbox.

### Changed

- The row's ⋯ is gone where there is a pointer: its menu opens with a right click.

## [0.1.0]

### Added

- A sidebar with Pinned, Inbox, Working, Snoozed, Settled and Archived groups, and a switch to the project tree.
- Snooze, Settle, Wake now and Move to Inbox in a session's row menu.
