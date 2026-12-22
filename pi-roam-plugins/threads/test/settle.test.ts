import assert from "node:assert/strict";
import { it } from "node:test";
import { BACKGROUND_CONTEXT as ctx, type EpochMs } from "@earendil-works/pi-roam/v1";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { onSettled, settle } from "../filing.ts";

import { afterSettle } from "../grouping.ts";

const id = ids.workspace("open");
const row = { attention: "none", marks: {}, touchedAt: 1 as EpochMs } as const;
it("leaves only the open session after a successful manual settle", async () => {
	let exits = 0;
	const off = onSettled(id, () => () => exits++);
	try {
		const save = async () => {};
		await settle(save, ids.workspace("other"), row, ctx);
		await assert.rejects(
			settle(
				async () => {
					throw Error("refused");
				},
				id,
				row,
				ctx,
			),
		);
		assert.equal(exits, 0);
		await settle(save, id, row, ctx);
		assert.equal(exits, 1);
		const pending = settle(save, id, row, ctx);
		off();
		await pending;
		assert.equal(exits, 1);
	} finally {
		off();
	}
});

it("advances, wraps, and only falls back to folded groups before a new session", () => {
	const pin = { row: ids.workspace("pin") },
		current = { row: id },
		other = { row: ids.workspace("other") },
		work = { row: ids.workspace("work") };
	const groups = { pinned: [pin], inbox: [current, other], working: [work], settled: [other], snoozed: [pin] };
	assert.equal(afterSettle(id, groups, true, true), other.row);
	assert.equal(afterSettle(other.row, groups, true, true), work.row);
	assert.equal(afterSettle(other.row, groups, true, false), pin.row);
	assert.equal(afterSettle(other.row, groups, false, false), id);
	const last = { ...groups, inbox: [current], pinned: [] };
	assert.equal(afterSettle(id, last, false, false), work.row);
	assert.equal(afterSettle(id, { ...last, working: [] }, true, true), undefined);
});
