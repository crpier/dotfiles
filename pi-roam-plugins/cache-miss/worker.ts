import { AssistantEntry, CompactionEntry, contribute, defineFacet, ResetEntry } from "@earendil-works/pi-roam/v1";
import { defineDoc, defineExtension, GenerationTask, hook } from "@earendil-works/pi-roam/v1/worker";
import { HarnessPlugins, SessionHarness } from "@earendil-works/pi-roam/v1/worker/harness";
import { canWarn, detect, sample, type Baseline, type Episode } from "./detection.ts";
import { cachemiss, CacheWarning } from "./plugin.ts";

const Notices = defineDoc<Episode>({
	kind: cachemiss.id("notices"), version: 1, scope: "conversation", history: "latest", fork: "initial",
	initial: () => ({ key: null, lastNotice: null }), checkpointWhen: () => true,
});

export default defineFacet((host) => {
	contribute(host, cachemiss.id("observe"), (self) => {
		const harness = self.registry(SessionHarness);
		self.contribute(HarnessPlugins, [defineExtension({
			name: cachemiss.id("hooks"),
			hooks: [hook(GenerationTask, {
				afterResponse: async (message, api, ctx) => {
					const current = sample(message);
					const open = harness.value;
					if (!current || !open || open.closing) return;
					// afterResponse runs before the response's entry is committed. Never compare it to itself.
					let prev: Baseline | undefined;
					let cursor: Parameters<typeof api.entries>[2];
					history: for (let pages = 0; pages < 4; pages++) {
						const batch = await api.entries({ order: "descending" }, 64, cursor, ctx);
						for (const entry of batch.items) {
							// Compaction, reset/handoff and inherited fork history are cold boundaries.
							if (entry.conversationId !== api.conversationId || entry.head !== undefined ||
								entry.kind === ResetEntry.kind || entry.kind === CompactionEntry.kind) break history;
							if (entry.kind !== AssistantEntry.kind) continue;
							const assistant = entry.model?.[0];
							if (assistant?.role !== "assistant") continue;
							const older = sample(assistant);
							if (!older) continue;
							if (older.key !== current.key || older.at > current.at) break history;
							prev ??= older;
							prev.cacheSeen ||= older.cacheSeen;
							if (prev.cacheSeen || current.cacheSeen) break history;
						}
						cursor = batch.next;
						if (!cursor) break;
					}
					let miss = prev && detect(prev, current, message.usage);
					if (prev && miss && message.usage.cacheRead === 0) {
						// Compatible providers can report a generic provider ID in the response.
						const choice = (await api.agent(ctx)).model;
						const model = api.models.getModel(message.provider, message.model)
							?? (choice && api.models.getModel(choice.provider, choice.modelId));
						miss = detect(prev, current, message.usage, model?.cost.cacheRead);
					}
					const prior = await api.snapshot(Notices, api.conversationId, ctx);
					if (!miss && !prior?.key) return;
					const conversation = await open.durable.conversation(api.conversationId, ctx);
					await conversation?.commit(async (tx) => {
						const state = await tx.doc(Notices, api.conversationId);
						if (!miss) {
							state.key = null;
							return;
						}
						const now = api.now();
						const warn = canWarn(state, current.key, miss, now);
						state.key = current.key;
						if (!warn) return;
						state.lastNotice = now;
						await tx.appendEntry(CacheWarning, api.conversationId, { data: miss });
					}, ctx);
				},
			})],
		})]);
	});
});
