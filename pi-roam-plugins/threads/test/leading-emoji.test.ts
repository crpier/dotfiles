// Which names give their row an emoji, and what is left of them beside it.
import assert from "node:assert/strict";
import { it } from "node:test";
import { leadingEmoji } from "../leading-emoji.ts";

const CASES: readonly (readonly [string, string | undefined])[] = [
	["🚀 byteforce", "🚀"],
	["🚀byteforce", "🚀"],
	["🚀🔥 byteforce", "🚀"],
	["👩🏽‍💻 laptop", "👩🏽‍💻"],
	["🇨🇦 north", "🇨🇦"],
	["1️⃣ first", "1️⃣"],
	["\u{1F5A5}\u{FE0F} desktop", "\u{1F5A5}\u{FE0F}"],
	["\u{1F5A5} desktop", "\u{1F5A5}\u{FE0F}"],
	["\u{26A1}byteforce", "\u{26A1}"],
	["\u{26A1}\u{FE0F}byteforce", "\u{26A1}"],
	["byteforce 🚀", undefined],
	["1st", undefined],
	["#build", undefined],
	["", undefined],
];

for (const [name, emoji] of CASES)
	it(`${JSON.stringify(name)}: ${emoji ?? "none"}`, () => assert.equal(leadingEmoji(name)?.emoji, emoji));

it("gives the name without its emoji, however it is spelled", () => {
	assert.equal(leadingEmoji("😡 Wrath")?.rest, "Wrath");
	assert.equal(leadingEmoji("\u{26A1}\u{FE0F}byteforce")?.rest, "byteforce");
	assert.equal(leadingEmoji("🚀🔥 both")?.rest, "🔥 both");
	assert.equal(leadingEmoji("😡")?.rest, "");
});
