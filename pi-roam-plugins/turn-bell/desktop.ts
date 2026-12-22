export function permission(): NotificationPermission | "unavailable" {
	return globalThis.isSecureContext && typeof Notification === "function" ? Notification.permission : "unavailable";
}

/** One OS notification for an answer even if several tabs watch the same list. */
export async function oncePerAnswer(person: string, session: string, at: number, ring: () => boolean): Promise<void> {
	const key = `crpier.turnbell.seen:${person}`;
	const deliver = () => {
		let seen: [string, number][] = [];
		try {
			const stored: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
			if (Array.isArray(stored)) seen = stored.filter((entry): entry is [string, number] =>
				Array.isArray(entry) && typeof entry[0] === "string" && typeof entry[1] === "number");
		} catch { /* Notification tags also coalesce currently displayed duplicates. */ }
		if (seen.some(([id, last]) => id === session && last >= at) || !ring()) return;
		try { localStorage.setItem(key, JSON.stringify([[session, at], ...seen.filter(([id]) => id !== session)].slice(0, 100))); }
		catch { /* The browser may refuse storage. */ }
	};
	if (navigator.locks) await navigator.locks.request(key, deliver);
	else deliver();
}
