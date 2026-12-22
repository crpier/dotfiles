import {
	defineFacet, contribute, invalid, until, withTicks, Workspace, type Context, type SessionId,
} from "@earendil-works/pi-roam/v1";
import { conversationId, inputAuthor, saidParts } from "@earendil-works/pi-roam/v1/harness";
import {
	admitBySessionAccess, chord, defineDoc, defineExtension, defineTask, GenerationTask, hook,
	recordUsage, WorkerRuntime, type Conversation, type EntryRecord, type EntryId,
} from "@earendil-works/pi-roam/v1/worker";
import { HarnessPlugins, SessionHarness, SessionSettings } from "@earendil-works/pi-roam/v1/worker/harness";
import { SessionTitle } from "./contract.ts";
import { naming } from "./plugin.ts";
import { firstPromptName, parseTitle, titlePrompt } from "./title.ts";

/** Claim the automatic attempt once per session, including across worker restarts. */
const AutoNamed = defineDoc<{ attempted: boolean }>({
	kind: naming.id("auto-named"), version: 1, scope: "session", initial: () => ({ attempted: false }), checkpointWhen: () => true,
});

type Job = { excerpts: string[]; automatic: { session: SessionId; expectedName: string } | null };
type Result = { name: string } | { error: string };
const Generate = defineTask<Job, { phase: "generate" }, Result>({
	name: naming.id("generate-title"), version: 1,
	initial: () => ({ phase: "generate" }),
	phases: {
		generate: async ({ input }, runtime, ctx) => {
			const finish = (result: Result) => runtime.commit(() => ({ status: "terminal", outcome: { status: "completed", result } }), ctx);
			// If this phase re-enters after sending a request, don't bill the same title twice.
			if (await runtime.memo("sent", ctx)) return finish({ error: "The naming request was interrupted." });
			const choice = (await runtime.agent(ctx)).model;
			const model = choice && runtime.models.getModel(choice.provider, choice.modelId);
			if (!model) return finish({ error: "Select a chat model before generating a session title." });
			if (input.automatic && !(await autoWorkspace(input.automatic, ctx))) return finish({ error: "The title is no longer automatic." });
			await runtime.memo("sent", true, ctx);
			let name: string | undefined;
			try {
				const message = await runtime.models.completeSimple(model, {
					messages: [{ role: "user", timestamp: runtime.now(), content: titlePrompt(input.excerpts) }],
				}, { maxTokens: 96, cacheRetention: "none", signal: AbortSignal.any([runtime.signal, AbortSignal.timeout(45_000)]) });
				await runtime.commit(async (tx) => {
					await recordUsage(tx, runtime.conversationId, "models", `${message.provider}/${message.model}`, message.usage);
				}, ctx);
				if (message.stopReason === "stop" && !message.content.some((part) => part.type === "toolCall")) {
					name = parseTitle(message.content.flatMap((part) => part.type === "text" ? [part.text] : []).join(""));
				}
			} catch (error) {
				if (runtime.signal.aborted) throw error;
				return finish({ error: "The model request to generate a session title failed." });
			}
			if (name === undefined) return finish({ error: "The model didn’t return a usable title." });
			if (input.automatic) await autoWorkspace(input.automatic, ctx, name);
			return finish({ name });
		},
	},
	abort: (_task, runtime, ctx) => runtime.commit(() => ({ status: "terminal", outcome: { status: "aborted" } }), ctx),
});

async function autoWorkspace({ session, expectedName }: NonNullable<Job["automatic"]>, context: Context, name?: string) {
	return chord(async (ctx) => {
		const workspace = await ctx.get(Workspace, { workspace: session });
		const rename = withTicks(workspace, "rename");
		if (rename === undefined || rename.info.value.name !== expectedName) return false;
		if (name !== undefined) await rename.setName({ name }, ctx);
		return true;
	}, context);
}

