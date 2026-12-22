import assert from "node:assert/strict";
import { test } from "node:test";
import { clip, firstPromptName, parseTitle, titlePrompt } from "../title.ts";

test("same fallback as Pi Roam for a first prompt", () => {
	assert.equal(firstPromptName(" Build\n an API\x00 "), "Build an API");
	assert.equal(clip(`${"x".repeat(99)}👍`, 100), "x".repeat(99));
});

test("uses only valid one-line titles", () => {
	assert.equal(parseTitle('  "Pi Roam naming"  '), "Pi Roam naming");
	for (const text of ["", "One\nTwo", "One\u2028Two", "a".repeat(101)]) assert.equal(parseTitle(text), undefined);
});

test("keeps user excerpts bounded and separate from instructions", () => {
	const prompt = titlePrompt(["x".repeat(2000), "Another prompt"]);
	assert.ok(prompt.includes("x".repeat(1200)));
	assert.ok(!prompt.includes("x".repeat(1201)));
	assert.ok(prompt.endsWith('","Another prompt"]'));
});
