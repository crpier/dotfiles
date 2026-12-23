import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { CheckRow, DescriptionIcon } from "@earendil-works/pi-roam/v1/web";
import { switchesPage } from "@earendil-works/pi-roam/v1/web/harness";
import { switches, WebTools } from "./contract.ts";
import { webPlugin } from "./plugin.ts";

const messages = webPlugin.messages({ en: {
  title: "Web search and fetch",
  note: "Public queries go to Exa or Tavily. Public URLs go to Tavily, Exa or Jina, never directly to the site.",
  hidden: "Disabled here: agents here and below get no web search or fetch tools.",
  search: "Search the public web",
  fetch: "Read public web pages",
} });

export default defineFacet((_host, self) => {
  self.contribute(Translations, messages.translations);
  switchesPage(self, WebTools, {
    makeRow: CheckRow, title: messages.message("title"), icon: DescriptionIcon,
    switches, note: messages.message("note"), hiddenLine: messages.message("hidden"),
    labels: { web_search: { label: messages.message("search") }, web_fetch: { label: messages.message("fetch") } },
  });
});
