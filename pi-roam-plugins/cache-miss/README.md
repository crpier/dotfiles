# Cache miss warnings

Shows a quiet warning in the conversation where a model response lost a significant amount of reusable prompt cache. It uses committed Pi-normalized usage, issues no requests of its own, and does not change model context. Warnings persist in the transcript. No historical warnings are generated on install or reload.

The estimate compares the smaller of the previous and current prompt sizes (`input + cache read + cache write`), subtracting actual cache reads. A drop must exceed 1,024 tokens. First requests, model changes, reset/compaction boundaries, inherited fork history, unsuccessful responses and models with no cache evidence don't warn. Cache evidence is sought in up to 256 recent entries. The baseline uses generation responses only: Roam's cache-warming calls update aggregate usage but don't persist per-refresh entries with timestamps.

A warning is shown once per miss episode, with a one-minute cooldown per conversation. A non-miss or at least five minutes between requests starts a fresh episode. The estimated extra cost is the measured paid-token rate minus the cache-read rate, shown only when pricing is usable and the result is at least one cent. A lost cache reading is not proof of cache eviction or a bill: changed prompt prefixes and provider behavior can produce it too.

Turn the plugin off in Pi Roam's Plugins page to stop detection and hide its warnings.
