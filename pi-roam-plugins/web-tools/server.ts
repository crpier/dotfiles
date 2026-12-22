import { defineFacet } from "@earendil-works/pi-roam/v1";
import { switchesValue } from "@earendil-works/pi-roam/v1/harness";
import { serveToolSwitches } from "@earendil-works/pi-roam/v1/server/harness";
import { switches, WebTools } from "./contract.ts";
import { webPlugin } from "./plugin.ts";

const value = webPlugin.thingValue(WebTools, "switches", switchesValue(switches));
export default defineFacet((host) => serveToolSwitches(host, WebTools, switches, value));
