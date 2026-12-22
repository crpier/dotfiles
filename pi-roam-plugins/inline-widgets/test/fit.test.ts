import { equal, match, ok } from "node:assert/strict";
import { test } from "node:test";
import { fitChannel, fittedHeight, withInlineFrame } from "../fit.ts";

test("fit rounds content and chrome to a bounded iframe height", () => {
  equal(fittedHeight({ channel: fitChannel, height: 231.1 }, 20), 252);
  equal(fittedHeight({ channel: fitChannel, height: 5 }, 0), 96);
  equal(fittedHeight({ channel: fitChannel, height: 900 }, 0), 640);
});

test("unrecognized or malformed messages do not resize a frame", () => {
  for (const data of [null, "hello", {}, { channel: "other", height: 231 },
    ...["240", Infinity, NaN, -20, 0].map((height) => ({ channel: fitChannel, height }))]) {
    equal(fittedHeight(data, 0), undefined);
  }
});

test("reporter is inserted in the document body without changing its doctype", () => {
  const html = withInlineFrame("<!doctype html><html><body><main>Chart</main></body></html>");
  ok(html.startsWith("<!doctype html><html><body><main>Chart</main><style>"));
  match(html, /<\/script><\/body><\/html>$/);
});

test("the inline theme clears only the page background and exposes chat colors", () => {
  const html = withInlineFrame('<!doctype html><main style="background:tomato">Chart</main>');
  match(html, /:root\[data-pi-inline\], :root\[data-pi-inline\] body \{ background: transparent !important; \}/);
  match(html, /--pi-text/);
  match(html, /<main style="background:tomato">/);
});
