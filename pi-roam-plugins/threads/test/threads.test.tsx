// The groups on page stand-ins: a session that asks the person something leaves Working and Snoozed for the Inbox, and
// a snooze it ends is stored as a return.
import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import {
	allow,
	constant,
	BACKGROUND_CONTEXT as context,
	defineFacet,
	type EpochMs,
	RequestInbox,
	type RequestInboxPage,
	type SessionId,
	type Static,
	type WorkspaceId,
} from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { type PageStandIns, pageStandIns, type StandIn } from "@earendil-works/pi-roam/v1/testing/page";
import { command, componentOf, type Target, ViewHostProvider } from "@earendil-works/pi-roam/v1/web";
import { type RailModel, RailRowView } from "@earendil-works/pi-roam/v1/web/coding";
import { waitFor } from "@testing-library/dom";
import { Filed, FiledAt, SettledSessions, SnoozedSessions, SnoozedUntil, WorkingSessions } from "../contract.ts";
import { useMarksForMenus } from "../marks-held.ts";
import { INDEFINITE } from "../presets.ts";
import { SidebarSessionCommands } from "../sidebar-shortcuts.tsx";
import { Threads } from "../threads.tsx";

const pi = ids.workspace("pi");
const busy = ids.workspace("busy");
const asleep = ids.workspace("asleep");
const done = ids.workspace("done");
const project = ids.workspace("project");
const inProject = ids.workspace("in-project");
const SNOOZED_AT = 1000;

/** The person's request inbox: one open request of `session`, raised at `raisedAt`. */
function asking(session: WorkspaceId, raisedAt: number): StandIn {
	const row = {
		request: "r1",
		type: "question",
		workspace: session,
		place: "Root",
		asker: "Pi",
		why: "",
		input: null,
		description: "Which one?",
		rule: { kind: "first" },
		atLeast: "participant",
		raisedAt: raisedAt as EpochMs,
		expiresAt: (raisedAt + 1e9) as EpochMs,
		eligible: 1,
		answered: 0,
		canAnswer: true,
		canWithdraw: false,
		outcome: null,
		conversation: { session: session as unknown as SessionId, key: "main" },
	} as unknown as Static<typeof RequestInboxPage>["rows"][number];
	const page = async () => ({ rows: [row] });
	return {
		serve: (host) =>
			host.serve(
				RequestInbox,
				() => ({ revision: constant("1"), count: async () => 1, page, actionablePage: page }),
				{ admit: () => constant(allow({})) },
			),
	};
}

let page: PageStandIns;
const opened: Target[] = [];
const HOST = { open: (target: Target) => void opened.push(target) };
afterEach(() => page.close(context));

async function threadsWith(serve: readonly StandIn[]): Promise<void> {
	const session = { kind: SessionWorkspace.name };
	page = await pageStandIns(
		{
			tree: {
				workspace: pi,
				kind: ids.kind("pi.things.pi"),
				name: "Root",
				children: [
					{
						...session,
						workspace: busy,
						name: "Busy",
						facts: { attention: "working", touchedAt: 500 as EpochMs },
					},
					{
						...session,
						workspace: asleep,
						name: "Asleep",
						facts: { touchedAt: 500 as EpochMs },
						marks: { [Filed.name]: "snoozed", [FiledAt.name]: SNOOZED_AT, [SnoozedUntil.name]: INDEFINITE },
					},
					{
						...session,
						workspace: done,
						name: "Done",
						facts: { touchedAt: 500 as EpochMs },
						marks: { [Filed.name]: "settled", [FiledAt.name]: SNOOZED_AT },
					},
					{
						workspace: project,
						kind: ids.kind("pi.coding.project"),
						name: "😡 Wrath",
						children: [
							{
								...session,
								workspace: inProject,
								name: "In a project",
								facts: { attention: "working", touchedAt: 400 as EpochMs },
							},
						],
					},
				],
			},
			selections: [
				{ selection: WorkingSessions, workspace: pi, rows: [busy, inProject] },
				{ selection: SnoozedSessions, workspace: pi, rows: [asleep] },
				{ selection: SettledSessions, workspace: pi, rows: [done] },
			],
			serve,
			answers: () => null,
			facets: [
				{
					name: "crpier.threads",
					facet: defineFacet((_host, self) => {
						for (const shortcut of SidebarSessionCommands) command(self, shortcut);
					}),
				},
			],
			components: [
				componentOf(RailRowView, ({ row, model }) => {
					const Line = model.look(row).line;
					return (
						<>
							<span data-row="">{row.name}</span>
							<span data-detail="">{Line && <Line row={row} />}</span>
						</>
					);
				}),
			],
			builtIns: ["things", "transcript", "mentions", "preferences"],
		},
		context,
	);
	// The groups read only the model's root and its places' names; the first line's view is the test's.
	const source = {
		useName: (place: WorkspaceId) => ({ kind: "ready", value: place === project ? "😡 Wrath" : "Root" }),
	};
	page.render(<Rail model={{ root: pi, source, look: () => ({}) } as unknown as RailModel} />);
	await waitFor(() => assert.ok(document.querySelector("[data-row]") !== null));
}

