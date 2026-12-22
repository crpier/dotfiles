// The snooze choices as a tree, drawn as a menu with submenus (`snooze-menu.tsx`) and as a sheet's steps
// (`snooze-sheet.tsx`).
import { useMessages } from "@earendil-works/pi-roam/v1/web";
import { useMemo, useState } from "react";
import { messages } from "./messages.ts";
import {
	dayLabel,
	daysAfter,
	endOf,
	hoursOf,
	inDays,
	inHours,
	MAX_DAYS,
	MAX_HOURS,
	presetsAt,
	type Time,
	timeLabel,
	wakeLabel,
} from "./presets.ts";

/** A time to choose, `detail` saying when it is. */
export type Leaf = { readonly label: string; readonly detail?: string | undefined; readonly time: Time };
export type Branch = { readonly label: string; readonly choices: readonly Choice[] };
export type Choice = Leaf | Branch;

export const language = () => document.documentElement.lang || navigator.language;

const upTo = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

/** The choices as of the first render: the quick ones, and those to drill down. */
export function useSnoozeChoices(): { readonly quick: readonly Leaf[]; readonly drill: readonly Branch[] } {
	const { t } = useMessages(messages);
	const [now] = useState(Date.now);
	return useMemo(() => {
		const lang = language();
		return {
			quick: presetsAt(now).map(({ id, time }) => {
				const end = endOf(time, now);
				return { label: t(id), detail: id === "tomorrow" ? timeLabel(end, lang) : wakeLabel(end, now, lang), time };
			}),
			drill: [
				{
					label: t("in"),
					choices: [
						{
							label: t("hours"),
							choices: upTo(MAX_HOURS).map((n) => ({ label: t("hourCount", n), time: inHours(n) })),
						},
						{
							label: t("days"),
							choices: upTo(MAX_DAYS).map((n) => ({ label: t("dayCount", n), time: inDays(n) })),
						},
					],
				},
				{
					label: t("anotherDay"),
					choices: daysAfter(now).map((day) => ({
						label: dayLabel(day, lang),
						choices: hoursOf(day).map((at) => ({ label: timeLabel(at, lang), time: { at } })),
					})),
				},
			],
		};
	}, [now, t]);
}
