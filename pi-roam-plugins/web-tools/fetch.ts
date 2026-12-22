import { lookup, type LookupAddress } from "node:dns/promises";
import { request as httpRequest, type IncomingMessage } from "node:http";
import { request as httpsRequest } from "node:https";
import { isIP } from "node:net";
import ipaddr from "ipaddr.js";
import { parse, type DefaultTreeAdapterTypes as Tree } from "parse5";

const MAX_BYTES = 1_000_000;
const MAX_REDIRECTS = 4;
const ipv6Global = ipaddr.IPv6.parse("2000::");
const ipv6Special = ipaddr.IPv6.parse("2001::");
const ipv6Documentation = ipaddr.IPv6.parse("3fff::");

export function isPublicAddress(address: string): boolean {
  if (!isIP(address) || address.includes("%")) return false;
  const parsed = ipaddr.parse(address);
  if (parsed.range() !== "unicast") return false;
  if (parsed instanceof ipaddr.IPv4) return true;
  return parsed.match(ipv6Global, 3) && !parsed.match(ipv6Special, 23) && !parsed.match(ipv6Documentation, 20);
}

function publicUrl(input: string): URL {
  const url = new URL(input);
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Only HTTP and HTTPS URLs are allowed.");
  if (url.username || url.password || url.port) throw new Error("URL credentials and nonstandard ports are not allowed.");
  const name = url.hostname.replace(/\.$/u, "");
  const literal = name.replace(/^\[|\]$/gu, "");
  if (isIP(literal)) {
    if (!isPublicAddress(literal)) throw new Error("Only public IP addresses are allowed.");
  } else if (!name.includes(".") || /(?:^|\.)(?:localhost|local|internal|lan|home\.arpa|test|invalid|onion)$/iu.test(name)) {
    throw new Error("Only public hostnames are allowed.");
  }
  url.hash = "";
  return url;
}

type Reply = { status: number; location?: string; contentType?: string; bytes?: Buffer };
type WebNetwork = {
  resolve: (host: string) => Promise<LookupAddress[]>;
  get: (url: URL, address: LookupAddress, signal: AbortSignal) => Promise<Reply>;
};

function request(url: URL, address: LookupAddress, signal: AbortSignal): Promise<IncomingMessage> {
  const send = url.protocol === "https:" ? httpsRequest : httpRequest;
  return new Promise((resolve, reject) => {
    const req = send(url, {
      agent: false, // No shared sockets or proxy policy; connect to the vetted address for this request only.
      family: address.family,
      autoSelectFamily: false,
      // Preserve the original Host and TLS name; do not resolve again at connect time.
      lookup: (_hostname, _options, callback) => callback(null, address.address, address.family),
      signal,
      headers: { "user-agent": "PiRoam-WebFetch/0.1", accept: "text/html,text/plain,text/markdown,application/xhtml+xml,application/json", "accept-encoding": "identity" },
    }, resolve);
    req.on("error", reject);
    req.end();
  });
}

const network: WebNetwork = {
  resolve: (host) => lookup(host, { all: true }),
  get: async (url, address, signal) => {
    const response = await request(url, address, signal);
    try {
      const status = response.statusCode ?? 0;
      if (status < 200 || status >= 300) return { status, location: response.headers.location };
      const contentType = response.headers["content-type"];
      if (!supported(contentType)) throw new Error("Unsupported page type; expected HTML, plain text, Markdown, or JSON.");
      const encoding = response.headers["content-encoding"];
      if (encoding && encoding.toLowerCase() !== "identity") throw new Error("Unsupported content encoding.");
      if (Number(response.headers["content-length"]) > MAX_BYTES) throw new Error("Page exceeds the 1 MB download limit.");
      const chunks: Buffer[] = [];
      let total = 0;
      for await (const chunk of response as AsyncIterable<Buffer>) {
        total += chunk.byteLength;
        if (total > MAX_BYTES) throw new Error("Page exceeds the 1 MB download limit.");
        chunks.push(chunk);
      }
      return { status, contentType, bytes: Buffer.concat(chunks, total) };
    } finally { response.destroy(); }
  },
};

function supported(contentType?: string): boolean {
  return /^(text\/(?:html|plain|markdown)|application\/(?:xhtml\+xml|json))\s*(?:;|$)/iu.test(contentType ?? "");
}

function within<T>(pending: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) abort();
    void pending.then(resolve, reject).finally(() => signal.removeEventListener("abort", abort));
  });
}

