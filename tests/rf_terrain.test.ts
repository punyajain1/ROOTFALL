import assert from "node:assert/strict";
import { test } from "node:test";
import { generateTerrain } from "../src/client/rf_terrain.ts";

test("prefetched terrain survives worker cloning and matches a synchronous rebuild", () => {
	for (const density of [0.5, 0.85, 1.05, 1.25]) {
		const terrain = generateTerrain(-1, 2, 20261219, density);
		assert(terrain.hasRiver && terrain.lit.length && terrain.solid.length);
		assert.deepEqual(structuredClone(terrain), generateTerrain(-1, 2, 20261219, density));
		for (const batch of [terrain.ground, terrain.solid, terrain.lit]) {
			for (const block of batch) {
				assert.equal(block.length, 7);
				assert(block.every(Number.isFinite));
			}
		}
		assert.notDeepEqual(terrain, generateTerrain(-1, 2, 712, density));
	}
});
