# Web search and fetch

Native agent tools for public search and page reading. No MCP, browser profile, cookies, or JavaScript rendering. The `crpier__web_tools__tools` namespace exposes `web_search` and `web_fetch`; both can be switched independently in Roam Agent tools settings.

## Setup

Install dependencies with `npm ci --ignore-scripts`. Install this folder as a Pi Roam plugin source. `web_fetch` needs no credentials. For `web_search`, set `EXA_API_KEY`, `TAVILY_API_KEY`, or both in the environment that **starts Pi Roam** (exporting them in a separate shell does not change a running process). Use your normal secret manager. Do not put keys in the repository or a conversation. Searches send the query to the provider(s) used. No keys are sent during page fetching.

Search tries Exa first if configured, then Tavily on rate limits, quota errors, network problems, or invalid responses. A rejected request such as HTTP 400 or 401 stops the search. An empty successful search is not an error. Each attempt has a 5-second limit, with a 12-second overall deadline. Providers are called through their HTTP interfaces, not through MCP.

Fetch follows up to four redirects and checks all resolved addresses at each hop. It connects to a checked address without a second DNS lookup, preserves TLS certificate verification, and disallows HTTPS-to-HTTP redirects. It accepts public HTTP(S) on default ports, HTML, plain text, Markdown, and JSON. It does not retrieve PDFs, sign in, or execute scripts. Fetch is limited to 12 seconds and 1 MB; output is capped at 24,000 characters (12,000 by default). Page text and snippets are untrusted.

Run `npm test` for deterministic provider and page tests.
