import { lookup } from "node:dns/promises";
import type { LookupAddress } from "node:dns";
import { isIP } from "node:net";
import ipaddr from "ipaddr.js";
import { exaTool, responseText } from "./hosted.ts";
const ipv6Global = ipaddr.IPv6.parse("2000::");
const ipv6Special = ipaddr.IPv6.parse("2001::");
const ipv6Documentation = ipaddr.IPv6.parse("3fff::");

export function isPublicAddress(address: string): boolean {
  if (!isIP(address) || address.includes("%")) return false;
  const parsed = ipaddr.parse(address);
  if (parsed.range() !== "unicast") return false;
  if (parsed instanceof ipaddr.IPv4) return true;
  return (
    parsed.match(ipv6Global, 3) &&
    !parsed.match(ipv6Special, 23) &&
    !parsed.match(ipv6Documentation, 20)
  );
}

function publicUrl(input: string): URL {
  const url = new URL(input);
  if (url.protocol !== "https:" && url.protocol !== "http:")
    throw new Error("Only HTTP and HTTPS URLs are allowed.");
  if (url.username || url.password || url.port)
    throw new Error("URL credentials and nonstandard ports are not allowed.");
  const name = url.hostname.replace(/\.$/u, "");
  const literal = name.replace(/^\[|\]$/gu, "");
  if (isIP(literal)) {
    if (!isPublicAddress(literal))
      throw new Error("Only public IP addresses are allowed.");
  } else if (
    !name.includes(".") ||
    /(?:^|\.)(?:localhost|local|ts\.net|internal|lan|home\.arpa|test|invalid|onion)$/iu.test(
      name,
    )
  ) {
    throw new Error("Only public hostnames are allowed.");
  }
  url.hash = "";
  return url;
}

type Network = {
  resolve: (name: string) => Promise<LookupAddress[]>;
  request: typeof fetch;
};
const network: Network = {
  resolve: (host) => lookup(host, { all: true }),
  request: globalThis.fetch,
};
async function extract(
  provider: string,
  url: string,
  request: typeof fetch,
  signal: AbortSignal,
) {
  if (provider === "exa") {
    const raw = await exaTool(request, signal, "web_fetch_exa", {
      urls: [url],
    });
    const match = /^# ([^\n]+)\nURL: (https?:\/\/[^\n]+)\n+([\s\S]+)$/.exec(
      raw,
    );
    if (!match || new URL(match[2]!).href !== url)
      throw new Error("Unexpected page");
    return { title: match[1], text: match[3] };
  }
  const tavily = provider === "tavily";
  const response = await request(
    tavily ? "https://api.tavily.com/extract" : "https://r.jina.ai/",
    {
      method: "POST",
      redirect: "error",
      signal,
      headers: {
        "content-type": "application/json",
        accept: "application/json",
        ...(tavily ? { "X-Tavily-Access-Mode": "keyless" } : {}),
      },
      body: JSON.stringify(tavily ? { urls: [url] } : { url }),
    },
  );
  const data = JSON.parse(await responseText(response));
  const row = tavily ? data.results?.[0] : data.data;
  if (
    !row ||
    typeof row.url !== "string" ||
    new URL(row.url).href !== url ||
    (!tavily && data.code !== 200)
  )
    throw new Error("Unexpected page");
  return { title: row.title, text: tavily ? row.raw_content : row.content };
}
export async function fetchPage(
  input: string,
  maxChars = 12000,
  { resolve, request } = network,
) {
  if (
    input.length > 2048 ||
    !Number.isInteger(maxChars) ||
    maxChars < 1 ||
    maxChars > 24000
  )
    throw new Error("Invalid URL length or maxChars (1–24000).");
  const url = publicUrl(input);
  for (const key of url.searchParams.keys())
    if (
      /(?:token|secret|password|signature|credential|session|api[-_]?key|^(?:key|sig|auth|code|jwt)$)/i.test(
        key,
      )
    )
      throw new Error("Sensitive query parameters are not allowed.");
  const deadline = AbortSignal.timeout(30000);
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host)
    ? [{ address: host }]
    : await Promise.race([
        resolve(host),
        new Promise<never>((_, reject) =>
          deadline.addEventListener(
            "abort",
            () => reject(Error("DNS timeout")),
            { once: true },
          ),
        ),
      ]);
  if (!addresses.length || addresses.some((a) => !isPublicAddress(a.address)))
    throw new Error("Host must resolve only to public addresses.");
  for (const provider of ["tavily", "exa", "jina"]) {
    if (deadline.aborted) break;
    try {
      const signal = AbortSignal.any([deadline, AbortSignal.timeout(10000)]);
      const row = await extract(provider, url.href, request, signal);
      signal.throwIfAborted();
      if (typeof row.text !== "string" || !row.text.trim()) continue;
      const text = row.text.trim();
      return {
        provider,
        url: url.href,
        title:
          typeof row.title === "string"
            ? row.title.slice(0, 300)
            : url.hostname,
        text: text.slice(0, maxChars),
        truncated: text.length > maxChars,
      };
    } catch {
      /* Never echo provider payloads or fall back to direct HTTP. */
    }
  }
  throw new Error(
    "Hosted extraction failed (Tavily, Exa, Jina). No direct request made.",
  );
}
