import { MyMarks, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	type Command,
	homePath,
	navigate,
	TaskAltIcon,
	useAction,
	useCommand,
	useHeld,
	useLinks,
	useWatch,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { useRoute } from "@earendil-works/pi-roam/v1/web/kit";
import { useLayoutEffect, useRef } from "react";
import { onSettled, settle } from "./filing.ts";
import { afterSettle, groupOf } from "./grouping.ts";
import { messages } from "./messages.ts";
import { threadsPlugin } from "./plugin.ts";
import { useThreadLists } from "./threads.tsx";

export const SettleSession: Command = {
	id: threadsPlugin.id("settle-session"),
	title: messages.message("settleSession"),
	icon: TaskAltIcon,
	keys: ["ctrl+shift+s"],
};

// Follow the open session, not a hovered row. This also works with a collapsed sidebar.
export function SettleHold() {
	const route = useRoute();
	if (
		route.kind !== "target" ||
		route.target.kind !== "workspace" ||
		(route.face.kind !== "none" && (route.face.kind !== "app" || route.face.app !== "pi.coding.app"))
	)
		return null;
	const id = route.target.workspace;
	const place = route.path.at(-2);
	const start = homePath(place ? ["~new", place] : [], route.face.kind === "app" ? route.face.app : undefined);
	return <CurrentSession key={id} id={id} root={route.path[0] ?? id} start={start} />;
}
const INFO = ["info"] as const;
const NONE = [] as const;
function CurrentSession({ id, root, start }: { id: WorkspaceId; root: WorkspaceId; start: string }) {
	const { groups, pinFold, workingFold } = useThreadLists(root);
	const { open } = useLinks();
	const next = afterSettle(id, groups, pinFold.open, workingFold.open);
	const destination = useRef(next);
	useLayoutEffect(() => {
		destination.current = next;
	}, [next]);
	useLayoutEffect(
		() =>
			onSettled(id, () => {
				// Capture before the mark is written: the session will move to Settled during the write.
				const target = destination.current;
				return () => (target === undefined ? navigate(start) : open({ kind: "workspace", workspace: target }));
			}),
		[id, start, open],
	);
	const own = useWorkspace(id, INFO);
	const info = own.kind === "ready" ? own.held.data.info : undefined;
	const parent = useWorkspace(info?.kind === SessionWorkspace.name ? (info.parent ?? undefined) : undefined, NONE);
	const children = useWatch(parent.kind === "ready" ? parent.held.plain.children : undefined);
	const facts = children?.rows.find((r) => r.workspace === id)?.presence;
	const hold = useHeld(MyMarks, {}, NONE);
	const marks = hold.kind === "ready" ? hold.held.plain : undefined;
	const action = useAction(marks);
	useCommand(
		SettleSession,
		marks &&
			facts?.kind === "present" &&
			facts.attention !== "working" &&
			groupOf(facts, undefined, Date.now()) !== "settled" &&
			!action.pending
			? () => action.run((ctx) => settle((args, c) => marks.set(args, c), id, facts, ctx))
			: undefined,
	);
	return null;
}
