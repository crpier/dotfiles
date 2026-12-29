# Worked example: four runs on one application

Use this to plan follow-ups or audit counts, not as a yield target. Counts are worker attempts, not browser runs or tests.

| Run | Discovery | Extras | Substantive returns | Decision |
|---|---:|---:|---:|---|
| Broad functional | 23 | 0 | 11 | Fast hit a quota stop. Preserve 11 partial traces and one no-result gap. Follow-up triage produced nine fixes; not nine independent worker confirmations. |
| Resume and retest | 13 | 7 | 19 | Four batches of five on regular Flash. Replaced an interrupted launch, retested all nine fixes on a new build and found three more. |
| Performance | 9 | 2 | 11 | Recovered five outputs after an interrupted wait. Isolated three costs: serialized restoration, offscreen transfers and deep style invalidation. |
| Interrupted journeys | 18 | 6 | 23 | Four findings: misleading audience, lost Undo, wrong focus and stale cleanup. One early slot release briefly made six workers; stopped the sixth before its probe and counted the attempt. |
| Total | 63 | 15 | 64 | 78 launches. Neither substantive reports nor completed scripts equal verified defects. |

1. **Resume by question.** The first two runs covered 36 distinct discovery assignments in 43 launches. Old evidence suggested what to replay; it could not certify a new build. Focused controls, registration timing and a shifted punctuation key exposed bugs missed by happy paths. A suspected touch defect also happened on a static page. Model and batch width changed together; the runs do not establish comparative model quality or quota cost.
2. **Profile the slope.** A 500-item seed yielded 457 guest-visible cards. Serial reads at depth 20 fell from 20 to 4, initial video transfers from 20 to 3, and late style work from about 66 to 4.5 ms in local comparisons. The mounted tree stayed the same size. This supported batching fresh reads, attaching sources near the viewport and narrowing selectors, not a claim that memory use improved.
3. **Attack the assumption, not the feature list.** Two simultaneous reviews produced one item but conflicting audience labels. A verifier removed the second window: lose the first reply, reload, change the requested audience and resubmit. The original audience persisted. Compare what the receipt actually says to a fresh read, not to the retry inputs. In a separate case losing both deletion and recovery replies made explicit retry after reconnect necessary.
4. **Budget for harness mistakes.** The last run produced 86 launcher directories including lead checks, 65 normal returns and 23 substantive worker reports. Neither the 21 non-returns nor all 65 returns are bug counts. The combined suite later caught a neighboring response contract missed by targeted checks. Keep integration gates and replay controls even after independent verification.
