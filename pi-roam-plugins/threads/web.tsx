// The page's part: the coding app's rail replaced, the sessions' menu items, the texts.
import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { Components, command, componentOf, pageHold } from "@earendil-works/pi-roam/v1/web";
import { CodingRailActions, RailFootView, RailView } from "@earendil-works/pi-roam/v1/web/coding";
import { ACTIONS } from "./actions.ts";
import { Foot } from "./foot.tsx";
import { messages } from "./messages.ts";
import { ThreadsRail } from "./rail.tsx";
import { SettleHold, SettleSession } from "./settle-command.tsx";
import { SidebarSessionCommands } from "./sidebar-shortcuts.tsx";

export default defineFacet((_host, self) => {
	command(self, SettleSession);
	for (const shortcut of SidebarSessionCommands) command(self, shortcut);
	pageHold(self, SettleHold);
	self.contribute(Components, [
		componentOf(RailFootView, Foot, { replaces: true }),
		componentOf(RailView, ThreadsRail, { replaces: true }),
	]);
	self.contribute(CodingRailActions, ACTIONS);
	self.contribute(Translations, messages.translations);
});
