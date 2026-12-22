# Inline HTML widgets

Shows the normal sandboxed HTML widget view below a finished assistant answer. No server or worker code, and no separate iframe implementation. The Pi Roam widget itself still owns permissions, versions, state, and the frame bridge.

To embed a widget, create it with the HTML widgets tool (don't open a side pane) and end the answer with a blank line followed by this Markdown reference definition at column one:

```md
[pi-inline-widget]: /<workspace-id>/<widget-id>/<version>
```

Use the session ID as the workspace ID for a widget made in the session. Use the actual version returned by the widget tool. The reference definition is invisible in rendered Markdown; it remains in Copy. The original widget version is the initial view when the answer opens. The reader can step through versions in the embed without changing the saved reference. A widget the reader cannot open normally is not made available by embedding it.

This prototype supports one embed per finished answer, directly below its text, not between paragraphs. The preview has a bounded height and long widget content can scroll. Disable the **Inline HTML widgets** plugin to restore the normal answer footer; widgets and messages are unchanged.

Run `npm test` for syntax tests.
