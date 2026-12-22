// The person's marks, held by the rail for its menu items too: an item runs outside React with no way to hold an
// object, and the rail is mounted whenever one of its rows' menus is open.
import { MyMarks } from "@earendil-works/pi-roam/v1";
import { useHeld } from "@earendil-works/pi-roam/v1/web";
import { useEffect } from "react";
import type { SetMark } from "./filing.ts";

const NO_READ = [] as const;

let held: SetMark | undefined;

/** Holds the marks for `heldMarks` while the calling component is mounted. */
export function useMarksForMenus(): void {
	const hold = useHeld(MyMarks, {}, NO_READ);
	const marks = hold.kind === "ready" ? hold.held : undefined;
	useEffect(() => {
		if (marks === undefined) return;
		const set: SetMark = (args, ctx) => marks.plain.set(args, ctx);
		held = set;
		return () => {
			if (held === set) held = undefined;
		};
	}, [marks]);
}

export function heldMarks(): SetMark {
	if (held === undefined) throw new Error("threads: the marks aren't held");
	return held;
}
