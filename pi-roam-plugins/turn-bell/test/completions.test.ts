import assert from "node:assert/strict";
import { test } from "node:test";
import { Completions, type Snapshot } from "../completions.ts";

function state(answeredAt: number, run = "idle", busy = 0, id = "a"): Snapshot<string> {
	return { id, name: "Session", run, busy, answeredAt };
}

test("does not replay the initial snapshot and emits each later answer once", () => {
	const tracker = new Completions();
	assert.deepEqual(tracker.observe([state(10)]), []);
	assert.deepEqual(tracker.observe([state(11)]), [state(11)]);
	assert.deepEqual(tracker.observe([state(11)]), []);
});

test("waits through follow-ups and subagent work", () => {
	const tracker = new Completions();
	tracker.observe([state(0, "busy", 1)]);
	assert.deepEqual(tracker.observe([state(10, "busy", 1)]), []);
	assert.deepEqual(tracker.observe([state(11, "idle", 1)]), []);
	assert.deepEqual(tracker.observe([state(11)]), [state(11)]);
});

test("stops and failures do not ring or leak old answers into the next snapshot", () => {
	const tracker = new Completions();
	tracker.observe([state(0)]);
	assert.deepEqual(tracker.observe([state(10, "stopped")]), []);
	assert.deepEqual(tracker.observe([state(10)]), []);
	assert.deepEqual(tracker.observe([state(11, "failed")]), []);
	assert.deepEqual(tracker.observe([state(12)]), [state(12)]);
});

test("sessions returning to the recent list don't replay a previous answer", () => {
	const tracker = new Completions();
	tracker.observe([state(10)]);
	tracker.observe([]);
	assert.deepEqual(tracker.observe([state(20)]), []);
});
