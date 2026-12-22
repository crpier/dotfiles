// Sessions as the coding rail's rows, both ways.
import type { SelectionRow, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import type { RailRow } from "@earendil-works/pi-roam/v1/web/coding";
import type { SessionFacts } from "./grouping.ts";

/** The rows the Threads tab drew: the coding app offers its own Pin on the project tree's rows, never on these. */
const ours = new WeakSet<RailRow>();

export function railRowOf(row: SelectionRow<WorkspaceId>): RailRow {
	const { touchedAt, attention, summary, marks } = row;
	const made: RailRow = {
		kind: "workspace",
		workspace: row.row,
		workspaceKind: row.kind,
		name: row.name,
		path: [row.parent, row.row],
		presence: { kind: "present", touchedAt, attention, summary, marks },
		access: undefined,
	};
	ours.add(made);
	return made;
}

export const drawnInThreads = (row: RailRow): boolean => ours.has(row);

/** A session row's facts; `undefined` for any other row, and for a session the reader isn't in. */
export function sessionFacts(row: RailRow): SessionFacts | undefined {
	if (row.kind !== "workspace" || row.workspaceKind !== SessionWorkspace.name) return undefined;
	return row.presence.kind === "present" ? row.presence : undefined;
}
