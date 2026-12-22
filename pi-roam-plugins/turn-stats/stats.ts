export type Response = {
	readonly durationMs?: number;
	readonly usage: { readonly output: number; readonly cost: { readonly total: number } };
};

export type TurnMetrics = {
	endedAt: number;
	durationMs: number | null;
	outputTokens: number;
	costUsd: number;
	modelResponses: number;
	measuredResponses: number;
	averageTokensPerSecond: number | null;
};

export function summarize(responses: Iterable<Response>, startedAt: number | undefined, endedAt: number): TurnMetrics | undefined {
	let outputTokens = 0;
	let costUsd = 0;
	let measuredTokens = 0;
	let modelMs = 0;
	let modelResponses = 0;
	let measuredResponses = 0;
	for (const { usage, durationMs } of responses) {
		outputTokens += usage.output;
		costUsd += usage.cost.total;
		modelResponses++;
		if (durationMs !== undefined && Number.isFinite(durationMs) && durationMs > 0) {
			modelMs += durationMs;
			measuredTokens += usage.output;
			measuredResponses++;
		}
	}
	if (!modelResponses) return undefined;
	return {
		endedAt,
		durationMs: startedAt !== undefined ? Math.max(0, endedAt - startedAt) : null,
		outputTokens, costUsd, modelResponses, measuredResponses,
		averageTokensPerSecond: modelMs > 0 ? (measuredTokens * 1000) / modelMs : null,
	};
}
