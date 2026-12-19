import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh } from "../src/legacy/world.ts";
import { search, recall, remember, graph } from "../src/legacy/knowledge.ts";
import { delegate } from "../src/legacy/diplomacy.ts";
test("Lore ranks synonyms and filters locked sources before traversal", () => {
	const s = fresh();
	assert.match(search(s, "counterfeit signature")[0], /wax/i);
	assert(!graph(s).flat().includes("First folio"));
	s.chapter = 6;
	s.region = 2;
	assert.match(search(s, "flood annals")[0], /Flood ledger/);
	assert.match(recall(s, 6, "Oracle"), /copy/);
	assert(!graph(s).flat().includes("The brewer’s promise"));
	s.evidence.push(1);
	assert(graph(s).flat().includes("The brewer’s promise"));
});
test("Episodic recall survives save round trip with actor and session boundaries", () => {
	const s = fresh();
	remember(s, 0, "Remember my amethyst", "A purple stone");
	assert.match(
		recall(JSON.parse(JSON.stringify(s)), 0, "amethyst"),
		/amethyst/,
	);
	assert(!recall(s, 1, "amethyst").includes("amethyst"));
	assert(!recall(fresh(), 0, "amethyst").includes("amethyst"));
	for (let n = 0; n < 30; n++) remember(s, 0, "river", "blue");
	assert(s.memories[0].length <= 12);
	s.memories[0] = ["0 · amber"];
	assert(!recall(s, 0, "amber").includes("amber"));
});
test("Only designated routes may issue in-process A2A tasks", async () => {
	for (const [from, to, task] of [
		["Cedric", "Aldric", "Treaty seal"],
		["Isolde", "Seraph", "Forge warrant"],
		["Vex", "Seraph", "Order receipt"],
		["Aldric", "Cedric", "Northern dispatch"],
		["Oracle", "Isolde", "Council vote"],
	]) {
		assert.match(await delegate(from, to, task), /completed · /);
	}
	await assert.rejects(delegate("Vex", "Seraph", "Treaty seal"));
	await assert.rejects(delegate("Visitor", "Seraph", "Order"));
	await assert.rejects(delegate("Vex", "Oracle", "Order"));
	await assert.rejects(delegate("Vex", "Seraph", "A".repeat(121)));
});
