// Which group a session is in, as T3 Code sorts its threads: snoozed, settled, pinned, working, else the Inbox.
import type { SelectionRow, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { FailedBefore, Filed, FiledAt, Pinned, PinOrder, SnoozedUntil } from "./contract.ts";

export type Group = "pinned" | "inbox" | "working" | "snoozed" | "settled";

/** What a row's group is read from; a `SelectionRow` and a present rail row both are one. */
export type SessionFacts = Pick<SelectionRow, "touchedAt" | "attention" | "marks">;

/** The sessions waiting on the person, each with its newest open request's time. */
export type Waiting = ReadonlyMap<WorkspaceId, number>;

/** How the person filed a session. A row holds only stored marks: a missing one is at its fallback. */
export function filingOf({ marks }: Pick<SessionFacts, "marks">) {
	const number = (name: string) => {
		const value = marks[name];
		return typeof value === "number" ? value : 0;
	};
	return {
		filed: marks[Filed.name] ?? "",
		at: number(FiledAt.name),
		until: number(SnoozedUntil.name),
		failedBefore: marks[FailedBefore.name] === true,
		order: number(PinOrder.name),
		pinned: marks[Pinned.name] === true,
	};
}

/**
 * Whether a snoozed session needs the person before its time: it asked something, or failed, since it was snoozed. An
 * answer alone never wakes it, and what was already open then was put off with it.
 */
function raisedHand(facts: SessionFacts, requestAt: number | undefined): boolean {
	const { at, failedBefore } = filingOf(facts);
	if (requestAt !== undefined && requestAt > at) return true;
	return facts.attention === "failed" && (!failedBefore || facts.touchedAt > at);
}

export function groupOf(facts: SessionFacts, requestAt: number | undefined, now: number): Group {
	const { filed, at, until, pinned } = filingOf(facts);
	if (filed === "snoozed" && until > now && !raisedHand(facts, requestAt)) return "snoozed";
	const settled = filed === "settled" && (at === 0 || facts.touchedAt <= at);
	if (settled && requestAt === undefined) return "settled";
	if (pinned) return "pinned";
	return facts.attention === "working" && requestAt === undefined ? "working" : "inbox";
}

/**
 * When a snoozed session came back, for one whose snooze is over but still stored; `undefined`: nothing to store.
 * `until` 0 is a snooze another page is still writing.
 */
export function returnedAt(facts: SessionFacts, requestAt: number | undefined, now: number): number | undefined {
	const { filed, until } = filingOf(facts);
	if (filed !== "snoozed" || until === 0 || groupOf(facts, requestAt, now) === "snoozed") return undefined;
	return Math.min(now, until);
}

/** When the next snooze of `rows` ends after `now`. */
export function nextWake(rows: readonly SessionFacts[], now: number): number | undefined {
	const times = rows.map((row) => filingOf(row).until).filter((until) => until > now);
	return times.length === 0 ? undefined : Math.min(...times);
}

/** `rows` (a session may be in several lists) by group, each in its group's order. */
export function grouped<R extends SessionFacts & { readonly row: WorkspaceId }>(
	rows: Iterable<R>,
	waiting: Waiting,
	now: number,
): Readonly<Record<Group, readonly R[]>> {
	const groups: Record<Group, R[]> = { pinned: [], inbox: [], working: [], snoozed: [], settled: [] };
	const seen = new Set<WorkspaceId>();
	for (const row of rows) {
		if (seen.has(row.row)) continue;
		seen.add(row.row);
		groups[groupOf(row, waiting.get(row.row), now)].push(row);
	}
	const newest = (time: (row: R) => number) => (a: R, b: R) => time(b) - time(a);
	groups.pinned.sort(newest((row) => filingOf(row).order || ("madeAt" in row ? Number(row.madeAt) : 0)));
	groups.working.sort(newest((row) => row.touchedAt));
	groups.inbox.sort(newest((row) => Math.max(inboxTime(row), waiting.get(row.row) ?? 0)));
	groups.snoozed.sort((a, b) => filingOf(a).until - filingOf(b).until);
	groups.settled.sort(newest((row) => filingOf(row).at));
	return groups;
}

/** A returned or just woken session stands where it came back, any other at its newest message. */
function inboxTime(facts: SessionFacts): number {
	const { filed, at, until } = filingOf(facts);
	if (filed === "returned") return Math.max(at, facts.touchedAt);
	return filed === "snoozed" ? Math.max(Math.min(until, Date.now()), facts.touchedAt) : facts.touchedAt;
}

export function inactive(row: SessionFacts, request: number | undefined, now: number) {
	const { filed, at, pinned } = filingOf(row);
	return (
		!pinned &&
		row.attention === "none" &&
		request === undefined &&
		filed !== "snoozed" &&
		groupOf(row, request, now) === "inbox" &&
		now - Math.max(row.touchedAt, at) >= 7 * 86_400_000
	);
}

/** Advance down the sidebar, wrapping once. Only use folded groups if no visible candidate remains. */
export function afterSettle(
	current: WorkspaceId,
	groups: Readonly<Record<Group, readonly { row: WorkspaceId }[]>>,
	pinsOpen: boolean,
	workingOpen: boolean,
) {
	const visible = [...(pinsOpen ? groups.pinned : []), ...groups.inbox, ...(workingOpen ? groups.working : [])];
	const index = visible.findIndex((r) => r.row === current);
	return (
		visible[index + 1] ??
		visible.find((r) => r.row !== current) ??
		groups.pinned.find((r) => r.row !== current) ??
		groups.working.find((r) => r.row !== current)
	)?.row;
}
