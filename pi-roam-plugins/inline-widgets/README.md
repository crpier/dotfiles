# Inline HTML widgets

Call `crpier__inline_widgets__render({ title, html })` from code mode to show a self-contained HTML document in its own transcript row. The tool creates a session widget and saves only its reference in the row. The normal Pi Roam widget view still owns permissions, versions, state, and the sandbox.

The frame fits its content up to 640 CSS pixels; taller content can scroll. Use responsive layouts in normal document flow, not viewport-based heights. The plugin also tells agents to use charts or diagrams when they explain data better than text.

Inline frames use a transparent page canvas and inherit the chat's light/dark scheme. Leave the outer wrapper transparent and use `--pi-text`, `--pi-muted`, and `--pi-chart` for theme-aware colors. Backgrounds inside the chart (such as bar tracks and legends) are still allowed. Saved HTML versions are not rewritten.

## Existing answer-footer embeds

To embed a widget, create it with the HTML widgets tool (don't open a side pane) and end the answer with a blank line followed by this Markdown reference definition at column one:

```md
[pi-inline-widget]: /<workspace-id>/<widget-id>/<version>
```

Use the session ID as the workspace ID for a widget made in the session. Use the actual version returned by the widget tool. The reference definition is invisible in rendered Markdown; it remains in Copy. The original widget version is the initial view when the answer opens. The reader can step through versions in the embed without changing the saved reference. A widget the reader cannot open normally is not made available by embedding it.

This prototype supports one embed per finished answer, directly below its text, not between paragraphs. The preview defaults to 16rem and long widget content can scroll. To fit a specific widget, add an optional Markdown title with a height from 120 to 800 CSS pixels:

```md
[pi-inline-widget]: /<workspace-id>/<widget-id>/<version> "height=236"
```

Disable the **Inline HTML widgets** plugin to restore the normal answer footer; widgets and messages are unchanged.

Run `npm test` for syntax tests.
