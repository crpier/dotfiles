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
    return ok({ results: [
      { url: "https://example.com/doc#top", title: "Docs", highlights: ["  official\n docs "] },
      { url: "https://example.com/doc" }, { url: "file:///etc/hosts" },
    ] });
  };
  assert.deepEqual(await searchWeb(" Roam docs ", 3, configuredProviders(keys, request)), {
    provider: "exa", results: [{ url: "https://example.com/doc", title: "Docs", snippet: "official docs" }],
  });
});

test("429 and unexpected payloads fall back to Tavily; its credentials stay with Tavily", async () => {
  for (const fail of [() => new Response(null, { status: 429 }), () => ok({ unexpected: true })]) {
    const request: typeof fetch = async (url, init) => {
      if (url === "https://api.exa.ai/search") return fail();
      assert.equal(url, "https://api.tavily.com/search");
      assert.equal(new Headers(init?.headers).get("authorization"), "Bearer fake-tavily");
      assert.equal(new Headers(init?.headers).has("x-api-key"), false);
      return ok({ results: [{ url: "https://example.com/", content: "A result" }] });
    };
    assert.equal((await searchWeb("query", 1, configuredProviders(keys, request))).provider, "tavily");
  }
});

test("401 stops rather than billing the backup; missing keys are reported", async () => {
  const visited: string[] = [];
  const request: typeof fetch = async (url) => { visited.push(String(url)); return new Response(null, { status: 401 }); };
  await assert.rejects(searchWeb("query", 1, configuredProviders(keys, request)), /HTTP 401/);
  assert.deepEqual(visited, ["https://api.exa.ai/search"]);
  await assert.rejects(searchWeb("query", 1, configuredProviders({})), /not configured/);
});
