# Turn bell

In Pi Roam, open your profile menu → **Your preferences → Notifications**. Switch on **Turn completion**, allow the browser permission, then use **Send test notification** to check delivery. This is off by default and the setting is per person, browser and Roam address.

A background desktop Roam tab watches live status for recent sessions it can see. It notifies when a new final answer is ready and the session is idle, not after tool steps or for stopped/failed runs. Clicking the notification opens the session. Notifications show only the session name, not the answer. Multiple tabs coalesce notifications for the same answer when browser storage and Web Locks are available.

Keep a Roam tab open and connected. This is a desktop browser notification, not Web Push; a closed, disconnected, or suspended browser cannot deliver it. Chromium and Firefox desktop require a trusted address (HTTPS or localhost) and OS notifications must be allowed. The plugin does not replay old answers when you enable it. It watches the first live page of recent sessions, not every session in the archive.

The plugin adds no model calls and does not change transcripts. Disable **Turn completion** in preferences to stop listening.
