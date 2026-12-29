# Production recipes for this machine

Use only the relevant recipe. Check the current engine revision, dimensions, frame rate and available GPU memory before copying assumptions.

## Bloodshot image sequences, clipping and capacity

- Count resident textures separately from draws per frame. The pinned Linux build has 256 image slots (`pkg/ui/linux/wgpu_linux.c`, `MAX_IMAGES`) and 64 staged image draws (`src/stage/frame.blood`, `STAGE_MAX_IMAGES`). Verify locally. Include overlapping scenes, overlays and grain. An atlas saves slots, **not** draws. To reduce draws, cull offscreen objects or bake genuinely coupled layers; don’t group independent particles into visible pairs.
- For a sequence, pack equal-size cells in row-major order. Example: 100 frames in seven 4×4 atlases. For zero-based frame `i` and `N` cells per side, select `slots[i // (N*N)]`; column `i % N`, row `(i // N) % N`. Map time using the source fps, clamp to real frames, and test the first, last and both sides of each atlas boundary. Use an explicit slot list to avoid collisions. Check texture size, memory, alpha and edge bleed; inset into padded cells when filtering requires it.
- Intersect the original destination with its gate and viewport; skip empty rectangles. For each visible corner `(x,y)`, compute `u=(x-left)/width`, `v=(y-top)/height` from the **original** destination. Atlas UV is `((column+u)/N,(row+v)/N)` for unpadded cells. Submit the visible rectangle via `Stage.image_clipped` and set UV bounds on the newly appended image only if the draw succeeded. A full-screen clip alone does not declare intentional bleed. Verify the whole timeline.
- For a rotating swarm without native plate rotation, pack transparent, centred angle variants with room for corners. Index by a smooth per-object angle. Inspect slow turns for stepping and fast passes with the final shutter. For morphs, index by progress instead.

## Baku → Bloodshot

Follow the Baku skill for session ownership, clearance, previews and saving. Prove a representative frame in the destination renderer before a sequence. For Cycles on this NVIDIA machine, benchmark persistent render data, OptiX rendering and denoising, and low PNG compression on a few moving frames. Verify the actual device in the render result. Compare cold and subsequent frame times, VRAM, file size, texture detail, flicker and reflections. Don’t reduce samples or bounces blindly. Save the scene and generation recipe, render only changed shots, then check cadence, colour and framing after ingestion.

## Beat-aligned trims

Mark the outgoing and incoming musical accents, voice boundaries and the image that must land. Remove a complete repeated phrase where possible. Convert the chosen picture delta to integer frames, then to samples using the actual rates (96 frames at 60 fps = 76,800 samples at 48 kHz). Use absolute boundaries for fractional rates to avoid drift. Join compatible phases; crossfade tails away from attacks without subtracting the overlap twice. Never shorten a spoken word to fit. Rebuild downstream cues, cut guards, captions, script timestamps and duration from the same edit map. Compare sync immediately before and after the edit and at the end; run the [delivery checks](delivery.md).
