import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";

import { bell } from "./plugin.ts";

// Includes working sessions and new inputs, not just finished sessions. That lets us seed each run's baseline before it answers.
export const Recent = bell.selection("recent", {
	kinds: [SessionWorkspace], depth: "below", sort: [{ by: "touchedAt", dir: "desc" }],
});