const BLOCKS = new Set("article aside blockquote br dd div dl dt figcaption h1 h2 h3 h4 h5 h6 hr li main ol p pre section table td th tr ul".split(" "));
const OMIT = new Set("script style noscript template nav footer iframe svg form".split(" "));
function hidden(node: Tree.Node): boolean {
  return "tagName" in node && (OMIT.has(node.tagName) || node.attrs.some(
    ({ name, value }) => name === "hidden" || (name === "aria-hidden" && value === "true"),
  ));
}

function find(node: Tree.Node, tag: string): Tree.Element | undefined {
  const stack = [node];
  while (stack.length) {
    const next = stack.pop()!;
    if (hidden(next)) continue;
    if ("tagName" in next && next.tagName === tag) return next;
    if ("childNodes" in next) for (let i = next.childNodes.length - 1; i >= 0; i--) stack.push(next.childNodes[i]);
  }
}

function textOf(root: Tree.Node): string {
  const parts: string[] = [];
  const stack: (Tree.Node | null)[] = [root];
  while (stack.length) {
    const node = stack.pop();
    if (node == null) { parts.push("\n"); continue; }
    if (hidden(node)) continue;
    if ("value" in node && node.nodeName === "#text") { parts.push(node.value); continue; }
    if ("tagName" in node && BLOCKS.has(node.tagName)) { parts.push("\n"); stack.push(null); }
    if ("childNodes" in node) for (let i = node.childNodes.length - 1; i >= 0; i--) stack.push(node.childNodes[i]);
  }
  return parts.join("").replace(/[^\S\n]+/gu, " ").replace(/ *\n */gu, "\n").replace(/\n{3,}/gu, "\n\n").trim();
}

function extractHtml(html: string): { title: string; text: string } {
  const document = parse(html, { scriptingEnabled: false });
  const titleNode = find(document, "title");
  const body = find(document, "body") ?? document;
  const main = find(body, "main") ?? find(body, "article");
  return { title: titleNode ? textOf(titleNode).slice(0, 300) : "", text: (main && textOf(main)) || textOf(body) };
}

export async function fetchPage(input: string, limit = 12_000, transport: WebNetwork = network) {
  if (input.length > 2048) throw new Error("URL must be at most 2048 characters.");
  if (!Number.isInteger(limit) || limit < 1 || limit > 24_000) throw new Error("Character limit must be 1–24000.");
  let url = publicUrl(input);
  const signal = AbortSignal.timeout(12_000);
  try {
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      signal.throwIfAborted();
      const host = url.hostname.replace(/^\[|\]$/gu, "");
      const family = isIP(host);
      const addresses = family ? [{ address: host, family }] : await within(transport.resolve(host), signal);
      if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) {
        throw new Error("Hostname must resolve only to public IP addresses.");
      }
      const address = addresses.find(({ family }) => family === 4) ?? addresses[0];
      const reply = await within(transport.get(url, address, signal), signal);
      if ([301, 302, 303, 307, 308].includes(reply.status)) {
        if (!reply.location || hop === MAX_REDIRECTS) throw new Error("Missing redirect destination or too many redirects.");
        const next = publicUrl(new URL(reply.location, url).href);
        if (url.protocol === "https:" && next.protocol !== "https:") throw new Error("HTTPS downgrade redirects are not allowed.");
        url = next;
        continue;
      }
      if (reply.status < 200 || reply.status >= 300) throw new Error(`Page returned HTTP ${reply.status}.`);
      const type = reply.contentType ?? "";
      if (!supported(type) || !reply.bytes) throw new Error("Unsupported or missing page content.");
      const encoding = /charset\s*=\s*["']?([\w-]+)/iu.exec(type)?.[1];
      let decoder: TextDecoder;
      try { decoder = new TextDecoder(encoding); } catch { decoder = new TextDecoder(); }
      const raw = decoder.decode(reply.bytes);
      const { title, text } = /^(text\/html|application\/xhtml\+xml)/iu.test(type) ? extractHtml(raw) : { title: "", text: raw.trim() };
      if (!text) throw new Error("Page had no readable text. This tool does not run JavaScript.");
      const sliced = text.slice(0, limit).replace(/[\uD800-\uDBFF]$/u, "");
      return { url: url.href, title, text: sliced, truncated: sliced.length < text.length };
    }
  } catch (error) {
    if (signal.aborted) throw new Error("Page fetch exceeded its deadline.");
    throw error;
  }
  throw new Error("Too many redirects.");
}
