import assert from "node:assert/strict";
import { test } from "node:test";
import { summarize } from "../stats.ts";

const response = (output: number, total: number, durationMs?: number) => ({ usage: { output, cost: { total } }, durationMs });

test("totals all responses and weights throughput by response duration, not elapsed turn time", () => {
	assert.deepEqual(summarize([response(30, 0.125, 500), response(20, 0.25, 1500)], 5000, 10000), {
		endedAt: 10000, durationMs: 5000, outputTokens: 50, costUsd: 0.375,
		modelResponses: 2, measuredResponses: 2, averageTokensPerSecond: 25,
	});
});

test("untimed responses count toward tokens and cost but not throughput", () => {
	const stats = summarize([response(20, 0.125), response(30, 0.25, 600), response(1, 0, 0)], undefined, 9000);
	assert.equal(stats?.outputTokens, 51);
	assert.equal(stats?.costUsd, 0.375);
	assert.equal(stats?.durationMs, null);
	assert.equal(stats?.measuredResponses, 1);
	assert.equal(stats?.averageTokensPerSecond, 50);
});

test("no invented rate or summary when data is absent", () => {
	assert.equal(summarize([], 0, 1000), undefined);
	assert.equal(summarize([response(20, 0)], 0, 1000)?.averageTokensPerSecond, null);
});