/** The groups with the marks held for their buttons, as the rail holds them. */
function Rail({ model }: { readonly model: RailModel }) {
	useMarksForMenus();
	return (
		<ViewHostProvider value={HOST}>
			<Threads model={model} />
		</ViewHostProvider>
	);
}

const marksSet = () =>
	page.log.calls
		.map(({ args }) => args as { readonly row: string; readonly mark: string; readonly value: unknown })
		.filter(({ mark }) => mark !== undefined);

const namesIn = (group: string) =>
	[...document.querySelectorAll(`[data-threads-group="${group}"] [data-row]`)].map((row) => row.textContent);

it("moves a working session that asks something to the Inbox, and leaves the snoozed one asleep", async () => {
	await threadsWith([asking(busy, SNOOZED_AT + 1)]);
	await waitFor(() => assert.deepEqual(namesIn("inbox"), ["Busy"]));
	assert.deepEqual(namesIn("working"), ["In a project"]);
	assert.ok(document.querySelector('[data-threads-group="snoozed"]') !== null);
});

it("shows the Inbox without a fold, and the groups from Working on together under theirs", async () => {
	await threadsWith([]);
	await waitFor(() => assert.deepEqual(namesIn("working"), ["Busy", "In a project"]));
	const folds = [...document.querySelectorAll("[data-threads-group]:has(> [aria-expanded])")];
	assert.deepEqual(
		folds.map((group) => group.getAttribute("data-threads-group")),
		["working", "snoozed", "settled"],
	);
	assert.equal(new Set(folds.map((group) => group.parentElement)).size, 1);
	const inbox = document.querySelector('[data-threads-group="inbox"]');
	assert.equal(inbox?.getAttribute("aria-label"), "Inbox");
	assert.notEqual(inbox?.parentElement, folds[0]?.parentElement);
});

it("counts the settled sessions while their group is folded", async () => {
	await threadsWith([]);
	const header = () => document.querySelector('[data-threads-group="settled"] > [aria-expanded]');
	await waitFor(() => assert.equal(header()?.textContent, "Settled1"));
	assert.equal(header()?.getAttribute("aria-expanded"), "false");
	assert.deepEqual(namesIn("settled"), []);
});

it("wakes a snoozed session that asks something, and stores its return once", async () => {
	await threadsWith([asking(asleep, SNOOZED_AT + 1)]);
	await waitFor(() => assert.deepEqual(namesIn("inbox"), ["Asleep"]));
	assert.deepEqual(namesIn("working"), ["Busy", "In a project"]);
	await waitFor(() => assert.equal(marksSet().length, 3));
	assert.deepEqual(
		marksSet().map(({ row, mark }) => [row, mark]),
		[Filed, FiledAt, SnoozedUntil].map(({ name }) => [asleep, name]),
	);
	assert.equal(marksSet()[0]?.value, "returned");
	assert.equal(marksSet()[2]?.value, 0);
});

it("settles from the row's button, which a working session doesn't have", async () => {
	await threadsWith([asking(asleep, SNOOZED_AT + 1)]);
	await waitFor(() => assert.equal(marksSet().length, 3));
	const button = (session: string, name: RegExp) =>
		[...document.querySelectorAll(`[data-threads-row="${session}"] button`)].find((each) =>
			name.test(each.getAttribute("aria-label") ?? ""),
		) as HTMLElement | undefined;
	assert.equal(button(busy, /^Settle/), undefined);
	assert.ok(button(busy, /^Snooze/) !== undefined);
	button(asleep, /^Settle/)?.click();
	await waitFor(() => assert.deepEqual([marksSet()[3]?.row, marksSet()[3]?.value], [asleep, "settled"]));
});

it("keeps the working session location outside the status slot", async () => {
	await threadsWith([]);
	const about = () =>
		document.querySelector(`[data-threads-group="working"] [data-threads-row="${inProject}"] > [data-thread-place]`);
	await waitFor(() => assert.equal(about()?.textContent, "😡 Wrath"));
});


it("opens sessions by sidebar position and skips rows in folded groups", async () => {
	await threadsWith([asking(busy, SNOOZED_AT + 1)]);
	await waitFor(() => assert.deepEqual(namesIn("inbox"), ["Busy"]));
	const press = (key: number) => page.user.keyboard(`{Control>}${key}{/Control}`);
	const targets = (...workspaces: WorkspaceId[]) => workspaces.map((workspace) => ({ kind: "workspace", workspace }));
	opened.length = 0;
	await press(1);
	await press(2);
	await press(3);
	assert.deepEqual(opened, targets(busy, inProject));
	await page.user.click(page.screen.getByRole("button", { name: /Snoozed/ }));
	await waitFor(() => assert.deepEqual(namesIn("snoozed"), ["Asleep"]));
	await press(3);
	await page.user.click(page.screen.getByRole("button", { name: /Working/ }));
	await waitFor(() => assert.deepEqual(namesIn("working"), []));
	await press(2);
	assert.deepEqual(opened, targets(busy, inProject, asleep, asleep));
});
