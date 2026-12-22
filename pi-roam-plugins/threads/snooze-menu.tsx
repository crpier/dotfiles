// The snooze times under a row's clock button, the longer lists as submenus.
//
// Elanor's `Menu` has no submenu parts. Base UI's come from its context menu, the one of its menu modules a page shares
// with plugins; they are the same parts, so they work inside Elanor's `Menu`.

import { ContextMenu } from "@base-ui/react/context-menu";
import { IconButton, Menu as PlainMenu } from "@earendil-works/elanor-react";
import { ChevronRightIcon, Menu, useMessages, usePopup } from "@earendil-works/pi-roam/v1/web";
import { ClockIcon } from "./icons.tsx";
import { messages } from "./messages.ts";
import type { Time } from "./presets.ts";
import { type Branch, type Choice, useSnoozeChoices } from "./snooze-choices.ts";
import styles from "./snooze-menu.module.css";

type Choose = { readonly choose: (time: Time) => void };

export function SnoozeMenu({
	name,
	busy,
	className,
	choose,
	custom,
}: Choose & {
	readonly name: string;
	readonly busy: boolean;
	readonly className: string | undefined;
	/** Asks for a time of the person's own. */
	readonly custom: () => void;
}) {
	const { t } = useMessages(messages);
	const popup = usePopup();
	return (
		<Menu.Root popup={popup}>
			<Menu.Trigger
				render={
					<IconButton
						aria-label={t("snoozeNow", name)}
						className={className}
						density="compact"
						disabled={busy}
						hierarchy="tertiary"
					/>
				}
			>
				<ClockIcon />
			</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner align="end" sideOffset={4}>
					<Menu.Popup className={styles.popup} data-threads-presets="">
						<TopChoices choose={choose} custom={custom} />
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	);
}

/** Mounted with the popup, so its times are as of its opening. */
function TopChoices({ choose, custom }: Choose & { readonly custom: () => void }) {
	const { t } = useMessages(messages);
	const { quick, drill } = useSnoozeChoices();
	return (
		<>
			<Choices choices={quick} choose={choose} />
			<Menu.Separator className={styles.separator} />
			<Choices choices={drill} choose={choose} />
			<Menu.Separator className={styles.separator} />
			<Menu.Item closeOnClick onClick={custom}>
				{t("custom")}
			</Menu.Item>
		</>
	);
}

function Choices({ choices, choose }: Choose & { readonly choices: readonly Choice[] }) {
	return choices.map((choice) =>
		"choices" in choice ? (
			<Submenu branch={choice} choose={choose} key={choice.label} />
		) : (
			<Menu.Item closeOnClick key={choice.label} onClick={() => choose(choice.time)}>
				<span className={styles.line}>
					{choice.label}
					{choice.detail === undefined ? null : <span className={styles.detail}>{choice.detail}</span>}
				</span>
			</Menu.Item>
		),
	);
}

function Submenu({ branch, choose }: Choose & { readonly branch: Branch }) {
	return (
		<ContextMenu.SubmenuRoot>
			<ContextMenu.SubmenuTrigger className={styles.branch}>
				{branch.label}
				<ChevronRightIcon />
			</ContextMenu.SubmenuTrigger>
			<Menu.Portal>
				<Menu.Positioner align="start" alignOffset={-5} collisionPadding={8} sideOffset={2}>
					<PlainMenu.Popup className={styles.popup} data-threads-submenu={branch.label}>
						<Choices choices={branch.choices} choose={choose} />
					</PlainMenu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</ContextMenu.SubmenuRoot>
	);
}
