# Session naming

- After the main agent answers the third human text prompt, an unnamed session (still using Pi Roam’s first-prompt title) gets one automatic naming attempt. It won't rename a session you’ve already named.
- Right-click a session in the Coding sidebar and choose **Generate name** to name a session in the background. The menu closes immediately. This uses up to six recent human prompts from its main conversation.
- No slash command or new chat messages. The naming request uses the session’s selected model, without tools, and its usage is recorded in the main conversation. The automatic path sends only brief excerpts of the first three prompts; neither path sends tool output, attachments, or expanded mentions.

This plugin is independent of Pi’s command-line extension. Turn it off from Pi Roam’s Plugins page to stop automatic naming and remove the menu action.

Test with `npm test` and `tsc -p .`. Browser smoke-tested in Pi Roam 1.10.0 with a local mock model: automatic naming after prompt three, no extra automatic title after prompt four, the sidebar action, and usage accounting.
