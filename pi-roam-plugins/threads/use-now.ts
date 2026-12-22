// The time as the groups read it: it moves on when the next snooze ends.
import { useEffect, useState } from "react";

/** A timer stops while a device sleeps, so none is set for longer than this. */
const LONGEST = 60_000;

export function useNow(next: number | undefined): number {
	const [now, setNow] = useState(Date.now);
	useEffect(() => {
		if (next === undefined) {
			const timer = setInterval(() => setNow(Date.now()), LONGEST);
			return () => clearInterval(timer);
		}
		const wait = Math.min(Math.max(next - Date.now(), 0) + 50, LONGEST);
		const timer = setInterval(() => setNow(Date.now()), wait);
		return () => clearInterval(timer);
	}, [next]);
	useEffect(() => {
		const shown = () => {
			if (document.visibilityState === "visible") setNow(Date.now());
		};
		document.addEventListener("visibilitychange", shown);
		return () => document.removeEventListener("visibilitychange", shown);
	}, []);
	return now;
}
