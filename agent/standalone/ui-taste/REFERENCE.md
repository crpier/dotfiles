# UI decisions and checks

## Copy and status

**Ask what the user learns.** A search query is already in the field. Matching text explains *why* a result appeared; for a media feed, put that below the post and let the user reveal it on demand. A blank inbox can speak for itself. A filtered inbox may need “Clear filters” because it offers a way out.

**Keep status attached to its subject.** When station A is playing and the user browses B, mark A in the station list. A second “Playing A” pill inside B competes with B’s identity. Give the marker an accessible name and a recognizable shape. If the list disappears on mobile, give playback status a home in the player.

**Check:** Read every heading, hint and notification alongside its surroundings. Remove the ones that only echo a label, a click or another indicator. Simulate a slow action and a failure: the user can still tell whether to wait, retry or move on.

## Controls

**Count decisions, not buttons.** Keep Hide on the card where it already works. For a batch upload, collect shared settings once and submit once. A staging screen earns its keep if the user has something left to review. A gear that changes one rarely relevant preference may be better as a sensible default.

**Keep useful shortcuts.** A slider and preset buttons both change the same value, but one supports exploration and the other jumps directly to a known result. Keep both. A rare “Fork here” action can appear on message hover or keyboard focus, with a touch path. Put key legends in contextual help when they compete with content.

**Check:** Walk the most common task from entry to result. For each stop, identify the decision it enables. Try the less frequent actions without a mouse.

## Density

**Protect the distinguishing detail.** In a session sidebar, “Working” can replace “Working & waiting” if the distinction has no consequence. Omit empty groups. Keep drafts among active sessions with a small marker. Use a second line for the directory when similar titles otherwise become ambiguous. Put hover actions on that line, clear of the title.

**Choose where to spend space.** Trim repeated outer gaps before tightening the space between button text and its edges. A jobs table can show fewer rows if that makes each job and its result easier to pair. For side-by-side comparisons, shrink the familiar post card while keeping the content and decision controls together.

**Check:** Render two long, nearly identical names, an empty group and a full list. Move the pointer down the rows. Titles keep their width, neighboring rows stay put and the two items remain distinguishable.

## Visual style

**Choose what to borrow.** A reference app may supply the grouping and collapse behavior; the host supplies type, spacing, icons and colors. Compare a new shortcut button with its neighbors at actual size. A mismatched glyph, baseline or hit area can look like a rendering bug.

**Give the theme a job.** On an organic, painted site, a brush edge can define the button and a trace can show selection. Leave room inside the paint for the label. In a terminal editor, the equivalent care might mean continuous change markers across wrapped lines and a footer aligned with the prompt it describes.

**Check:** Inspect the smallest controls and the busiest view in each affected theme. Text stays legible, related controls look related and the intended hierarchy survives the palette change.

## Interaction states

**Assign each cue a meaning.** For a selected button with a strong outline, vary that outline subtly on hover rather than drawing a competing second contour. Keep keyboard focus distinct. A cursor-following glow on a static illustration can be decorative; a sudden full-background highlight promises a click. Reserve that treatment for actual targets.

**Check:** Move from a static area onto an unselected item, select it, leave, return, then navigate by keyboard. The whole target responds consistently, selection survives pointer exit, and the focus cue follows the actual keyboard target. Moving through posts with J/K should look like moving through posts, not like hovering each title link.

## Device and mode

**Fit the current task.** A desktop detail viewer can expose side arrows and direct actions. A vertical feed already has a direction of travel. On a phone, let media use the width, tuck away keyboard hints and bring navigation back on upward scroll. Thumb reach is useful only if controls leave the work visible.

**Check:** Try a tall image and a short viewport. Jump to the next item with the header both expanded and collapsed. The target clears the header and the main action stays reachable by the supported input methods.

## Navigation

**Restore the place, not just the route.** Back from a comparison should reopen the same section, filters, item and offset. A flash of the list top before restoration is a failure even when the final screenshot is perfect. Update a branch switch in place. When settling the current session, prefer a relevant remaining session; use the start screen when none remain.

**Check:** Scroll deep, open an item, scroll inside it and go Back. Watch the first visible frame with delayed data and media loading. The original item stays anchored as content arrives. Repeat after changing sections.

## Overlays

**Give the active layer ownership of input.** A crop editor over a feed should contain wheel and touch gestures even at its edges. A partially open drawer should have a readable boundary throughout the gesture. Use the host’s edge treatment if the surfaces blend together.

**Check:** Scroll at the boundary and past each end, pause a drag halfway, then dismiss. The page behind stays still, background media stays quiet, controls remain reachable and focus returns to the opener when it still exists.
