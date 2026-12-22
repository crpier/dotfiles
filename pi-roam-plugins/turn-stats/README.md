# Turn stats

A quiet transcript line after each agent turn with model output, including in subagent tabs. It records wall time, output tokens, model response rate, estimated model spend, and the local finish time. New summaries persist with the conversation; this does not backfill old turns.

- **Elapsed time:** from the first generation task's start to the last one's finish, including tool calls and waits in that run.
- **Output and cost:** sums the run’s committed assistant responses across tool rounds, including any output from partial responses that Roam records. Model cost includes the provider’s input, output, cache read and cache write charges. Subagents' own runs, compaction requests and name generation aren't part of this line. The session cost footer is unchanged.
- **Rate:** timed responses' output tokens divided by their total request-to-completion time. This includes the wait for first output, but not tools or time between model requests. Responses without timing don't count toward the rate. Pi Roam doesn't currently expose a first-output timestamp to its generation hooks, so no TTFT figure is inferred.

Turn the plugin off in Pi Roam’s Plugins page to stop recording these summaries and hide existing ones.

Test with `npm test` and `tsc -p .`. Browser smoke-tested in Pi Roam 1.10.0 with a mock provider and a main turn spanning a tool call and subagent runs.
