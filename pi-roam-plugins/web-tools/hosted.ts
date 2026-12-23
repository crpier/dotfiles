// Bounded transport shared by direct provider APIs and the stateless Exa MCP endpoint.
export class ProviderFailure extends Error {
  readonly retryable: boolean;
  constructor(message: string, retryable: boolean) {
    super(message);
    this.retryable = retryable;
  }
}
export async function responseText(response: Response, limit = 1_000_000) {
  if (!response.ok) {
    await response.body?.cancel();
    const { status } = response;
    throw new ProviderFailure(
      `Request rejected (HTTP ${status}).`,
      [402, 408, 429, 432, 433].includes(status) || status >= 500,
    );
  }
  const reader = response.body?.getReader();
  if (!reader) throw new Error("Empty response");
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) throw new Error("Response too large");
      chunks.push(value);
    }
    return Buffer.concat(chunks).toString("utf8");
  } finally {
    await reader.cancel().catch(() => {});
  }
}
export async function exaTool(
  request: typeof fetch,
  signal: AbortSignal,
  name: "web_search_exa" | "web_fetch_exa",
  args: object,
) {
  const response = await request("https://mcp.exa.ai/mcp", {
    method: "POST",
    redirect: "error",
    signal,
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name, arguments: args },
    }),
  });
  const raw = await responseText(response);
  const events = raw.trimStart().startsWith("{")
    ? [raw]
    : raw
        .split(/\r?\n\r?\n/)
        .map((event) =>
          event
            .split(/\r?\n/)
            .filter((l) => l.startsWith("data:"))
            .map((l) => l.slice(5))
            .join("\n"),
        )
        .filter(Boolean);
  for (const event of events) {
    const rpc = JSON.parse(event);
    if (rpc.id !== 1) continue;
    if (rpc.error || rpc.result?.isError || !Array.isArray(rpc.result?.content))
      break;
    const text: string = rpc.result.content
      .filter(
        (c: { type: string; text: unknown }) =>
          c.type === "text" && typeof c.text === "string",
      )
      .map((c: { text: string }) => c.text)
      .join("\n")
      .replace(/\r\n/g, "\n")
      .trim();
    if (text) return text;
  }
  throw new Error("No usable Exa response");
}
