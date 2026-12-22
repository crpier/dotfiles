// A project's two letters and colour, as T3 Code gives one without an icon of its own.

/** The first letters of its first two words; a single word's first and last. */
export function initials(name: string): string {
	const words = name.split(/[^\p{L}\p{N}]+/u).filter((word) => word !== "");
	const [first = "", second] = words;
	const letters = second === undefined ? [first.at(0), first.length > 1 ? first.at(-1) : ""] : [first[0], second[0]];
	return letters.join("").toUpperCase();
}

/** A hue the name always gets, in degrees. */
export function hue(name: string): number {
	let hash = 0;
	for (const letter of name) hash = (hash * 31 + (letter.codePointAt(0) ?? 0)) >>> 0;
	return hash % 360;
}
