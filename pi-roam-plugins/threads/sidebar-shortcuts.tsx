import type { WorkspaceId } from "@earendil-works/pi-roam/v1";
import { type Command, type Links, useCommand, useLinks } from "@earendil-works/pi-roam/v1/web";
import { messages } from "./messages.ts";
import { threadsPlugin } from "./plugin.ts";

export const SidebarSessionCommands: readonly Command[] = Array.from({ length: 9 }, (_, i) => ({
	id: threadsPlugin.id(`sidebar-session-${i + 1}`),
	title: messages.message("openSidebarSession", i + 1),
	keys: [`ctrl+${i + 1}`],
}));

export function SidebarShortcuts({ rows }: { readonly rows: readonly { readonly row: WorkspaceId }[] }) {
	const { open } = useLinks();
	return SidebarSessionCommands.map((command, i) => (
		<SidebarShortcut command={command} key={command.id} open={open} workspace={rows[i]?.row} />
	));
}

function SidebarShortcut({
	command,
	open,
	workspace,
}: {
	readonly command: Command;
	readonly open: Links["open"];
	readonly workspace: WorkspaceId | undefined;
}) {
	useCommand(command, workspace === undefined ? undefined : () => open({ kind: "workspace", workspace }));
	return null;
}
