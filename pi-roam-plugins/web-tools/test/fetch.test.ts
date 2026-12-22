import assert from "node:assert/strict";
import test from "node:test";
import { fetchPage, isPublicAddress } from "../fetch.ts";

const publicAddress = { address: "93.184.216.34", family: 4 };
const html = (body: string) => ({ status: 200, contentType: "text/html; charset=utf-8", bytes: Buffer.from(body) });

test("reads article text without scripts or nav; preserves final source and truncation", async () => {
  const out = await fetchPage("https://docs.example.com/start", 18, {
    resolve: async () => [publicAddress],
    get: async (url, address) => {
      assert.deepEqual(address, publicAddress);
      if (url.pathname === "/start") return { status: 302, location: "/guide" };
      return html("<html><title>A guide</title><body><nav>Menu</nav><main><p>Hello &amp; welcome.</p><script>do not run</script><p>More text.</p></main></body></html>");
    },
  });
  assert.deepEqual(out, { url: "https://docs.example.com/guide", title: "A guide", text: "Hello & welcome.\n\n", truncated: true });
});

test("blocks non-public addresses including mapped and special-use ranges", () => {
  for (const ip of ["127.1.2.3", "10.0.0.2", "100.100.100.200", "169.254.169.254", "192.168.1.1", "192.0.0.1", "198.19.1.2", "::1", "::ffff:127.0.0.1", "fc00::1", "fe80::1", "2001:db8::1", "3fff::1234", "64:ff9b::a00:1"]) {
    assert.equal(isPublicAddress(ip), false, ip);
  }
  for (const ip of ["93.184.216.34", "2606:4700::1111"]) assert.equal(isPublicAddress(ip), true, ip);
});

test("rejects unsafe URLs before requesting anything", async () => {
  const transport = { resolve: async () => assert.fail("DNS should not happen"), get: async () => assert.fail("HTTP should not happen") };
  for (const url of ["file:///etc/hosts", "http://2130706433/", "http://127.0.0.1./", "http://[::ffff:127.0.0.1]/", "https://localhost./", "https://user:pass@docs.example.com/", "https://docs.example.com:8443/"]) {
    await assert.rejects(fetchPage(url, 20, transport), /allowed/);
  }
});

test("validates every redirect and refuses mixed public/private DNS answers", async () => {
  const requests: string[] = [];
  await assert.rejects(fetchPage("https://docs.example.com/start", 20, {
    resolve: async (host) => host === "docs.example.com" ? [publicAddress] : [publicAddress, { address: "192.168.0.20", family: 4 }],
    get: async (url) => { requests.push(url.hostname); return { status: 302, location: "https://else.example.com/docs" }; },
  }), /only to public/);
  assert.deepEqual(requests, ["docs.example.com"]);
});

test("blocks downloads and HTTPS downgrades", async () => {
  const resolve = async () => [publicAddress];
  await assert.rejects(fetchPage("https://docs.example.com/", 20, {
    resolve, get: async () => ({ status: 200, contentType: "application/pdf", bytes: Buffer.from("%PDF") }),
  }), /Unsupported/);
  await assert.rejects(fetchPage("https://docs.example.com/", 20, {
    resolve, get: async () => ({ status: 302, location: "http://docs.example.com/" }),
  }), /downgrade/);
});
