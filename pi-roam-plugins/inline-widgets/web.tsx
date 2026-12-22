import { defineFacet, type ThingId, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { WidgetView } from "@earendil-works/pi-roam/v1/html-widgets";
import { componentOf, Components, HostedView } from "@earendil-works/pi-roam/v1/web";
import { AnswerFoot, type AnswerFootProps } from "@earendil-works/pi-roam/v1/web/transcript";
import { useMemo, useState } from "react";
import { type Embed, embedFromAnswer } from "./embed.ts";
import styles from "./inline.module.css";

function InlineWidget({ workspace, widget, version }: Embed) {
  const [piece, setPiece] = useState<readonly string[]>([version]);
  const target = useMemo(() => ({
    kind: "thing" as const,
    workspace: workspace as WorkspaceId,
    thing: widget as ThingId,
  }), [workspace, widget]);
  // Hosting the normal widget view preserves its read grants, frame sandbox, and live bridge.
  return (
    <section aria-label="Interactive HTML widget" className={styles.preview} data-inline-widget={widget}>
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
  self.contribute(Components, [componentOf(AnswerFoot, InlineWidgetFoot, { replaces: true })]);
});
