import assert from "node:assert/strict";
import test from "node:test";
import { configuredProviders, searchWeb } from "../search.ts";

const keys = { EXA_API_KEY: "fake-exa", TAVILY_API_KEY: "fake-tavily" };
const ok = Response.json.bind(Response);

test("search uses Exa first and produces bounded, deduplicated citation data", async () => {
  const request: typeof fetch = async (url, init) => {
    assert.equal(url, "https://api.exa.ai/search");
    assert.equal(new Headers(init?.headers).get("x-api-key"), keys.EXA_API_KEY);
    assert.equal(init?.redirect, "error");
    assert.equal(JSON.parse(String(init?.body)).query, "Roam docs");
    return ok({
      results: [
        {
          url: "https://example.com/doc#top",
          title: "Docs",
          highlights: ["  official\n docs "],
        },
        { url: "https://example.com/doc" },
        { url: "file:///etc/hosts" },
      ],
    });
  };
  assert.deepEqual(
    await searchWeb(" Roam docs ", 3, configuredProviders(keys, request)),
    {
      provider: "exa",
      results: [
        {
          url: "https://example.com/doc",
          title: "Docs",
          snippet: "official docs",
        },
      ],
    },
  );
});

test("429 and unexpected payloads fall back to Tavily; its credentials stay with Tavily", async () => {
  for (const fail of [
    () => new Response(null, { status: 429 }),
    () => ok({ unexpected: true }),
  ]) {
    const request: typeof fetch = async (url, init) => {
      if (url === "https://api.exa.ai/search") return fail();
      assert.equal(url, "https://api.tavily.com/search");
      assert.equal(
        new Headers(init?.headers).get("authorization"),
        "Bearer fake-tavily",
      );
      assert.equal(new Headers(init?.headers).has("x-api-key"), false);
      return ok({
        results: [{ url: "https://example.com/", content: "A result" }],
      });
    };
    assert.equal(
      (await searchWeb("query", 1, configuredProviders(keys, request)))
        .provider,
      "tavily",
    );
  }
});

test("401 stops rather than billing the backup", async () => {
  const visited: string[] = [];
  const request: typeof fetch = async (url) => {
    visited.push(String(url));
    return new Response(null, { status: 401 });
  };
  await assert.rejects(
    searchWeb("query", 1, configuredProviders(keys, request)),
    /HTTP 401/,
  );
  assert.deepEqual(visited, ["https://api.exa.ai/search"]);
});

test("keyless Exa parses streamed MCP hits and ignores notifications", async () => {
  const raw =
    "Title: First\nURL: https://example.com/\nPublished: today\nHighlights:\nExcerpt\n\nTitle: Second\nURL: https://example.org/\nText: More";
  const result = await searchWeb(
    "test",
    2,
    configuredProviders({}, async (u, i) => {
      assert.equal(u, "https://mcp.exa.ai/mcp");
      assert.equal(JSON.parse(String(i?.body)).params.name, "web_search_exa");
      return new Response(
        'event: message\r\ndata: {"method":"notification"}\r\n\r\ndata: ' +
          JSON.stringify({
            id: 1,
            result: { content: [{ type: "text", text: raw }] },
          }),
      );
    }),
  );
  assert.equal(result.provider, "exa");
  assert.deepEqual(
    result.results.map((r) => r.snippet),
    ["Excerpt", "More"],
  );
});
test("keyless fallback on throttling, tool errors and malformed data", async () => {
  for (const response of [
    new Response(null, { status: 429 }),
    ok({ id: 1, result: { isError: true } }),
    new Response("bad"),
  ]) {
    const result = await searchWeb(
      "test",
      2,
      configuredProviders({}, async (u, i) => {
        if (u === "https://mcp.exa.ai/mcp") return response;
        assert.equal(u, "https://api.tavily.com/search");
        assert.equal(
          new Headers(i?.headers).get("X-Tavily-Access-Mode"),
          "keyless",
        );
        return ok({ results: [{ url: "https://example.com/" }] });
      }),
    );
    assert.equal(result.provider, "tavily");
  }
});
