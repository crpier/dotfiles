import assert from "node:assert/strict";
import { test } from "node:test";
import { canWarn, detect, IDLE_MS, sample, type Request } from "../detection.ts";

function response(input: number, cacheRead: number, cacheWrite = 0, timestamp = 1000, model = "model"): Request {
	return {
		provider: "provider", model, timestamp, stopReason: "stop",
		usage: { input, cacheRead, cacheWrite, cost: { input: input * 0.00001, cacheRead: cacheRead * 0.000001, cacheWrite: cacheWrite * 0.00001 } },
	};
}

const baseline = sample(response(2000, 8000))!;

test("uses normalized buckets, subtracts partial hits, and excludes new prompt growth", () => {
	const current = response(12000, 3000, 1000, 2000);
	const miss = detect(baseline, sample(current)!, current.usage)!;
	assert.equal(miss.tokens, 7000);
	assert.ok(Math.abs(miss.extraUsd! - 0.063) < 1e-10);
});

test("strict noise floor, model switch, invalid and unsuccessful responses", () => {
	const small = response(1024, 8976, 0, 2000);
	assert.equal(detect(baseline, sample(small)!, small.usage), undefined);
	const switched = response(10000, 0, 0, 2000, "new model");
	assert.equal(detect(baseline, sample(switched)!, switched.usage), undefined);
	assert.equal(sample({ ...switched, stopReason: "error" }), undefined);
	assert.equal(sample(response(NaN, 0)), undefined);
});

test("zero-read miss needs cache evidence and a catalog rate for pricing", () => {
	const r = response(10000, 0, 0, 2000);
	const current = sample(r)!;
	assert.equal(detect(sample(response(10000, 0))!, current, r.usage), undefined);
	assert.equal(detect(baseline, current, r.usage)?.extraUsd, null);
	assert.ok(Math.abs(detect(baseline, current, r.usage, 1)!.extraUsd! - 0.09) < 1e-10);
});

test("deduplicates an episode, but re-arms after idle or a recovery, with cooldown", () => {
	const miss = { tokens: 2000, idleMs: 2000, extraUsd: null };
	assert.equal(canWarn({ key: null, lastNotice: null }, baseline.key, miss, 2000), true);
	assert.equal(canWarn({ key: baseline.key, lastNotice: 0 }, baseline.key, miss, 70000), false);
	assert.equal(canWarn({ key: null, lastNotice: 0 }, baseline.key, miss, 2000), false);
	assert.equal(canWarn({ key: null, lastNotice: 0 }, baseline.key, miss, 70000), true);
	assert.equal(canWarn({ key: baseline.key, lastNotice: 0 }, baseline.key, { ...miss, idleMs: IDLE_MS }, IDLE_MS), true);
});
