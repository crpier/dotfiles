import { IconButton, SideNavigation } from "@earendil-works/elanor-react";
import { type Context, type SelectionRow, sessionOf, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { CheckIcon, ErrorLine, InboxIcon, useAction, useMessages } from "@earendil-works/pi-roam/v1/web";
import { type RailModel, RailRowView } from "@earendil-works/pi-roam/v1/web/coding";
import { TimeAgo, useConversationLocation } from "@earendil-works/pi-roam/v1/web/sessions";
import { createContext, memo, type ReactNode, useContext, useMemo } from "react";
import { askAfterMenu } from "./asking.ts";
import { giveBack, settle, snooze } from "./filing.ts";
import { filingOf, type Group } from "./grouping.ts";
import { ClockIcon } from "./icons.tsx";
import { heldMarks } from "./marks-held.ts";
import { messages } from "./messages.ts";
import { endOf, wakeLabel } from "./presets.ts";
import { railRowOf } from "./rail-rows.ts";
import styles from "./session-row.module.css";
import { language } from "./snooze-choices.ts";
import { SnoozeMenu } from "./snooze-menu.tsx";

type Row = SelectionRow<WorkspaceId>;

const Detail = createContext<ReactNode>(null);
function RowDetail() {
	return useContext(Detail);
}

/** One row, made again only when what it shows changes. */
export const SessionRow = memo(function SessionRow({
	model,
	row,
	group,
	asks,
}: {
	readonly model: RailModel;
	readonly row: Row;
	readonly group: Group;
	readonly asks: boolean;
}) {
	const railRow = useMemo(() => railRowOf(row), [row]);
	// Keep Pi Roam's own layout, selection, menu and live session marks.
	const rowModel = useMemo<RailModel>(
		() => ({
			...model,
			look(r) {
				const look = model.look(r);
				return { ...look, line: RowDetail, mark: asks || group === "snoozed" ? undefined : look.mark };
			},
		}),
		[model, asks, group],
	);
	const action = useAction();
	const run = (work: (ctx: Context) => Promise<void>) => void action.run(work);
	return (
		<SideNavigation.Item>
			<div className={styles.row} data-threads-row={row.row}>
				<Detail.Provider value={<Status asks={asks} group={group} row={row} />}>
					<RailRowView model={rowModel} row={railRow} />
				</Detail.Provider>
				<Place row={row} model={model} />
				<span className={styles.quick}>
					<Quick busy={action.pending} group={group} row={row} run={run} />
				</span>
			</div>
			<ErrorLine text={action.error} />
		</SideNavigation.Item>
	);
});

/** What the session is at, or how long ago it last was at something. */
function Status({ row, group, asks }: { readonly row: Row; readonly group: Group; readonly asks: boolean }) {
	const { t } = useMessages(messages);
	if (group === "snoozed") {
		const at = wakeLabel(filingOf(row).until, Date.now(), language());
		return (
			<span className={styles.word} title={at === undefined ? t("wakesNever") : t("wakesAt", at)}>
				<ClockIcon />
				{at}
			</span>
		);
	}
	if (asks)
		return (
			<span className={styles.word} data-tone="warning">
				{t("needsYou")}
			</span>
		);
	return <TimeAgo at={row.touchedAt} />;
}

type QuickProps = {
	readonly row: Row;
	readonly group: Group;
	readonly busy: boolean;
	readonly run: (work: (ctx: Context) => Promise<void>) => void;
};

/** The buttons under a pointer: Snooze and Settle, or the way back from either. Settle waits for a run to end. */
function Quick({ row, group, busy, run }: QuickProps) {
	const { t } = useMessages(messages);
	const session = row.row;
	const failed = row.attention === "failed";
	if (group === "snoozed" || group === "settled")
		return (
			<IconButton
				className={styles.button}
				density="compact"
				disabled={busy}
				hierarchy="tertiary"
				aria-label={t(group === "snoozed" ? "wake" : "unsettle")}
				onClick={() => run((ctx) => giveBack(heldMarks(), session, Date.now(), ctx))}
			>
				<InboxIcon />
			</IconButton>
		);
	return (
		<>
			<SnoozeMenu
				busy={busy}
				choose={(time) => run((ctx) => snooze(heldMarks(), session, failed, endOf(time, Date.now()), ctx))}
				className={styles.button}
				custom={() => askAfterMenu({ session, name: row.name, failed, custom: true })}
				name={row.name}
			/>
			{row.attention === "working" ? null : (
				<IconButton
					aria-label={t("settleNow", row.name)}
					className={styles.button}
					density="compact"
					disabled={busy}
					hierarchy="tertiary"
					title={t("settle")}
					onClick={() => run((ctx) => settle(heldMarks(), session, row, ctx))}
				>
					<CheckIcon />
				</IconButton>
			)}
		</>
	);
}

/** The directory is independent of the status slot, which disappears while working. */
function Place({ row, model }: { row: Row; model: RailModel }) {
	const parent = model.source.useName(row.parent);
	const where = useConversationLocation(sessionOf(row.row), undefined);
	const folder = where.kind === "ready" ? where.chosen?.folder : undefined;
	const name = folder?.split(/[/\\]/).filter(Boolean).at(-1);
	const project = row.parent !== model.root && parent.kind === "ready" ? parent.value : undefined;
	const label = name && name !== row.row ? name : project;
	return label ? (
		<span className={styles.place} data-thread-place="" title={folder ?? label}>
			{label}
		</span>
	) : null;
}
