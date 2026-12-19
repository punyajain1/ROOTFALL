import { test } from "node:test";
import assert from "node:assert/strict";
import { keysAround, sites, byDoor } from "../src/legacy/geography.ts";
import { fresh, valid } from "../src/legacy/world.ts";
import { travel, doorstep, investigate } from "../src/legacy/story.ts";
test("all front doors and both clues reachable by walking from camp", () => {
	const queue = [[0, 26]],
		seen = new Set(["0,26"]),
		found = new Set<number>();
	while (queue.length) {
		const node = queue.pop();
		if (!node) break;
		const [x, z] = node;
		found.add(byDoor(x, z));
		for (const [u, v] of [
			[x + 1, z],
			[x - 1, z],
			[x, z + 1],
			[x, z - 1],
		]) {
			const key = [u, v].join();
			if (seen.has(key) || !valid(u, v, true)) continue;
			seen.add(key);
			queue.push([u, v]);
		}
	}
	for (let i = 1; i < sites.length; i++) assert(found.has(i));
	assert(!valid(4, 20, true));
	assert(valid(0, 20, true));
});
test("chunk keys shift by a strip at boundaries with bounded residency", () => {
	const first = keysAround(-0.01, 0);
	assert.equal(first.size, 25);
	assert.equal([...keysAround(0, 0)].filter((k) => !first.has(k)).length, 5);
	for (let x = -55; x < 56; x++) assert.equal(keysAround(x, -22).size, 25);
});
test("travel discovery and private clues respect position", () => {
	const s = fresh();
	s.chapter = 5;
	assert.throws(() => travel(s, 1));
	assert.throws(() => investigate(s, 10));
	s.x = 24;
	s.z = 1;
	travel(s, 1);
	doorstep(s);
	assert.equal(s.x, 24);
	s.x = 0;
	travel(s, 1);
	assert.equal(s.region, 1);
});
