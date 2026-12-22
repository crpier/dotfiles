import { toolSwitches } from "@earendil-works/pi-roam/v1/harness";
import { webPlugin } from "./plugin.ts";

export const switches = ["web_search", "web_fetch"] as const;
export const WebTools = webPlugin.thing("tools", toolSwitches(switches, "Web search and fetch"));
