---
name: ui-taste
description: Use when designing, building, changing or reviewing web, desktop, mobile or terminal UI. Applies Crpier’s preferences for layout, copy, controls, visual style, interaction and navigation.
---

# UI taste

Start with the thing the user came to see and the action they came to take. Identify what they need to distinguish, decide or do next. Protect that information and that action when space gets tight. The current brief takes precedence over these defaults.

## Design decisions

1. **Cut repetition before cutting space.** Give each fact one clear home. Spend the space you recover on readable content, comfortable controls and the details that distinguish similar items.
2. **Keep the common path direct.** Put frequent actions where the decision happens. Reveal occasional tools in context. A control earns its place by saving work or offering a meaningful choice.
3. **Show the outcome.** Assume the user remembers what they clicked. Surface what changed, what’s pending, what failed and how to recover, as applicable.
4. **Make the design belong.** Borrow the host’s visual language and interaction conventions. When a distinctive theme is the point, carry it through the small details users touch.
5. **Make interaction predictable.** Let appearance signal what’s actionable. Compose hover, focus and selection so each remains legible. Preserve the user’s place through transitions.

## Apply and verify

Before settling a design, read the matching sections of [REFERENCE.md](REFERENCE.md): **Copy and status**, **Controls**, **Density**, **Visual style**, **Interaction states**, **Device and mode**, **Navigation**, or **Overlays**. Use the examples as tradeoffs, not universal component recipes.

For each affected surface, run the relevant checks on the rendered UI. Use synthetic content that stresses the layout. Inspect the transition as well as the final frame. Fix and retest failures within scope; for review-only tasks, report the failure and how to reproduce it. Distinguish observed results from anything you couldn’t exercise.
