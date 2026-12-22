import { defineFacet, type ThingId, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { WidgetView } from "@earendil-works/pi-roam/v1/html-widgets";
import { componentOf, Components, HostedView } from "@earendil-works/pi-roam/v1/web";
import { AnswerFoot, type AnswerFootProps, entryRenderer, type EntryRendererProps } from "@earendil-works/pi-roam/v1/web/transcript";
import { useEffect, useMemo, useRef, useState } from "react";
import { type Embed, embedFromAnswer } from "./embed.ts";
import { fittedHeight, themeChannel, themeColors } from "./fit.ts";
import styles from "./inline.module.css";
import { InlineRender } from "./plugin.ts";

type RenderData = { workspace: string; widget: string; version: number; title: string };

function RenderRow({ entry: { data } }: EntryRendererProps<RenderData>) {
  return <InlineWidget {...data} version={String(data.version)} fit />;
}

function InlineWidget({ workspace, widget, version, height, fit = false, title }: Embed & { fit?: boolean; title?: string }) {
  const host = useRef<HTMLElement>(null);
  const [size, setSize] = useState<number>();
  const [piece, setPiece] = useState<readonly string[]>([version]);
  useEffect(() => {
    if (!fit) return;
    const area = host.current;
    if (!area) return;
    const root = document.documentElement;
    const dark = window.matchMedia("(prefers-color-scheme: dark)");
    const frameOf = () => area.querySelector<HTMLIFrameElement>("iframe[data-html-widgets-frame]");
    function syncTheme() {
      const frame = frameOf();
      if (!frame?.contentWindow || !area) return;
      const scheme = root.dataset.colorScheme === "dark" || root.dataset.colorScheme === "light"
        ? root.dataset.colorScheme : dark.matches ? "dark" : "light";
      // Match the schemes on both sides so the browser leaves the transparent iframe canvas transparent.
      frame.style.colorScheme = scheme;
      const css = getComputedStyle(area);
      const colors = Object.fromEntries(Object.entries(themeColors).map(([name, token]) => [name, css.getPropertyValue(token).trim()]));
      frame.contentWindow.postMessage({ channel: themeChannel, scheme, colors }, "*");
    }
    function onMessage(event: MessageEvent) {
      const frame = frameOf();
      if (!area || !frame || !event.source || event.source !== frame.contentWindow) return;
      const next = fittedHeight(event.data, area.clientHeight - frame.clientHeight);
      if (next !== undefined) {
        setSize(next);
        syncTheme();
      }
    }
    const observer = new MutationObserver(syncTheme);
    observer.observe(root, { attributes: true, attributeFilter: ["data-color-scheme"] });
    dark.addEventListener("change", syncTheme);
    window.addEventListener("message", onMessage);
    // Load does not bubble, so capture it for frames mounted later or replaced by navigation.
    area.addEventListener("load", syncTheme, true);
    syncTheme();
    return () => {
      observer.disconnect();
      dark.removeEventListener("change", syncTheme);
      window.removeEventListener("message", onMessage);
      area.removeEventListener("load", syncTheme, true);
    };
  }, [fit]);
  const target = useMemo(() => ({
    kind: "thing" as const,
    workspace: workspace as WorkspaceId,
    thing: widget as ThingId,
  }), [workspace, widget]);
  // Hosting the normal widget view preserves its read grants, frame sandbox, and live bridge.
  return (
    <section
      ref={host}
      aria-label={title ?? "Interactive HTML widget"}
      className={styles.preview}
      data-inline-widget={widget}
      style={size === undefined && height === undefined ? undefined : { blockSize: size ?? height }}
    >
      <HostedView target={target} view={WidgetView} piece={piece} onPiece={setPiece} />
    </section>
  );
}

function InlineWidgetFoot(props: AnswerFootProps) {
  const embed = useMemo(() => embedFromAnswer(props.answer.markdown), [props.answer.markdown]);
  return (
    <>
      {embed && <InlineWidget key={`${embed.workspace}/${embed.widget}/${embed.version}`} {...embed} />}
      <props.BuiltIn {...props} />
    </>
  );
}

export default defineFacet((_host, self) => {
  entryRenderer(self, InlineRender, RenderRow);
  self.contribute(Components, [componentOf(AnswerFoot, InlineWidgetFoot, { replaces: true })]);
});
