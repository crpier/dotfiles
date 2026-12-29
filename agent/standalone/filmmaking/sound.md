# Sound on this machine

1. Prefer grounded, warm lower registers, muted transients and intelligible speech. Let the genre drive instrumentation. For a narrated film, use one continuous character take with changes in attitude, then edit pauses. Separate prompt generations can change identity. Avoid stretched vowels and exaggerated acting. If the film calls for silence or no speech, respect it.
2. For local English drafts use the installed Qwen3 VoiceDesign GPU model, then CPU faster-whisper. From the project root, choose unused output paths:

```bash
v=$HOME/.agents/skills/filmmaking/voice
"$v" read production/myfilm/script.txt target/take01.wav
"$v" check target/take01.wav
```

Optional fourth argument to `read` replaces the whole direction. Default: contemporary London, low warm conversational baritone. Compare transcript to script, especially endings, proper names and repeated words. Transcription is fallible. Check available VRAM before loading another model. The helper reads the models and environments under `$FILM_VOICE_DIR/run/`.
3. For premium voice get explicit project approval before sending text or recordings or spending credits. Choices: ElevenLabs v4 one take with character timestamps, or an approved human take through Voice Changer v2. Preserve timing data and credit cost, cache success and guard against duplicate calls. Use the approved local integration; never print secrets, run old batch jobs or assume publication rights. Local prototyping and paid takes are separate paths.
4. Keep VO, score and effects separate. Build an original score for the story with room for dialogue; reserve a full stop for an intentional beat. For procedural production use seeded synthesis, ramps and low-register motifs. Match Foley to visible materials and sync on the contact frame. Bloodshot's `assets/sfx/` can be layered, slowed with `asetrate` then `aresample`, and trimmed. Mix at 48 kHz, gently duck the bed under speech. For private narrated previews aim around −16 to −17 LUFS and ≤−2 dBTP after encoding. Listen if possible; otherwise disclose limits.

## Edit performance and momentum

- Work from the cached take and its alignment. Preserve the source and record source-to-edit boundaries. For acceleration, shorten spaces between phrases first, then quiet gaps between words. Protect consonants, breaths that carry attitude and reaction beats. Use short fades at clean joins; compare the result to the original. Don’t force speech through extreme time compression.
- Once the viewer knows a repetition, let the voice drop out and accelerate the cuts, impacts and percussion. Check that the action still explains the next repetition without speech.
- When the mood changes but the story continues, thin the arrangement, soften the pulse or carry a tail across the cut. A hard musical stop may imply the film has ended. Check what happens just before and after each drop; preserve deliberate silence when it serves anticipation or a joke.
- When shortening a scored passage, see [beat-aligned trims](recipes.md). Recheck the joined waveform, dialogue boundaries, contact frames and downstream captions. Listen across the join when possible; a click detector cannot judge phrasing.
