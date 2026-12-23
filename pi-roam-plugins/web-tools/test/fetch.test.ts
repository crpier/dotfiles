import assert from "node:assert/strict";
import test from "node:test";
import { fetchPage, isPublicAddress } from "../fetch.ts";

const publicAddress = { address: "93.184.216.34", family: 4 };
test("blocks non-public addresses including mapped and special-use ranges", () => {
  for (const ip of [
    "127.1.2.3",
    "10.0.0.2",
    "100.100.100.200",
    "169.254.169.254",
    "192.168.1.1",
    "192.0.0.1",
    "198.19.1.2",
    "::1",
    "::ffff:127.0.0.1",
    "fc00::1",
    "fe80::1",
    "2001:db8::1",
    "3fff::1234",
    "64:ff9b::a00:1",
  ]) {
    assert.equal(isPublicAddress(ip), false, ip);
  }
  for (const ip of ["93.184.216.34", "2606:4700::1111"])
    assert.equal(isPublicAddress(ip), true, ip);
});

test("rejects unsafe URLs before requesting anything", async () => {
  const transport = {
    resolve: async () => assert.fail("DNS should not happen"),
    request: async () => assert.fail("HTTP should not happen"),
  };
  for (const url of [
    "https://thing.ts.net/",
    "https://docs.example.com/?access_token=secret",
    "file:///etc/hosts",
    "http://2130706433/",
    "http://127.0.0.1./",
    "http://[::ffff:127.0.0.1]/",
    "https://localhost./",
    "https://user:pass@docs.example.com/",
    "https://docs.example.com:8443/",
  ]) {
    await assert.rejects(fetchPage(url, 20, transport), /allowed/);
  }
});

const resolve = async () => [publicAddress];
const url = "https://docs.example.com/doc";
test("refuses mixed public/private DNS before sending URL", async () => {
  await assert.rejects(
    fetchPage(url, 20, {
      resolve: async () => [
        publicAddress,
        { address: "192.168.0.20", family: 4 },
      ],
      request: async () => assert.fail(),
    }),
    /only to public/,
  );
});
test("hosted extraction strips fragments, sends no credentials and limits output", async () => {
  const result = await fetchPage(url + "#secret", 3, {
    resolve,
    request: async (u, i) => {
      assert.equal(u, "https://api.tavily.com/extract");
      assert.equal(i?.redirect, "error");
      assert.equal(new Headers(i?.headers).get("authorization"), null);
      assert.deepEqual(JSON.parse(String(i?.body)), { urls: [url] });
      return Response.json({
        results: [{ url, title: "Page", raw_content: "Hello" }],
      });
    },
  });
  assert.deepEqual(result, {
    provider: "tavily",
    url,
    title: "Page",
    text: "Hel",
    truncated: true,
  });
});
test("empty extraction falls back to MCP, then Jina if necessary", async () => {
  for (const fail of [true, false]) {
    const result = await fetchPage(url, 12, {
      resolve,
      request: async (u, i) => {
        if (u === "https://api.tavily.com/extract")
          return Response.json({ results: [] });
        if (u === "https://mcp.exa.ai/mcp")
          return Response.json({
            id: 1,
            result: {
              isError: fail,
              content: [
                { type: "text", text: `# Title\nURL: ${url}\n\ncontent` },
              ],
            },
          });
        assert.equal(u, "https://r.jina.ai/");
        assert.equal(i?.method, "POST");
        return Response.json({ code: 200, data: { url, content: "content" } });
      },
    });
    assert.equal(result.provider, fail ? "jina" : "exa");
    assert.equal(result.text, "content");
  }
});
test("oversize, wrong URL and unavailable providers never trigger direct fetch", async () => {
  const calls: string[] = [];
  await assert.rejects(
    fetchPage(url, 100, {
      resolve,
      request: async (u, i) => {
        calls.push(String(u));
        assert.equal(i?.redirect, "error");
        if (calls.length === 1)
          return Response.json({
            results: [{ url: url + "x", raw_content: "wrong" }],
          });
        if (calls.length === 2) return new Response("x".repeat(1000001));
        throw Error("private error");
      },
    }),
    /No direct/,
  );
  assert.deepEqual(calls, [
    "https://api.tavily.com/extract",
    "https://mcp.exa.ai/mcp",
    "https://r.jina.ai/",
  ]);
});
