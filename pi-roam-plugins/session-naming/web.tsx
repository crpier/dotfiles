import { IconButton } from "@earendil-works/elanor-react";
import {
	BACKGROUND_CONTEXT,
	defineFacet,
	forbidden,
	invalid,
	type SessionId,
	Translations,
	withCancel,
	withTicks,
	Workspace,
} from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { AutoAwesomeIcon, CloseIcon, ErrorLine, pageHold, useHost, useMessages } from "@earendil-works/pi-roam/v1/web";
import { CodingRailActions } from "@earendil-works/pi-roam/v1/web/coding";
import { useLayoutEffect, useState } from "react";
import { SessionTitle } from "./contract.ts";
import styles from "./web.module.css";
import { naming } from "./plugin.ts";

const messages = naming.messages({ en: {
	generate: "Generate name",
	dismiss: "Dismiss",
	failed: (error: string) => `Couldn’t generate a name: ${error}`,
} });

let startNaming: ((session: SessionId) => void) | undefined;

function MenuAccess() {
	const host = useHost();
	const { t } = useMessages(messages);
	const [error, setError] = useState<string>();
	useLayoutEffect(() => {
		// Use a page-owned scope, not the menu's: the menu can close as soon as the job is handed off.
		const { context, cancel } = withCancel(BACKGROUND_CONTEXT);
		const pending = new Set<SessionId>();
		const start = (session: SessionId) => {
			if (pending.has(session)) return;
			pending.add(session);
			setError(undefined);
			void host.root(async (ctx) => {
				const workspace = await ctx.get(Workspace, { workspace: session });
				const rename = withTicks(workspace, "rename");
				if (rename === undefined) throw forbidden("You don’t have permission to rename this session.");
				const before = rename.info.value.name;
				const worker = await ctx.get(SessionTitle, { session });
				const generate = withTicks(worker, "configure");
				if (generate === undefined) throw forbidden("You don’t have permission to generate a title for this session.");
				const name = await generate.generate({}, ctx);
				if (rename.info.value.name !== before) {
					throw invalid("args", "The title changed while generating; the newer title was kept.");
				}
				await rename.setName({ name }, ctx);
			}, context).catch((cause: unknown) => {
				if (!context.abortSignal?.aborted) setError(cause instanceof Error ? cause.message : String(cause));
			}).finally(() => pending.delete(session));
		};
		startNaming = start;
		return () => {
			if (startNaming === start) startNaming = undefined;
			cancel();
		};
	}, [host]);
	return error === undefined ? null : (
		<div className={styles.error}>
			<ErrorLine text={t("failed", error)} />
			<IconButton aria-label={t("dismiss")} onClick={() => setError(undefined)}><CloseIcon /></IconButton>
		</div>
	);
}

export default defineFacet((_host, self) => {
	pageHold(self, MenuAccess);
	self.contribute(Translations, messages.translations);
	self.contribute(CodingRailActions, [{
		id: naming.id("generate"),
		title: messages.message("generate"),
		icon: AutoAwesomeIcon,
		order: 31,
		appliesTo: (row) => row.kind === "workspace" && row.workspaceKind === SessionWorkspace.name,
		run: async (row) => {
			if (row.kind !== "workspace" || row.workspaceKind !== SessionWorkspace.name) return;
			if (!startNaming) throw invalid("args", "The session menu is still loading.");
			startNaming(row.workspace as SessionId);
		},
	}]);
});
