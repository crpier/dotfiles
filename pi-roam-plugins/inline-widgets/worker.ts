import { contribute, defineFacet, obj, str } from "@earendil-works/pi-roam/v1";
import { WidgetHtml, WidgetId, WidgetKind, WidgetVersion } from "@earendil-works/pi-roam/v1/html-widgets";
import { chord, defineExtension, section } from "@earendil-works/pi-roam/v1/worker";
import { answered, defineTool, HarnessPlugins, makeAsAgents, SessionHarness } from "@earendil-works/pi-roam/v1/worker/harness";
import { withInlineFrame } from "./fit.ts";
import { InlineRender, inlineWidgets, namespace, renderTool } from "./plugin.ts";

export default defineFacet((host) => {
  contribute(host, inlineWidgets.id("worker"), (self) => {
    const harness = self.registry(SessionHarness);
    self.contribute(HarnessPlugins, [defineExtension({
      name: inlineWidgets.id("visuals"),
      namespace: { name: namespace, description: "Show a chart, graph, diagram, or other HTML visual inline in the conversation." },
      sections: [section("inline-visuals", () => (
        `When a trend, comparison, or relationship is easier to understand visually, proactively show a chart or diagram with ${renderTool}. ` +
        "Also use it for visuals the person asks to see here. Pass a self-contained, responsive HTML document with labels and units. " +
        "Leave html, body, and the outer wrapper transparent, with no full-width card or border. Use --pi-text, --pi-muted, and --pi-chart for theme-aware colors. " +
        "The result appears in the transcript above your final reply; do not open a side panel or repeat the visual as prose. " +
        "Use prose or a table when clearer, and use an actual file when the person asks for an asset to save or share."
      ))],
      tools: [defineTool({
        name: renderTool,
        callers: ["tools"],
        description: "Show a finished HTML chart, diagram, or mockup as its own inline transcript row. The sandboxed frame fits its content up to 640 CSS pixels. Use normal document flow, not viewport-based heights. Leave the outer wrapper transparent and use var(--pi-text), var(--pi-muted), and var(--pi-chart). Do not call open or add a Markdown widget marker.",
        parameters: obj({ title: str({ min: 1, max: 200 }), html: WidgetHtml }),
        structuredOutputSchema: obj({ widget: WidgetId, version: WidgetVersion }),
        execute: async ({ title, html }, api, context) => {
          const here = harness.value?.objects?.here;
          if (!here) throw new Error("This session is not ready to render an inline widget.");
          const workspace = here.info.value.workspace;
          const widget = await chord((ctx) => makeAsAgents(here, undefined, WidgetKind, {
            name: title, input: { html: withInlineFrame(html) },
          }, ctx), context);
          const version = 1;
          await api.commit((tx) => tx.appendEntry(InlineRender, api.conversationId, {
            data: { workspace, widget, version, title },
          }), context);
          return answered({ widget, version });
        },
      })],
    })]);
  });
});
