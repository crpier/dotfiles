# Picture and delivery

Use the film's exact short name; run from its worktree with `source target/env`. For overscanned image plates intersect the destination with the viewport, skip empty results and remap normalized UVs to the visible fraction. Full-viewport clips alone do not declare bleed. Use native bleed scopes for intentional UI exits. Check image limits per frame and foreground/background draw ordering. Never suppress the verifier to hide a layout bug.

## Iterate on the film

Use `./scripts/bloodshot verify myfilm` to build incrementally and verify the timeline without exporting. For motion proofs use the shared helper below from the worktree root. It runs the normal Bloodshot render with built-in verification, preserves resolution, shutter and audio, and remuxes without recompression. Pick a fresh output and a short range first; omit both frame arguments for a whole preview.

```bash
~/.agents/skills/filmmaking/preview myfilm target/proof-01.mp4 f60 f360
```

The pinned Linux host rejects its native NVENC flag. The helper uses a private, process-local FFmpeg adapter to encode ordinary opaque SDR H.264 previews directly on NVIDIA (p5, CQ 15). It checks the actual encoder tag. If unavailable, report it and use stills or an explicitly agreed software export instead of silently consuming CPU. This is not a GPU simulation switch. Before a VRAM-heavy render, check GPU headroom if other heavy jobs are active. Coordinate conflicting large jobs rather than imposing a global queue.

## Deliver a master

Keep master settings independent of preview quality. Render from source, never transcode a viewing copy as the master. Prefer one final encode: use stream copy for remux/audio changes and compatible cuts. When a composite requires new pixels, prefer a supported lossless intermediate or single-pass pipeline; verify disk space and a short splice first. Do not silently substitute NVENC for an approved master codec or change shutter, samples or resolution.

```bash
set -e
film=myfilm
out="$HOME/Videos/MyFilm/01-Proof.mp4"
mkdir -p "$(dirname "$out")"
./scripts/bloodshot verify "$film"
"target/$film" --stills target/proof --at f0,f30,f60
# Review actual frames before continuing. Adjust frame numbers to the film.
"target/$film" -o "$PWD/target/$film-cut.mp4"
/usr/bin/ffmpeg -v error -n -i "target/$film-cut.mp4" -map 0 -c copy -movflags +faststart "$out"
ffprobe -v error -show_entries stream=codec_name,duration,nb_frames,width,height -of csv=p=0 "$out"
/usr/bin/ffmpeg -nostats -xerror -i "$out" -af ebur128=peak=true -f null -
```

The local FFmpeg wrapper removes faststart during piped rendering; use the absolute system binary for remux. For a mix WAV also run `./scripts/bloodshot qa --audio target/mix.wav --json`; investigate clipping, clicks, edge chops, HF floor changes and sync. Check the encoded film's beginning, transitions and ending, both stream lengths and full decode. For 3D plates prove the import first; a frame-accurate FFmpeg splice of a rendered sequence is a fallback if Linux native video import fails. For engine development only, `./scripts/bloodshot test --only pathtrace_pyro` illustrates a targeted path filter; verify the filter actually matches the changed subsystem. Keep the engine's full regression gate before engine sign-off. For film-only work the checks above are the gate; never treat clean film verification as a passing engine suite.

## Creative review and regression checks

1. Run the [motion pass](motion.md) independently of verification. Inspect the final encode at viewing size, including first and last frames, every changed handoff, the busiest frame and the holds where the viewer needs to read. Compare against the previous cut at matching beats, not matching timestamps after a trim. Check the sequence muted for cause and effect, then with the mix where playback is available. If automated checks are all that ran, say so.
2. Compare measured frame count, frame rate and both track durations against the edit map. Check ordered, in-range captions against the actual dialogue, especially on both sides of trims. Confirm effects still land on the action and the last cue stays aligned. For silent films omit audio-specific checks. Investigate unexpected black or frozen passages; don’t remove intentional holds automatically.
3. For picture-only edits with an unchanged soundtrack, compare the encoded audio payload when practical. Set `prior` and `out` to the two exports. Matching hashes verify payload identity, not timestamps or sync. If they differ, check encoding and compare the aligned source or decoded audio before claiming equivalence.

```bash
for cut in "$prior" "$out"; do
  /usr/bin/ffmpeg -v error -xerror -i "$cut" -map 0:a:0 -c copy -f hash -hash sha256 - || exit 1
done
```

4. Deliver the complete review cut under a fresh versioned name. Keep the matching script, captions and contact sheet beside it when applicable. Verify copied files against their sources. Keep the recipe, edit map, media references and QA evidence with the production so the approved version is reproducible. State the creative change and any remaining uncertainty; don’t substitute a contact sheet for playback.
