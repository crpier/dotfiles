// The Threads tab's groups: Pinned and the Inbox at the top, the rest at the bottom. All are read while folded too, for
// the counts on their headers; a list has no count of its own, so one with pages left shows how many it has read, and
// a +.
import { Button, SideNavigation, Text } from "@earendil-works/elanor-react";
import { bool, type Context, MyMarks, nullable, type SelectionRow, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import {
	ErrorLine,
	KeyboardArrowDownIcon,
	NotAvailable,
	type PagedHold,
	useAction,
	useHeld,
	useMessages,
	usePageSlot,
	useSelection,
} from "@earendil-works/pi-roam/v1/web";
import type { RailModel } from "@earendil-works/pi-roam/v1/web/coding";
import { type ReactNode, useEffect, useId, useRef } from "react";
import {
	PinnedSessions,
	PinOrder,
	ReturnedSessions,
	RevivedSessions,
	SettledSessions,
	SnoozedSessions,
	UnfiledSessions,
	WorkingSessions,
} from "./contract.ts";
import { giveBack, settleIdle } from "./filing.ts";
import { filingOf, type Group, grouped, groupOf, inactive, nextWake, returnedAt, type Waiting } from "./grouping.ts";
import { heldMarks } from "./marks-held.ts";
import { messages } from "./messages.ts";
import { threadsPlugin } from "./plugin.ts";
import { SessionRow } from "./session-row.tsx";
import { SidebarShortcuts } from "./sidebar-shortcuts.tsx";
import styles from "./threads.module.css";
import { useNow } from "./use-now.ts";
import { useWaiting } from "./use-waiting.ts";
import { threadsWeb } from "./web-plugin.ts";

type Row = SelectionRow<WorkspaceId>;
type List<Of = Row> = PagedHold<Of>;
type More = (ctx: Context) => Promise<unknown>;

/** The lists' screen: the rail's own, so moving about in the app opens no new list. */
export const SCREEN = { screen: threadsPlugin.id("rail") };
const NO_READ = [] as const;

/** The person's folds, kept on this device; `null`: as the group starts. */
const Folds = threadsWeb.pageSlot<boolean | null>("fold", {
	initial: null,
	stored: { version: 1, schema: nullable(bool()) },
});

const rowsOf = <Of,>(list: List<Of>): readonly Of[] => (list.kind === "ready" ? list.rows : []);

/** Loads the next page of each of `lists` that has one; `undefined`: none has. */
function moreOf(...lists: readonly List<unknown>[]): More | undefined {
	const left = lists.flatMap((list) => (list.kind === "ready" && list.moreAfter ? [list.more] : []));
	return left.length === 0 ? undefined : (ctx) => Promise.all(left.map((more) => more(ctx)));
}

// The command also reads these selections when the sidebar is collapsed.
export function useThreadLists(root: WorkspaceId) {
	const options = { workspace: root, ...SCREEN };
	const unfiled = useSelection(UnfiledSessions, options);
	const returned = useSelection(ReturnedSessions, options);
	const revived = useSelection(RevivedSessions, options);
	const pinned = useSelection(PinnedSessions, options);
	const working = useSelection(WorkingSessions, options);
	const snoozed = useSelection(SnoozedSessions, options);
	const settled = useSelection(SettledSessions, options);
	const { waiting, ready } = useWaiting();
	const lists = [unfiled, returned, revived, pinned, working, snoozed];
	const rows = [...lists, settled].flatMap(rowsOf);
	const now = useNow(nextWake(rowsOf(snoozed), Date.now()));
	const groups = grouped(rows, waiting, now);
	const pinFold = useFold(root, "pinned");
	const workingFold = useFold(root, "working");
	return {
		unfiled,
		returned,
		revived,
		pinned,
		working,
		snoozed,
		settled,
		waiting,
		ready,
		lists,
		rows,
		now,
		groups,
		pinFold,
		workingFold,
	};
}

export function Threads({ model }: { readonly model: RailModel }) {
	const { t } = useWords();
	const { root } = model;

	const {
		unfiled,
		returned,
		revived,
		pinned,
		working,
		snoozed,
		settled,
		waiting,
		ready,
		lists,
		rows,
		now,
		groups,
		pinFold,
		workingFold,
	} = useThreadLists(root);
	useInactivity(rows, ready, waiting, now);
	useReturns(rowsOf(snoozed), waiting, now);
	const snoozedFold = useFold(root, "snoozed");
	const settledFold = useFold(root, "settled");
	if (unfiled.kind === "unavailable") return <NotAvailable />;
	const failed = lists.find((list) => list.kind === "failed");
	const shared = { model, now, waiting };
	const moreInbox = moreOf(unfiled, returned, revived);
	const settledRows = groups.settled;
	const sidebarRows = [
		...(pinFold.open ? groups.pinned : []),
		...groups.inbox,
		...(workingFold.open ? groups.working : []),
		...(snoozedFold.open ? groups.snoozed : []),
		...(settledFold.open && settled.kind === "ready" ? settledRows : []),
	];
	return (
		<>
			<SidebarShortcuts rows={sidebarRows} />
			<ErrorLine text={failed?.kind === "failed" ? failed.error : undefined} />
			<div className={styles.groups} data-coding-pinned={root}>
				{groups.pinned.length === 0 ? null : (
					<Fold count={groups.pinned.length} fold={pinFold} group="pinned" more={moreOf(pinned)}>
						<Rows {...shared} rows={groups.pinned} />
					</Fold>
				)}
			</div>
			<div className={`${styles.groups} ${styles.places}`} data-coding-places={root}>
				<section aria-label={t("inbox")} data-threads-group="inbox">
					<Rows {...shared} rows={groups.inbox} />
					{moreInbox === undefined ? null : <MoreButton more={moreInbox} />}
				</section>
				<div className={`${styles.groups} ${styles.bottom}`}>
					{groups.working.length === 0 ? null : (
						<Fold count={groups.working.length} fold={workingFold} group="working" more={moreOf(working)}>
							<Rows {...shared} rows={groups.working} />
						</Fold>
					)}
					{groups.snoozed.length === 0 ? null : (
						<Fold count={groups.snoozed.length} fold={snoozedFold} group="snoozed" more={moreOf(snoozed)}>
							<Rows {...shared} rows={groups.snoozed} />
						</Fold>
					)}
					<Fold count={settledRows.length} fold={settledFold} group="settled" more={moreOf(settled)}>
						<Listed empty={t("settledEmpty")} list={settled} none={settledRows.length === 0}>
							<Rows {...shared} rows={settledRows} />
						</Listed>
					</Fold>
				</div>
			</div>
		</>
	);
}

const useWords = () => useMessages(messages);

/** Stores each snooze that is over as a return, once: the group already shows it, and a refused write isn't repeated. */
function useReturns(rows: readonly Row[], waiting: Waiting, now: number): void {
	const hold = useHeld(MyMarks, {}, NO_READ);
	const marks = hold.kind === "ready" ? hold.held : undefined;
	const { overlap } = useAction(marks);
	const asked = useRef(new Set<string>());
	useEffect(() => {
		if (marks === undefined) return;
		for (const row of rows) {
			const at = returnedAt(row, waiting.get(row.row), now);
			const key = `${row.row} ${filingOf(row).until}`;
			if (at === undefined || asked.current.has(key)) continue;
			asked.current.add(key);
			void overlap((ctx) => giveBack((args, each) => marks.plain.set(args, each), row.row, at, ctx));
		}
	}, [marks, overlap, rows, waiting, now]);
}

/** The groups under a fold; the Inbox has none. */
type Folded = Exclude<Group, "inbox">;

function useFold(root: WorkspaceId, group: Folded) {
	const [chosen, setChosen] = usePageSlot(Folds, `${root} ${group}`);
	const open = chosen ?? (group === "pinned" || group === "working");
	return { open, toggle: () => setChosen(!open) };
}

/** A group under its fold: its name, how many it shows, and More below its rows. */
function Fold({
	fold,
	group,
	count,
	more,
	children,
}: {
	readonly fold: ReturnType<typeof useFold>;
	readonly group: Folded;
	readonly count?: number;
	readonly more?: More | undefined;
	readonly children: ReactNode;
}) {
	const { t } = useWords();
	const label = useId();
	const { open, toggle } = fold;
	return (
		<section aria-labelledby={label} data-threads-group={group}>
			<Button aria-expanded={open} className={styles.fold} hierarchy="tertiary" onClick={toggle}>
				<span id={label}>{t(group)}</span>
				{count === undefined || count === 0 ? null : (
					<span className={styles.count}>{more === undefined ? count : `${count}+`}</span>
				)}
				<span aria-hidden className={styles.chevron}>
					<KeyboardArrowDownIcon />
				</span>
			</Button>
			{open ? children : null}
			{open && more !== undefined ? <MoreButton more={more} /> : null}
		</section>
	);
}

function MoreButton({ more }: { readonly more: More }) {
	const { t } = useWords();
	const action = useAction();
	return (
		<>
			<Button className={styles.more} hierarchy="tertiary" onClick={() => void action.run(more)}>
				{t("more")}
			</Button>
			<ErrorLine text={action.error} />
		</>
	);
}

function Note({ text }: { readonly text: string }) {
	return <Text className={styles.note}>{text}</Text>;
}

type RowsProps = {
	readonly model: RailModel;
	readonly now: number;
	readonly waiting: Waiting;
};

function Rows({ rows, now, waiting, ...shared }: RowsProps & { readonly rows: readonly Row[] }) {
	const move = useAction();
	const drag = useRef<WorkspaceId | null>(null);
	return (
		<>
			<ErrorLine text={move.error} />
			<SideNavigation.Root
				onDragStart={(event) => {
					const id = (event.target as HTMLElement).closest<HTMLElement>("[data-threads-row]")?.dataset.threadsRow;
					drag.current = rows.find((r) => r.row === id && filingOf(r).pinned)?.row ?? null;
				}}
				onDragEnd={() => {
					drag.current = null;
				}}
				onDragOver={(e) => {
					if (drag.current) e.preventDefault();
				}}
				onDrop={(e) => {
					if (!drag.current) return;
					e.preventDefault();
					const target = (e.target as HTMLElement).closest<HTMLElement>("[data-threads-row]")?.dataset.threadsRow;
					const from = rows.findIndex((r) => r.row === drag.current);
					const to = rows.findIndex((r) => r.row === target);
					drag.current = null;
					if (from < 0 || to < 0 || from === to || !rows.every((r) => filingOf(r).pinned)) return;
					const ordered = rows.slice();
					ordered.splice(to, 0, ...ordered.splice(from, 1));
					const base = Date.now();
					void move.run(async (ctx) => {
						const set = heldMarks();
						for (const [i, r] of ordered.entries())
							await set({ workspace: r.row, row: r.row, mark: PinOrder.name, value: base - i }, ctx);
					});
				}}
			>
				<SideNavigation.List className={styles.list}>
					{rows.map((row) => {
						const asked = waiting.get(row.row);
						const group = groupOf(row, asked, now);
						return <SessionRow {...shared} asks={asked !== undefined} group={group} key={row.row} row={row} />;
					})}
				</SideNavigation.List>
			</SideNavigation.Root>
		</>
	);
}

/** A list's rows, or why there are none; `none`: none of those read belong to the group. */
function Listed({
	list,
	none,
	empty,
	children,
}: {
	readonly list: List<unknown>;
	readonly none: boolean;
	readonly empty: string;
	readonly children: ReactNode;
}) {
	if (list.kind === "loading") return null;
	if (list.kind === "unavailable") return <NotAvailable />;
	if (list.kind === "failed") return <ErrorLine text={list.error} />;
	return none && !list.moreAfter ? <Note text={empty} /> : children;
}

function useInactivity(rows: readonly Row[], ready: boolean, waiting: Waiting, now: number) {
	const hold = useHeld(MyMarks, {}, NO_READ);
	const marks = hold.kind === "ready" ? hold.held : undefined;
	const { overlap } = useAction(marks);
	const busy = useRef(new Set<WorkspaceId>());
	useEffect(() => {
		if (!marks || !ready) return;
		for (const row of rows) {
			if (busy.current.has(row.row) || !inactive(row, waiting.get(row.row), now)) continue;
			busy.current.add(row.row);
			void overlap((ctx) => settleIdle((args, c) => marks.plain.set(args, c), row.row, row, ctx)).finally(() =>
				busy.current.delete(row.row),
			);
		}
	}, [marks, overlap, ready, rows, waiting, now]);
}
