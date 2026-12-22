// Where "+ New" starts, on page stand-ins: at the project of the session the person made last, whatever agents made since.
import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import {
	BACKGROUND_CONTEXT as context,
	type PartyKey,
	type PersonId,
	type ShareRow,
	type WorkspaceId,
} from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { type PageStandIns, pageStandIns } from "@earendil-works/pi-roam/v1/testing/page";
import { componentOf, type Target, ViewHostProvider } from "@earendil-works/pi-roam/v1/web";
import { type RailModel, RailRowView } from "@earendil-works/pi-roam/v1/web/coding";
import { waitFor } from "@testing-library/dom";
import { MadeSessions } from "../contract.ts";
import { ThreadsRail } from "../rail.tsx";

const pi = ids.workspace("pi");
const shop = ids.workspace("shop");
const billing = ids.workspace("billing");
const mine = ids.workspace("mine");
const agents = ids.workspace("agents");
const loose = ids.workspace("loose");
const project = ids.kind("pi.coding.project");
const me = ids.person("anna") as PersonId;

/** The person's own row on a session they made. */
const MADE: ShareRow = {
	partyKey: `person/${me}` as PartyKey,
	party: { kind: "person", person: me },
	name: "Anna",
	unnamed: false,
	role: "admin",
	extras: [],
	from: null,
	by: { kind: "system", as: "maker" },
	set: "admin",
	rowHere: true,
	opens: true,
	extrasHere: [],
	owner: false,
	elevation: null,
};
/** Their row on one an agent made: the role comes from above. */
const FROM_ABOVE: ShareRow = { ...MADE, from: pi, by: { kind: "system", as: "owner" }, rowHere: false, owner: true };

let page: PageStandIns;
afterEach(() => page.close(context));

/** The rail with `made` the sessions, the last made first, and sessions taken at `takes`. */
async function railWith(made: readonly WorkspaceId[], takes: readonly WorkspaceId[]): Promise<void> {
	const session = (workspace: WorkspaceId, name: string, people: readonly ShareRow[]) => ({
		workspace,
		kind: SessionWorkspace.name,
		name,
		people,
	});
	page = await pageStandIns(
		{
			as: { person: me, name: "Anna", owner: true },
			tree: {
				workspace: pi,
				kind: ids.kind("pi.things.pi"),
				name: "Root",
				children: [
					{ workspace: shop, kind: project, name: "Shop", children: [session(mine, "Mine", [MADE])] },
					{
						workspace: billing,
						kind: project,
						name: "Billing",
						children: [session(agents, "An agent's", [FROM_ABOVE])],
					},
					session(loose, "Loose", [MADE]),
				],
			},
			selections: [{ selection: MadeSessions, workspace: pi, rows: made }],
			answers: () => null,
			components: [componentOf(RailRowView, ({ row }) => <span>{row.name}</span>)],
			builtIns: ["things", "transcript", "mentions", "preferences"],
		},
		context,
	);
	draw(takes);
}

const opened: unknown[] = [];
const HOST = { open: (_target: Target, to?: unknown) => void opened.push(to) };

function draw(takes: readonly WorkspaceId[]): void {
	const model = {
		root: pi,
		sections: [],
		offersAny: () => true,
		source: {
			useLevel: () => ({
				kind: "ready",
				value: { children: [{ kind: "pi.coding.project", name: "Shop", workspace: shop }] },
			}),
			useName: () => ({ kind: "ready", value: "Root" }),
			useFacts: (place: WorkspaceId | undefined) =>
				place === undefined
					? { kind: "loading" }
					: { kind: "ready", value: { makes: takes.includes(place) ? [SessionWorkspace.name] : [] } },
		},
	} as unknown as RailModel;
	page.render(
		<ViewHostProvider value={HOST}>
			<ThreadsRail model={model} />
		</ViewHostProvider>,
	);
}

/** Presses New until its start screen opens at `place`: where it starts is known once the access lists are in. */
const startsAt = (place: WorkspaceId) =>
	waitFor(() => {
		opened.length = 0;
		document.querySelector<HTMLElement>("[data-coding-new]")?.click();
		assert.deepEqual(opened.at(-1), { kind: "piece", piece: ["~new", place] });
	});

it("starts in the project of the session the person made last, past an agent's newer one", async () => {
	await railWith([agents, mine], [pi, shop, billing]);
	await startsAt(shop);
});

it("starts without a project once they made a session with none", async () => {
	await railWith([mine], [pi, shop]);
	await startsAt(shop);
	page.behavior.setRows(MadeSessions, pi, [loose, mine]);
	await startsAt(pi);
});

it("starts at the root once that project takes no session from them", async () => {
	await railWith([mine], [pi, shop]);
	await startsAt(shop);
	draw([pi]);
	await startsAt(pi);
});
it("keeps the inbox free of project filters, idle settings and tree tabs", async () => {
	await railWith([loose], [pi, shop]);
	await startsAt(pi);
	assert.equal(document.querySelector('[role="tab"]'), null);
	assert.equal(
		document.querySelector(
			'[aria-label="Filter projects"], [aria-label="Thread settings"], [aria-label="Days of inactivity"]',
		),
		null,
	);
});
