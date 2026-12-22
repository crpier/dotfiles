import { Button, IconButton, Sidebar, Stack } from "@earendil-works/elanor-react";
import {
	DockToRightIcon,
	homePath,
	InboxIcon,
	PiMark,
	SettingsIcon,
	useLinkHref,
} from "@earendil-works/pi-roam/v1/web";
import type { RailFootModel } from "@earendil-works/pi-roam/v1/web/coding";

export function Foot({ model }: { model: RailFootModel }) {
	const { frame, settings, inbox, things } = model;
	const compact = frame.kind === "sidebar" && frame.collapsed;
	const href = useLinkHref();
	return (
		<Stack
			align="center"
			direction={compact ? "column" : "row"}
			gap="small"
			data-coding-rail-foot=""
			style={{ padding: 8 }}
		>
			<a aria-label="Home" href={href(homePath([]))}>
				<PiMark size={20} />
			</a>
			{frame.kind === "sidebar" && (
				<Sidebar.Trigger aria-label={compact ? "Expand sidebar" : "Collapse sidebar"} data-coding-rail-collapse="">
					<DockToRightIcon />
				</Sidebar.Trigger>
			)}
			{!compact && (
				<Button
					hierarchy="tertiary"
					aria-pressed={things.shown === "all"}
					onClick={() => things.show(things.shown === "all" ? "none" : "all")}
				>
					Things
				</Button>
			)}
			{inbox?.waiting && (
				<IconButton hierarchy="tertiary" aria-label={inbox.label} title={inbox.label} onClick={inbox.toggle}>
					<InboxIcon />
				</IconButton>
			)}
			{settings && (
				<IconButton hierarchy="tertiary" aria-label="Settings" onClick={settings.toggle}>
					<SettingsIcon />
				</IconButton>
			)}
		</Stack>
	);
}