function promptOf(entry: EntryRecord): string | undefined {
	if (inputAuthor(entry)?.kind !== "person") return undefined;
	const content = entry.model?.[0]?.content;
	if (!Array.isArray(content)) return undefined;
	return saidParts<{ readonly type: string; readonly text?: string }>(content, entry)[0]?.text?.trim() || undefined;
}

async function excerptsOf(conversation: Conversation, order: "ascending" | "descending", limit: number, ctx: Context) {
	const prompts: { id: EntryId; text: string }[] = [];
	let cursor: Parameters<Conversation["entries"]>[2];
	do {
		const page = await conversation.entries({ order }, 80, cursor, ctx);
		for (const entry of page.items) {
			const text = promptOf(entry);
			if (text !== undefined) prompts.push({ id: entry.id, text });
			if (prompts.length === limit) return prompts;
		}
		cursor = page.next;
	} while (cursor !== undefined);
	return prompts;
}

export default defineFacet((host) => {
	contribute(host, naming.id("automation"), (self) => {
		const session = self.registry(WorkerRuntime).value.session;
		const harness = self.registry(SessionHarness);
		const settings = self.registry(SessionSettings);
		self.contribute(HarnessPlugins, [defineExtension({
			name: naming.id("hooks"), tasks: [Generate],
			hooks: [hook(GenerationTask, {
				onRunEnd: async (run, api, ctx) => {
					if (run.kind !== "answered" || run.reason !== "answer") return;
					const known = settings.value;
					const open = harness.value;
					if (!known?.known || known.ended || !open || open.closing || conversationId(known.main) !== api.conversationId) return;
					if ((await open.durable.snapshot(AutoNamed, ctx))?.attempted) return;
					const conversation = await open.durable.conversation(api.conversationId, ctx);
					if (conversation === undefined) return;
					const prompts = await excerptsOf(conversation, "ascending", 3, ctx);
					const third = prompts[2];
					if (!third || third.id < run.first || third.id > run.last) return;
					const automatic = { session, expectedName: firstPromptName(prompts[0]!.text) };
					if (!(await autoWorkspace(automatic, ctx))) return;
					await conversation.commit(async (tx) => {
						const mark = await tx.doc(AutoNamed);
						if (mark.attempted) return;
						mark.attempted = true;
						await tx.createTask(Generate, { excerpts: prompts.map(({ text }) => text), automatic }, {
							ownership: { kind: "conversation" }, background: true, abandonOnRestart: true,
						});
					}, ctx);
				},
			})],
		})]);
	});
	host.serve(SessionTitle, (_params, _principal, _admitted, self) => {
		const harness = self.registry(SessionHarness);
		const settings = self.registry(SessionSettings);
		let generating = false;
		return { generate: async (_args, ctx) => {
			if (generating) throw invalid("args", "A title is already being generated for this session.");
			generating = true;
			try {
				const choice = await until(settings, (now) => now !== undefined, ctx);
				if (!choice?.known || choice.ended) throw invalid("args", "This session cannot generate a title.");
				const open = (await until(harness, (now) => now !== undefined, ctx))!;
				await open.ready(ctx);
				const conversation = await open.durable.conversation(conversationId(choice.main), ctx);
				if (!conversation) throw invalid("args", "This session has no main conversation.");
				const prompts = await excerptsOf(conversation, "descending", 6, ctx);
				if (prompts.length === 0) throw invalid("args", "Send a prompt before generating a session title.");
				const task = await conversation.commit((tx) => tx.createTask(Generate, {
					excerpts: prompts.reverse().map(({ text }) => text), automatic: null,
				}, { ownership: { kind: "conversation" }, background: true, abandonOnRestart: true }), ctx);
				const { state: { outcome } } = await open.durable.waitForTask(task, ctx);
				if (outcome.status !== "completed") throw invalid("args", "The naming request did not complete.");
				if ("error" in outcome.result) throw invalid("args", outcome.result.error);
				return outcome.result.name;
			} finally { generating = false; }
		} };
	}, { admit: admitBySessionAccess(SessionTitle) });
});
