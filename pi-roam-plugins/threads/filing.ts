// Filing a session: its marks, written one after another (`MyMarks` sets one a call). `Filed` goes first, so a write
// that stops halfway leaves the session in a list that shows it (see `groupOf` for a snooze with no time yet).
import type { Context, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { FailedBefore, Filed, FiledAt, Pinned, PinOrder, SnoozedUntil } from "./contract.ts";
import type { SessionFacts } from "./grouping.ts";

/** The one call of `MyMarks` used here. */
export type SetMark = (
	args: {
		readonly workspace: WorkspaceId;
		readonly row: WorkspaceId;
		readonly mark: string;
		readonly value: boolean | number | string;
	},
	ctx: Context,
) => Promise<unknown>;

type Change = readonly [mark: { readonly name: string }, value: boolean | number | string];

async function write(set: SetMark, session: WorkspaceId, changes: readonly Change[], ctx: Context): Promise<void> {
	for (const [mark, value] of changes) await set({ workspace: session, row: session, mark: mark.name, value }, ctx);
}

export function snooze(set: SetMark, session: WorkspaceId, failed: boolean, until: number, ctx: Context) {
	return write(
		set,
		session,
		[
			[FailedBefore, failed],
			[Filed, "snoozed"],
			[FiledAt, Date.now()],
			[SnoozedUntil, until],
		],
		ctx,
	);
}

// Only the active session registers a destination. Capture the registration before
// writing so a later navigation (even back to the same session) wins the race.
let active: { id: WorkspaceId; plan: () => () => void } | undefined;
export function onSettled(id: WorkspaceId, plan: () => () => void) {
	const entry = { id, plan };
	active = entry;
	return () => {
		if (active === entry) active = undefined;
	};
}

/** Settles it; as in T3 Code, that ends its snooze and its pin. */
export async function settle(set: SetMark, session: WorkspaceId, facts: SessionFacts, ctx: Context) {
	const opened = active;
	const leave = opened?.id === session ? opened.plan() : undefined;
	await write(
		set,
		session,
		[
			[Filed, "settled"],
			// Never before its newest message, whose time is another machine's clock.
			[FiledAt, Math.max(Date.now(), facts.touchedAt)],
			[SnoozedUntil, 0],
			[Pinned, false],
		],
		ctx,
	);
	if (active === opened) leave?.();
}

/** Back to the Inbox, standing at `at`. */
export function giveBack(set: SetMark, session: WorkspaceId, at: number, ctx: Context) {
	return write(
		set,
		session,
		[
			[Filed, "returned"],
			[FiledAt, at],
			[SnoozedUntil, 0],
		],
		ctx,
	);
}

export function pin(set: SetMark, session: WorkspaceId, pinned: boolean, ctx: Context) {
	return write(
		set,
		session,
		[
			[PinOrder, pinned ? Date.now() : 0],
			[Pinned, pinned],
		],
		ctx,
	);
}

// A message arriving during the write must still count as newer than this settlement.
export function settleIdle(set: SetMark, session: WorkspaceId, facts: SessionFacts, ctx: Context) {
	return write(
		set,
		session,
		[
			[FiledAt, Math.max(1, facts.touchedAt)],
			[Filed, "settled"],
		],
		ctx,
	);
}
