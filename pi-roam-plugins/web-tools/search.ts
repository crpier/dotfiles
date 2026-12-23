import { ProviderFailure, responseText, exaTool } from "./hosted.ts";
export type Hit = { title: string; url: string; snippet: string };
export type ProviderName = "exa" | "tavily";
export type Provider = {
  name: ProviderName;
  anonymous?: boolean;
  search: (query: string, limit: number, signal: AbortSignal) => Promise<Hit[]>;
};

export async function searchWeb(
  query: string,
  limit: number,
  providers: readonly Provider[],
  {
    timeoutMs = 20_000,
    attemptMs = 10_000,
  }: { timeoutMs?: number; attemptMs?: number } = {},
) {
  query = query.trim();
  if (!query || query.length > 500)
    throw new Error("Search query must be 1–500 characters.");
  if (!Number.isInteger(limit) || limit < 1 || limit > 10)
    throw new Error("Limit must be 1–10.");
  if (!providers.length) throw new Error("No search providers available.");
  const deadline = AbortSignal.timeout(timeoutMs);
  const failed: ProviderName[] = [];
  for (const provider of providers) {
    if (deadline.aborted) break;
    try {
      const signal = AbortSignal.any([
        deadline,
        AbortSignal.timeout(attemptMs),
      ]);
      const results = await provider.search(query, limit, signal);
      signal.throwIfAborted();
      return { provider: provider.name, results };
    } catch (error) {
      if (
        error instanceof ProviderFailure &&
        !error.retryable &&
        !provider.anonymous
      )
        throw new Error(`${provider.name}: ${error.message}`);
      failed.push(provider.name);
    }
  }
  throw new Error(
    deadline.aborted
      ? "Web search exceeded its deadline."
      : `Web search failed (${failed.join(", ")}).`,
  );
}

function record(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object"
    ? (value as Record<string, unknown>)
    : undefined;
}

function normalizeResults(payload: unknown, limit: number): Hit[] {
  const rows = record(payload)?.results;
  if (!Array.isArray(rows))
    throw new ProviderFailure("Invalid search response.", true);
  const results: Hit[] = [];
  const seen = new Set<string>();
  for (const value of rows) {
    const row = record(value);
    if (!row || typeof row.url !== "string" || row.url.length > 2048) continue;
    let url: URL;
    try {
      url = new URL(row.url);
    } catch {
      continue;
    }
    if (
      !["https:", "http:"].includes(url.protocol) ||
      url.username ||
      url.password
    )
      continue;
    url.hash = "";
    if (seen.has(url.href)) continue;
    seen.add(url.href);
    const highlight = Array.isArray(row.highlights)
      ? row.highlights.find((x) => typeof x === "string" && x.trim())
      : undefined;
    const snippet = [highlight, row.content, row.text].find(
      (x) => typeof x === "string" && x.trim(),
    );
    results.push({
      title: (typeof row.title === "string" && row.title.trim()
        ? row.title.trim()
        : url.hostname
      ).slice(0, 300),
      url: url.href,
      snippet:
        typeof snippet === "string"
          ? snippet.replace(/\s+/gu, " ").trim().slice(0, 650)
          : "",
    });
    if (results.length >= limit) break;
  }
  if (rows.length && !results.length)
    throw new ProviderFailure("No usable results in search response.", true);
  return results;
}

async function json(response: Response) {
  return JSON.parse(await responseText(response, 512000));
}
async function anonymousExa(
  request: typeof fetch,
  query: string,
  limit: number,
  signal: AbortSignal,
) {
  const raw = await exaTool(request, signal, "web_search_exa", {
    query,
    numResults: limit,
  });
  const results = raw
    .split(/^Title: /m)
    .slice(1)
    .flatMap((block) => {
      const [title, line, ...rest] = block.split("\n");
      if (!line?.startsWith("URL: ")) return [];
      const text = rest
        .join("\n")
        .replace(
          /^(?:(?:Published|Author):[^\n]*\n)*(?:Highlights|Text):\s*/,
          "",
        );
      return [{ title, url: line.slice(5).trim(), text }];
    });
  if (!results.length) throw new Error("Invalid Exa results");
  return normalizeResults({ results }, limit);
}

export function configuredProviders(
  env: { EXA_API_KEY?: string; TAVILY_API_KEY?: string },
  request: typeof fetch = globalThis.fetch,
): Provider[] {
  const providers: Provider[] = [];
  const exa = env.EXA_API_KEY?.trim();
  const tavily = env.TAVILY_API_KEY?.trim();
  if (exa)
    providers.push({
      name: "exa",
      search: async (query, limit, signal) =>
        normalizeResults(
          await json(
            await request("https://api.exa.ai/search", {
              method: "POST",
              redirect: "error",
              signal,
              headers: { "content-type": "application/json", "x-api-key": exa },
              body: JSON.stringify({
                query,
                numResults: limit,
                contents: { highlights: { maxCharacters: 650 } },
              }),
            }),
          ),
          limit,
        ),
    });
  else if (!tavily)
    providers.push({
      name: "exa",
      anonymous: true,
      search: (q, n, s) => anonymousExa(request, q, n, s),
    });
  if (tavily || !exa)
    providers.push({
      name: "tavily",
      search: async (query, limit, signal) =>
        normalizeResults(
          await json(
            await request("https://api.tavily.com/search", {
              method: "POST",
              redirect: "error",
              signal,
              headers: {
                "content-type": "application/json",
                ...(tavily
                  ? { authorization: `Bearer ${tavily}` }
                  : { "X-Tavily-Access-Mode": "keyless" }),
              },
              body: JSON.stringify({
                query,
                max_results: limit,
                search_depth: "basic",
                include_answer: false,
                include_raw_content: false,
              }),
            }),
          ),
          limit,
        ),
    });
  return providers;
}
