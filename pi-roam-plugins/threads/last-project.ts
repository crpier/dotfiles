// Where "+ New" starts: the project of the session the person made last. A row doesn't say who made it, but its access
// list does: making a session gives a person a row of their own on it, and one an agent made gives them none.
import type { WorkspaceId } from "@earendil-works/pi-roam/v1";
import { useMe, usePeople, useSelection } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useState } from "react";
import { MadeSessions } from "./contract.ts";
import { SCREEN } from "./threads.tsx";

const NONE: ReadonlySet<WorkspaceId> = new Set();

/**
 * The place at or below `root` of the last session the person made; `undefined` while it is looked up, and when none of
 * the newest sessions (the list's first page) is theirs.
 */
export function useLastProject(root: WorkspaceId): WorkspaceId | undefined {
	const me = useMe();
	const made = useSelection(MadeSessions, { workspace: root, ...SCREEN });
	const [others, setOthers] = useState(NONE);
	const newest = made.kind === "ready" ? made.rows.find(({ row }) => !others.has(row)) : undefined;
	const session = newest?.row;
	// One access list at a time, the newest session's first; with no session left it is the root's, which goes unread.
	const people = usePeople(session ?? root);
	const mine =
		me?.kind !== "person" || people.kind !== "ready"
			? undefined
			: people.rows.some(({ party, rowHere }) => rowHere && party.kind === "person" && party.person === me.person);
	useEffect(() => {
		if (session !== undefined && mine === false) setOthers((known) => new Set(known).add(session));
	}, [session, mine]);
	return mine === true ? newest?.parent : undefined;
}
