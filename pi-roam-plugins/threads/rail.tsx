import { Button, IconButton, SideNavigation, Stack } from "@earendil-works/elanor-react";
import type { KindName, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { AddIcon, AddThing, Menu, MoreHorizIcon, useLinks, useMessages } from "@earendil-works/pi-roam/v1/web";
import type { RailModel } from "@earendil-works/pi-roam/v1/web/coding";
import { RailRowView } from "@earendil-works/pi-roam/v1/web/coding";
import { useCallback, useMemo, useState } from "react";
import { useLastProject } from "./last-project.ts";
import { useMarksForMenus } from "./marks-held.ts";
import { messages } from "./messages.ts";
import { SnoozeSheet } from "./snooze-sheet.tsx";
import styles from "./threads.module.css";
import { Threads } from "./threads.tsx";
export function ThreadsRail({ model }: { readonly model: RailModel }) {
	const { t } = useMessages(messages);
	const inboxModel = useMemo<RailModel>(
		() => ({
			...model,
			menus: {
				...model.menus,
				menu(row, levels) {
					const menu = model.menus.menu(row, levels);
					return menu.kind === "ready"
						? { ...menu, end: menu.end.filter((i) => i.id !== "pi.coding.archive") }
						: menu;
				},
			},
		}),
		[model],
	);
	const { root, sections } = model;
	const [first, ...others] = sections
		.filter(({ slot }) => slot === "header")
		.map(({ part, component: Section }) => <Section key={part} model={model} root={root} />);
	useMarksForMenus();
	return (
		<nav aria-label={t("rail")} className={styles.rail} data-coding-rail={root}>
			<Stack align="stretch" className={styles.actions} data-coding-rail-actions="" direction="column">
				<New model={model} />
				{first}
				{others}
			</Stack>
			<Stack className={styles.browse} align="stretch" gap="small" data-coding-browse="">
				{model.thingsShown === "all" && <Things model={model} place={root} />}
				<Threads model={inboxModel} />
			</Stack>
			<SnoozeSheet />
		</nav>
	);
}

/**
 * "+ New": the start screen, at the project of the person's last session or else at the root; where neither makes
 * sessions, the add sheet, which its ⋯ opens anywhere.
 */
function New({ model }: { readonly model: RailModel }) {
	const { t } = useMessages(messages);
	const { root } = model;
	const links = useLinks();
	const answer = model.source.useFacts(root);
	const facts = answer.kind === "ready" ? answer.value : undefined;
	const last = useLastProject(root);
	const lastAnswer = model.source.useFacts(last);
	const lastFacts = lastAnswer.kind === "ready" ? lastAnswer.value : undefined;
	const [adding, setAdding] = useState(false);
	// The start screen has no public link: `~new/<place>` is the coding app's own address for it.
	const start = useCallback(
		(place: WorkspaceId) =>
			links.open({ kind: "workspace", workspace: root }, { kind: "piece", piece: ["~new", place] }),
		[links, root],
	);
	const instead = useMemo(
		() => new Map<KindName, (place: WorkspaceId) => void>([[SessionWorkspace.name, start]]),
		[start],
	);
	if (!model.offersAny(facts)) return null;
	const startsAt = lastFacts?.makes.includes(SessionWorkspace.name)
		? last
		: facts?.makes.includes(SessionWorkspace.name)
			? root
			: undefined;
	return (
		<Stack align="center" className={styles.new} direction="row">
			<Button
				className={styles.newButton}
				data-coding-new=""
				hierarchy="tertiary"
				iconStart={<AddIcon />}
				onClick={() => (startsAt === undefined ? setAdding(true) : start(startsAt))}
			>
				{t("new")}
			</Button>
			<Menu.Root>
				<Menu.Trigger render={<IconButton aria-label={t("newMore")} density="compact" hierarchy="tertiary" />}>
					<MoreHorizIcon />
				</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner align="end" sideOffset={4}>
						<Menu.Popup>
							<Menu.Item closeOnClick icon={<AddIcon />} onClick={() => setAdding(true)}>
								{t("newAny")}
							</Menu.Item>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
			{adding ? (
				<AddThing
					instead={instead}
					onAdded={() => setAdding(false)}
					onClose={() => setAdding(false)}
					opens
					workspace={root}
				/>
			) : null}
		</Stack>
	);
}
function Things({ model, place }: { model: RailModel; place: WorkspaceId }) {
	const path = place === model.root ? model.rootPath : [...model.rootPath, place];
	const things = model.things(place, path, model.source.useThings(place), model.source.useGrouping());
	if (things.kind !== "ready") return null;
	const rows = [...things.content, ...things.here.flatMap((g) => g.rows), ...things.above.flatMap((g) => g.rows)];
	return (
		<SideNavigation.Root aria-label="Things">
			<SideNavigation.List>
				{rows.map((row) => (
					<SideNavigation.Item key={row.thing}>
						<RailRowView row={row} model={model} />
					</SideNavigation.Item>
				))}
			</SideNavigation.List>
		</SideNavigation.Root>
	);
}
