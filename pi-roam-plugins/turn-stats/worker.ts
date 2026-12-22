import { AssistantEntry, contribute, defineFacet } from "@earendil-works/pi-roam/v1";
import { defineExtension, GenerationTask, hook, type EntryId, type TaskId } from "@earendil-works/pi-roam/v1/worker";
import { HarnessPlugins, SessionHarness } from "@earendil-works/pi-roam/v1/worker/harness";
import { TurnStatsEntry, turnstats } from "./plugin.ts";
import { summarize, type Response } from "./stats.ts";

export default defineFacet((host) => {
	contribute(host, turnstats.id("observe"), (self) => {
		const harness = self.registry(SessionHarness);
		self.contribute(HarnessPlugins, [defineExtension({
			name: turnstats.id("hooks"),
			hooks: [hook(GenerationTask, {
				onRunEnd: async (run, api, ctx) => {
					const open = harness.value;
					if (!open || open.closing || run.first === undefined || run.last === undefined) return;
					const task = await open.durable.getTask(run.taskId, ctx);
					const endedAt = task?.endedAt ?? api.now();
					const responses: { id: EntryId; taskId: TaskId | undefined; message: Response }[] = [];
					let previousLast = 0;
					let cursor: Parameters<typeof api.entries>[2];
					do {
						const page = await api.entries({ minEntryId: run.first, maxEntryId: run.last, order: "ascending" }, 128, cursor, ctx);
						for (const entry of page.items) {
							if (entry.conversationId !== api.conversationId) continue;
							// A manual Continue can reuse the bounds of an interrupted run. Don't count it twice.
							if (TurnStatsEntry.is(entry)) {
								previousLast = Math.max(previousLast, entry.data.lastEntry);
							} else if (entry.kind === AssistantEntry.kind) {
								for (const message of entry.model ?? []) {
									if (message.role === "assistant") responses.push({ id: entry.id, taskId: entry.byTaskId, message });
								}
							}
						}
						cursor = page.next;
					} while (cursor !== undefined);
					// The run can hand off to a new generation task between tool rounds.
					const current = responses.filter(({ id }) => id > previousLast);
					const firstGeneration = current[0]?.taskId;
					const first = firstGeneration === undefined || firstGeneration === run.taskId
						? task : await open.durable.getTask(firstGeneration, ctx);
					const summary = summarize(current.map(({ message }) => message), first?.startedAt, endedAt);
					if (!summary) return;
					const { last: lastEntry } = run;
					const conversation = await open.durable.conversation(api.conversationId, ctx);
					await conversation?.commit((tx) => tx.appendEntry(TurnStatsEntry, api.conversationId, { data: { ...summary, lastEntry } }), ctx);
				},
			})],
		})]);
	});
});

