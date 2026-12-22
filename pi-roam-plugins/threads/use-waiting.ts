// The sessions with a request the person can answer now, read again whenever their request inbox changes.
import { type RequestId, RequestInbox, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { useAction, useHeld } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useState } from "react";
import type { Waiting } from "./grouping.ts";

const NONE: Waiting = new Map();
const PAGE = 100;

export function useWaiting() {
	const hold = useHeld(RequestInbox, {}, ["revision"]);
	const held = hold.kind === "ready" ? hold.held : undefined;
	const revision = held?.data.revision;
	const { overlap } = useAction(held);
	const [result, setResult] = useState<{ waiting: Waiting; revision: typeof revision }>();
	useEffect(() => {
		if (held === undefined) return;
		let current = true;
		void overlap(async (ctx) => {
			const sessions = new Map<WorkspaceId, number>();
			let after: RequestId | undefined;
			do {
				const page = await held.plain.actionablePage(
					{ limit: PAGE, ...(after === undefined ? {} : { after }) },
					ctx,
				);
				for (const { conversation, workspace, raisedAt } of page.rows) {
					const session = (conversation?.session ?? workspace) as WorkspaceId;
					sessions.set(session, Math.max(raisedAt, sessions.get(session) ?? 0));
				}
				after = page.next;
			} while (after !== undefined && current);
			return sessions;
		}).then((read) => {
			if (current && read.kind === "done") setResult({ waiting: read.value, revision });
		});
		return () => {
			current = false;
		};
	}, [held, revision, overlap]);
	return {
		waiting: result?.waiting ?? NONE,
		ready: held !== undefined && result !== undefined && result.revision === revision,
	};
}
