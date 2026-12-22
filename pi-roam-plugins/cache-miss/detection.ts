export type Request = {
	readonly provider: string;
	readonly model: string;
	readonly timestamp: number;
	readonly stopReason: string;
	readonly usage: {
		readonly input: number;
		readonly cacheRead: number;
		readonly cacheWrite: number;
		readonly cost: { readonly input: number; readonly cacheRead: number; readonly cacheWrite: number };
	};
};

export type Baseline = {
	key: string;
	at: number;
	promptTokens: number;
	cacheSeen: boolean;
};

export type Miss = { tokens: number; idleMs: number; extraUsd: number | null };
export const IDLE_MS = 5 * 60_000;
const COOLDOWN_MS = 60_000;
const valid = (value: number) => Number.isFinite(value) && value >= 0;

export function sample(response: Request): Baseline | undefined {
	if (!["stop", "length", "toolUse"].includes(response.stopReason)) return;
	const { input, cacheRead, cacheWrite } = response.usage;
	if (![input, cacheRead, cacheWrite, response.timestamp].every(valid)) return;
	// Pi normalizes input to exclude both cache buckets (including for OpenAI).
	const promptTokens = input + cacheRead + cacheWrite;
	if (!(promptTokens > 0) || !valid(promptTokens)) return;
	return {
		key: JSON.stringify([response.provider, response.model]), at: response.timestamp,
		promptTokens, cacheSeen: cacheRead + cacheWrite > 0,
	};
}

export function detect(previous: Baseline, current: Baseline, usage: Request["usage"], catalogReadPerMillion?: number): Miss | undefined {
	if (previous.key !== current.key || !previous.cacheSeen && !current.cacheSeen) return;
	const idleMs = current.at - previous.at;
	const tokens = Math.min(previous.promptTokens, current.promptTokens) - usage.cacheRead;
	if (idleMs < 0 || tokens <= 1024) return;
	const paidTokens = usage.input + usage.cacheWrite;
	const { input, cacheWrite, cacheRead } = usage.cost;
	const readRate = usage.cacheRead > 0 ? cacheRead / usage.cacheRead : (catalogReadPerMillion ?? NaN) / 1e6;
	const paidRate = (input + cacheWrite) / paidTokens;
	const extra = tokens * (paidRate - readRate);
	const extraUsd = paidTokens > 0 && [input, cacheWrite, readRate, extra].every(valid) && extra > 0 ? extra : null;
	return { tokens, idleMs, extraUsd };
}

export type Episode = { key: string | null; lastNotice: number | null };

export function canWarn(state: Episode, key: string, miss: Miss, now: number): boolean {
	return (state.key !== key || miss.idleMs >= IDLE_MS) &&
		(state.lastNotice === null || now - state.lastNotice >= COOLDOWN_MS);
}
