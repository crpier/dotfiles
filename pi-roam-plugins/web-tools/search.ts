export type Hit = { title: string; url: string; snippet: string };
export type ProviderName = "exa" | "tavily";
export type Provider = {
  name: ProviderName;
  search: (query: string, limit: number, signal: AbortSignal) => Promise<Hit[]>;
};

export class ProviderFailure extends Error {
  readonly retryable: boolean;
  constructor(message: string, retryable: boolean) {
    super(message);
    this.retryable = retryable;
  }
}

export async function searchWeb(
  query: string,
  limit: number,
  providers: readonly Provider[],
  { timeoutMs = 12_000, attemptMs = 5_000 }: { timeoutMs?: number; attemptMs?: number } = {},
) {
  query = query.trim();
  if (!query || query.length > 500) throw new Error("Search query must be 1–500 characters.");
  if (!Number.isInteger(limit) || limit < 1 || limit > 10) throw new Error("Limit must be 1–10.");
  if (!providers.length) throw new Error("Web search is not configured. Set EXA_API_KEY or TAVILY_API_KEY for the Pi Roam server.");
  const deadline = AbortSignal.timeout(timeoutMs);
  const failed: ProviderName[] = [];
  for (const provider of providers) {
    if (deadline.aborted) break;
    try {
      const signal = AbortSignal.any([deadline, AbortSignal.timeout(attemptMs)]);
      const results = await provider.search(query, limit, signal);
      signal.throwIfAborted();
      return { provider: provider.name, results };
    } catch (error) {
      if (error instanceof ProviderFailure && !error.retryable) throw new Error(`${provider.name}: ${error.message}`);
      failed.push(provider.name);
    }
  }
  throw new Error(deadline.aborted ? "Web search exceeded its deadline." : `Web search failed (${failed.join(", ")}).`);
}

function record(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" ? value as Record<string, unknown> : undefined;
}

function normalizeResults(payload: unknown, limit: number): Hit[] {
  const rows = record(payload)?.results;
  if (!Array.isArray(rows)) throw new ProviderFailure("Invalid search response.", true);
  const results: Hit[] = [];
  const seen = new Set<string>();
  for (const value of rows) {
    const row = record(value);
    if (!row || typeof row.url !== "string" || row.url.length > 2048) continue;
    let url: URL;
    try { url = new URL(row.url); } catch { continue; }
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) continue;
    url.hash = "";
    if (seen.has(url.href)) continue;
    seen.add(url.href);
    const highlight = Array.isArray(row.highlights) ? row.highlights.find((x) => typeof x === "string" && x.trim()) : undefined;
    const snippet = [highlight, row.content, row.text].find((x) => typeof x === "string" && x.trim());
    results.push({
      title: (typeof row.title === "string" && row.title.trim() ? row.title.trim() : url.hostname).slice(0, 300),
      url: url.href,
      snippet: typeof snippet === "string" ? snippet.replace(/\s+/gu, " ").trim().slice(0, 650) : "",
    });
    if (results.length >= limit) break;
  }
  if (rows.length && !results.length) throw new ProviderFailure("No usable results in search response.", true);
  return results;
}

async function json(response: Response): Promise<unknown> {
  if (!response.ok) {
    await response.body?.cancel();
    const { status } = response;
    throw new ProviderFailure(`Search request rejected (HTTP ${status}).`,
      status === 402 || status === 408 || status === 429 || status === 432 || status === 433 || status >= 500);
  }
  const reader = response.body?.getReader();
  if (!reader) throw new ProviderFailure("Empty search response.", true);
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 512_000) throw new ProviderFailure("Search response exceeds size limit.", true);
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } finally { await reader.cancel().catch(() => {}); }
}

export function configuredProviders(
  env: { EXA_API_KEY?: string; TAVILY_API_KEY?: string }, request: typeof fetch = globalThis.fetch,
): Provider[] {
  const providers: Provider[] = [];
  const exa = env.EXA_API_KEY?.trim();
  const tavily = env.TAVILY_API_KEY?.trim();
  if (exa) providers.push({ name: "exa", search: async (query, limit, signal) => normalizeResults(await json(
    await request("https://api.exa.ai/search", {
      method: "POST", redirect: "error", signal,
      headers: { "content-type": "application/json", "x-api-key": exa },
      body: JSON.stringify({ query, numResults: limit, contents: { highlights: { maxCharacters: 650 } } }),
    }),
  ), limit) });
  if (tavily) providers.push({ name: "tavily", search: async (query, limit, signal) => normalizeResults(await json(
    await request("https://api.tavily.com/search", {
      method: "POST", redirect: "error", signal,
      headers: { "content-type": "application/json", authorization: `Bearer ${tavily}` },
      body: JSON.stringify({ query, max_results: limit, search_depth: "basic", include_answer: false, include_raw_content: false }),
    }),
  ), limit) });
  return providers;
}
