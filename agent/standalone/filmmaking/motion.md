# Motion continuity and cinematographic QA

A clean verifier cannot tell whether an edit feels continuous. Inspect the encoded result, not just the timeline or hero stills. For a revision, include the lead-in and exit, not only the reported timestamp.

## Build and diagnose

1. **Camera.** Follow a fixed landmark in screen space. Check its centre and apparent size across time-map boundaries, including inside shots. A trim can skip part of a zoom even when both endpoint compositions look right. Move the trim into a genuine hold or rebuild one continuous move between the intended poses. Preserve deliberate cuts and impacts.
2. **UI and object permanence.** Register state changes against the same stable controls. Lock layout, scroll origin, fonts, scale and device pixel ratio. Keep a pointer attached to the intended target through pan, click and state change; give it a visible exit. Check the click actually lands before moving away. Match overlapping crops before a long scroll. Keep theme and identity consistent across related views.
3. **Silhouette.** Inspect the middle of morphs against the actual background. When two outlines briefly compete, animate one shape’s dimensions, corners and colour rather than fading one complete shape over another. Check clipping, occlusion and stacking through the move.
4. **Motion character.** For disorder, vary paths, phases, depth, tilt and speed independently but retain a common flow or destination. Seed once; use continuous functions of time, never fresh per-frame noise. Look for accidental rows, paired objects and synchronized resets. Keep the important subject readable through the busiest frame.

## Review evidence

Scan the full edit for rhythm, legibility, redundant cues and unintended holds. Step through risky handoffs and reported defects on consecutive frames. Example: extract a second around a suspect moment, adjusting time and duration to the film. Use an unused directory.

```bash
frames=$(mktemp -d) || exit 1
/usr/bin/ffmpeg -v error -xerror -ss 00:00:11.500 -i "$out" -t 1 -an -fps_mode passthrough "$frames/%04d.png"
printf '%s\n' "$frames"
```

Compare the before/after frames at the same story beat. For a suspected jerk, measure a stable feature’s bounding box in a small region, then compare adjacent centre and width changes with neighbouring frames. Validate the mask visually: a pointer, highlight or second matching colour can fake a jump. Investigate spikes; don’t enforce a universal speed limit. Check the repaired shot still lands on its intended cue. Report any playback or inspection limitations.
