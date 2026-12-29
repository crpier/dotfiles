---
name: visual-qa
description: Inspect generated screenshots, compare UI states, build contact sheets or troubleshoot image/JSON transfer in Code Mode.
---
Use the project's capture setup; for offscreen Linux GUI capture follow offscreen-capture. Record the viewport and state. Before repeating a failed browser interaction inspect its route, accessibility tree and errors. Keep disposable screenshots local and use synthetic fixtures.

1. Write captures to a fresh absolute directory in the task worktree or private temporary storage. Check the producer status and expected files before inspection. Pass the exact directory to reviewers; their working directories may differ.
2. Use `magick`, not legacy `convert`. For batches run `magick montage` with an explicit ordered list of inputs, then `-thumbnail 480x320 -tile 3x -geometry +4+4 sheet.jpg`. Check individual originals at full size for clipping and text. Report which sizes and states actually passed.
3. Transfer files directly. Bash merges stderr and stdout; a warning can become a bogus path. Never pipe base64 through Bash output. In Code Mode, with absolute paths you chose:

```js
const r = await tools.bash({command: 'magick /absolute/input.png -resize "1000x>" /absolute/preview.png'})
if (r.exitCode !== 0) throw Error(r.output.slice(-600))
const img = await tools.read({path: '/absolute/preview.png'})
if (img.type !== 'image') throw Error('Expected image')
image(img)
```

4. For large JSON, project only needed rows and fields locally with jq or Python. Check exitCode and truncated before parsing. A text read may stop at 2,000 lines or 50 KB. On failure shrink or page the input rather than retrying the same payload. Clean up only your own disposable captures after review.
