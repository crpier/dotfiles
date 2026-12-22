import { deepEqual, equal } from "node:assert/strict";
import { test } from "node:test";
import { embedFromAnswer } from "../embed.ts";

const workspace = "01a29a8e-8399-759c-8835-094de8b1f844";
const widget = "01a29a90-f3c5-759c-8835-0ac576259201";
const marker = `[pi-inline-widget]: /${workspace}/${widget}/1`;

test("explicit final reference selects a specific widget version", () => {
  deepEqual(embedFromAnswer(`Here is the chart.\r\n\r\n${marker}\n`), { workspace, widget, version: "1" });
  deepEqual(embedFromAnswer(`~~~md\nexample\n~~~\n\n${marker}`), { workspace, widget, version: "1" });
});

test("a widget can opt into a bounded height in CSS pixels", () => {
  for (const height of [120, 236, 800]) {
    deepEqual(embedFromAnswer(`Chart.\n\n${marker} "height=${height}"`), { workspace, widget, version: "1", height });
  }
  for (const height of ["0", "119", "801", "240px", "100vh", "240; color:red"]) {
    equal(embedFromAnswer(`Chart.\n\n${marker} "height=${height}"`), undefined);
  }
});

test("ordinary text, code examples and invalid references do not embed", () => {
  for (const text of [marker, `Text\n${marker}`, `Text\n\n${marker}\n\nMore`, `Text\n\n    ${marker}`,
    `Text\n\n\`\`\`md\n\n${marker}`, `Text\n\n${marker.slice(0, -1)}0`, "Text\n\n[pi-inline-widget]: https://example.com/"])
    equal(embedFromAnswer(text), undefined, text);
});
