import { test } from "node:test";
import assert from "node:assert/strict";
import {
	bindingError,
	defaultBindings,
	keyName,
	repairBindings,
} from "../src/client/controls.ts";

test("Space has one gameplay name and collisions explain the existing shortcut", () => {
	assert.equal(keyName(" "), "space");
	assert.equal(keyName("W"), "w");
	assert.equal(bindingError(defaultBindings, "interact", "space"), "");
	assert.equal(bindingError(defaultBindings, "interact", "f"), "");
	assert.match(bindingError(defaultBindings, "interact", "j"), /Journal/);
	for (const key of ["b", "2", "arrowup", "pageup", "escape", "tab"]) {
		assert.match(bindingError(defaultBindings, "interact", key), /reserved/);
	}
});

test("legacy conflicts recover without losing custom bindings and swaps", () => {
	const repaired = repairBindings({
		interact: "J",
		map: "G",
		menu: "f",
		left: "d",
		right: "a",
		stars: " ",
		north: "b",
	});
	assert.equal(repaired.journal, "j");
	assert.equal(repaired.interact, "f");
	assert.equal(repaired.menu, "p");
	assert.equal(repaired.map, "g");
	assert.equal(repaired.left, "d");
	assert.equal(repaired.right, "a");
	assert.equal(repaired.stars, "space");
	assert.equal(repaired.north, "n");
	assert.equal(
		new Set(Object.values(repaired)).size,
		Object.keys(defaultBindings).length,
	);
	assert.deepEqual(repairBindings(repaired), repaired);
});
