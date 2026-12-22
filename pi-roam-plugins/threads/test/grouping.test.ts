// Which group a session is in, and when a snooze is over: T3 Code's rules over a row's facts and marks.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { EpochMs, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { ids } from "@earendil-works/pi-roam/v1/testing";
import { FailedBefore, Filed, FiledAt, Pinned, SnoozedUntil } from "../contract.ts";
import { type Group, grouped, groupOf, nextWake, returnedAt, type SessionFacts } from "../grouping.ts";
import { daysAfter, endOf, fieldValue, hoursOf, INDEFINITE, inDays, inHours, presetsAt } from "../presets.ts";

const NOW = 1_000_000;
type Marks = SessionFacts["marks"];

function facts(marks: Marks, rest: { touchedAt?: number; attention?: SessionFacts["attention"] } = {}): SessionFacts {
	return { touchedAt: (rest.touchedAt ?? 100) as EpochMs, attention: rest.attention ?? "none", marks };
}
const snoozed = (until: number, more: Marks = {}): Marks => ({
	[Filed.name]: "snoozed",
	[FiledAt.name]: 500,
	[SnoozedUntil.name]: until,
	...more,
});
const settled: Marks = { [Filed.name]: "settled", [FiledAt.name]: 500 };
const pinned: Marks = { [Pinned.name]: true };

const CASES: readonly (readonly [string, SessionFacts, number | undefined, Group])[] = [
	["an idle session", facts({}), undefined, "inbox"],
	["a running session", facts({}, { attention: "working" }), undefined, "working"],
	["a running session that asked something", facts({}, { attention: "working" }), 200, "inbox"],
	["a pinned running session", facts(pinned, { attention: "working" }), undefined, "pinned"],
	["a snoozed pinned session", facts(snoozed(NOW + 1, pinned)), undefined, "snoozed"],
	["a snooze that ended", facts(snoozed(NOW)), undefined, "inbox"],
	["an answer while snoozed", facts(snoozed(NOW + 1), { touchedAt: 600 }), undefined, "snoozed"],
	["a question from before the snooze", facts(snoozed(NOW + 1)), 400, "snoozed"],
	["a question since the snooze", facts(snoozed(NOW + 1)), 600, "inbox"],
	["a failure while snoozed", facts(snoozed(NOW + 1), { attention: "failed" }), undefined, "inbox"],
	[
		"a failure from before the snooze",
		facts(snoozed(NOW + 1, { [FailedBefore.name]: true }), { attention: "failed" }),
		undefined,
		"snoozed",
	],
	["a settled session", facts(settled), undefined, "settled"],
	["a settled session spoken in since", facts(settled, { touchedAt: 600 }), undefined, "inbox"],
	["a settled session at work again", facts(settled, { touchedAt: 600, attention: "working" }), undefined, "working"],
	["a half-written snooze", facts({ [Filed.name]: "snoozed" }), undefined, "inbox"],
	["a half-written settle", facts({ [Filed.name]: "settled" }), undefined, "settled"],
];

describe("a session's group", () => {
	for (const [name, row, request, group] of CASES)
		it(`${name}: ${group}`, () => assert.equal(groupOf(row, request, NOW), group));
});

it("stores an ended snooze as a return at its wake time, an early wake at now, and nothing else", () => {
	assert.equal(returnedAt(facts(snoozed(NOW - 10)), undefined, NOW), NOW - 10);
	assert.equal(returnedAt(facts(snoozed(NOW + 10)), 600, NOW), NOW);
	assert.equal(returnedAt(facts(snoozed(NOW + 10)), undefined, NOW), undefined);
	assert.equal(returnedAt(facts({ [Filed.name]: "snoozed" }), undefined, NOW), undefined);
	assert.equal(returnedAt(facts(settled), undefined, NOW), undefined);
});

it("wakes next at the earliest snooze still ahead", () => {
	assert.equal(nextWake([facts(snoozed(NOW - 1)), facts(snoozed(NOW + 9)), facts(snoozed(NOW + 5))], NOW), NOW + 5);
	assert.equal(nextWake([facts({})], NOW), undefined);
});

it("lists a session once, a returned one where it came back", () => {
	const row = (id: string, each: SessionFacts): SessionFacts & { row: WorkspaceId } => ({
		...each,
		row: ids.workspace(id),
	});
	const old = row("old", facts({ [Filed.name]: "returned", [FiledAt.name]: 900 }));
	const recent = row("recent", facts({}, { touchedAt: 800 }));
	const { inbox } = grouped([recent, old, recent], new Map(), NOW);
	assert.deepEqual(
		inbox.map((each) => each.row),
		[old.row, recent.row],
	);
});

describe("the snooze choices", () => {
	const choices = (now: Date) =>
		new Map(presetsAt(now.getTime()).map(({ id, time }) => [id, endOf(time, now.getTime())]));

	it("on a Tuesday afternoon", () => {
		const at = choices(new Date(2026, 11, 22, 14, 0));
		assert.equal(at.get("halfHour"), new Date(2026, 11, 22, 14, 30).getTime());
		assert.equal(at.get("tomorrow"), new Date(2026, 11, 23, 9).getTime());
		assert.equal(at.get("nextWeek"), new Date(2026, 11, 28, 9).getTime());
		assert.equal(at.get("indefinite"), INDEFINITE);
	});

	it("leaves out a Monday that is tomorrow, and means the next one on a Monday", () => {
		assert.equal(choices(new Date(2026, 11, 27, 20)).has("nextWeek"), false);
		assert.equal(choices(new Date(2026, 11, 21, 8)).get("nextWeek"), new Date(2026, 11, 28, 9).getTime());
	});

	it("counts hours and days from the press, a day to the same time of day", () => {
		const pressed = new Date(2026, 11, 30, 14, 5).getTime();
		assert.equal(endOf(inHours(24), pressed), new Date(2026, 11, 31, 14, 5).getTime());
		assert.equal(endOf(inDays(14), pressed), new Date(2027, 0, 13, 14, 5).getTime());
	});

	it("offers the 14 days after today, each with its hours", () => {
		const days = daysAfter(new Date(2026, 11, 21, 23, 30).getTime());
		assert.equal(days.length, 14);
		assert.equal(days[0], new Date(2026, 11, 22).getTime());
		assert.equal(days[13], new Date(2027, 0, 4).getTime());
		assert.equal(hoursOf(days[3]!).length, 24);
		assert.equal(hoursOf(days[3]!)[15], new Date(2026, 11, 25, 15).getTime());
	});

	it("gives a date field the local time it reads back", () => {
		const at = new Date(2027, 0, 4, 9, 5).getTime();
		assert.equal(fieldValue(at), "2027-01-04T09:05");
		assert.equal(new Date(fieldValue(at)).getTime(), at);
	});
});

import { inactive } from "../grouping.ts";

it("settles only idle sessions after seven days", () => {
	const week = 7 * 86400000;
	const now = 100 + week;
	assert.equal(inactive(facts({}), undefined, now), true);
	assert.equal(inactive(facts({}), undefined, now - 1), false);
	assert.equal(inactive(facts({}), 1, now), false);
	for (const row of [
		facts(pinned),
		facts(settled),
		facts(snoozed(now + 1)),
		facts({}, { attention: "working" }),
		facts({}, { attention: "needs-you" }),
		facts({ [Filed.name]: "returned", [FiledAt.name]: now - 1 }),
	])
		assert.equal(inactive(row, undefined, now), false);
});
