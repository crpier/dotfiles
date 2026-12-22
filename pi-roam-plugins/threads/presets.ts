// When a snooze can end: the quick choices, and those a person drills down to, in the device's local time.

/** A time offered: a fixed one, or one counted from the press ("In 1 hour"), not from when the menu opened. */
export type Time = { readonly at: number } | { readonly in: (pressed: number) => number };

export type Preset = {
	readonly id: "halfHour" | "hour" | "tomorrow" | "nextWeek" | "indefinite";
	readonly time: Time;
};

/** Far enough away that only the person wakes it (T3 Code's own value). */
export const INDEFINITE = Date.UTC(9999, 11, 31, 23, 59, 59);

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

export const MAX_HOURS = 24;
export const MAX_DAYS = 14;

/** `hour` o'clock on the day `days` after `now`'s. */
function clock(now: number, days: number, hour: number): Date {
	const today = new Date(now);
	return new Date(today.getFullYear(), today.getMonth(), today.getDate() + days, hour);
}

export const inHours = (count: number): Time => ({ in: (pressed) => pressed + count * HOUR });

/** The same time of day, `count` days on, also over a clock change. */
export const inDays = (count: number): Time => ({
	in: (pressed) => {
		const date = new Date(pressed);
		return date.setDate(date.getDate() + count);
	},
});

/** When `time` ends if chosen at `pressed`. */
export const endOf = (time: Time, pressed: number): number => ("at" in time ? time.at : time.in(pressed));

/** The quick choices at `now`, without a time an earlier one already gives. */
export function presetsAt(now: number): readonly Preset[] {
	const all: readonly Preset[] = [
		{ id: "halfHour", time: { in: (pressed) => pressed + 30 * MINUTE } },
		{ id: "hour", time: inHours(1) },
		{ id: "tomorrow", time: { at: clock(now, 1, 9).getTime() } },
		// The next Monday after today: a week away on a Monday.
		{ id: "nextWeek", time: { at: clock(now, (8 - new Date(now).getDay()) % 7 || 7, 9).getTime() } },
		{ id: "indefinite", time: { at: INDEFINITE } },
	];
	const ends = all.map(({ time }) => endOf(time, now));
	return all.filter((_, index) => ends.indexOf(ends[index]!) === index);
}

/** The midnights of the days after `now`'s. */
export const daysAfter = (now: number): readonly number[] =>
	Array.from({ length: MAX_DAYS }, (_, index) => clock(now, index + 1, 0).getTime());

/** The full hours of `day`, without one a clock change skips. */
export const hoursOf = (day: number): readonly number[] =>
	Array.from({ length: 24 }, (_, hour) => [hour, clock(day, 0, hour)] as const)
		.filter(([hour, date]) => date.getHours() === hour)
		.map(([, date]) => date.getTime());

const TIME = { hour: "numeric", minute: "2-digit" } as const;

export const dayLabel = (day: number, language: string): string =>
	new Date(day).toLocaleDateString(language, { weekday: "long", month: "short", day: "numeric" });

export const timeLabel = (at: number, language: string): string => new Date(at).toLocaleTimeString(language, TIME);

/** `until` as the person reads it: the time alone today, else with its day; nothing for an indefinite snooze. */
export function wakeLabel(until: number, now: number, language: string): string | undefined {
	if (until >= INDEFINITE) return undefined;
	const date = new Date(until);
	if (date.toDateString() === new Date(now).toDateString()) return timeLabel(until, language);
	const soon = until - now < 6 * 24 * HOUR;
	const day = soon ? ({ weekday: "short" } as const) : ({ month: "short", day: "numeric" } as const);
	return date.toLocaleString(language, { ...day, ...TIME });
}

/** `at` as a `datetime-local` field's value, which is local time without a zone. */
export function fieldValue(at: number): string {
	const date = new Date(at);
	const two = (part: number) => String(part).padStart(2, "0");
	const day = [String(date.getFullYear()), two(date.getMonth() + 1), two(date.getDate())].join("-");
	return `${day}T${two(date.getHours())}:${two(date.getMinutes())}`;
}
