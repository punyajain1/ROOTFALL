import { sites } from "../src/legacy/geography.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, places, nearest } from "../src/legacy/world.ts";
import { campaign, solutions } from "../src/legacy/content.ts";
import { travel, train } from "../src/legacy/story.ts";
import { invoke } from "../src/legacy/quest.ts";
import { restore, advance } from "../src/legacy/simulation.ts";
test("legacy save, all eleven decisions, trade, evidence, delegation and endings", async () => {
	const s = restore({ stage: 4, history: [[], []] }, fresh());
	assert.equal(s.chapter, 1);
	assert.throws(() => travel(s, 8));
	assert.throws(() => train(s, 7));
	advance(s);
	train(s, 0);
	assert.throws(() => train(s, 0));
	for (let c = 1; c < 12; c++) {
		const t = campaign[c];
		s.region = 0;
		s.x = sites[t.region][0];
		s.z = sites[t.region][1] + 2;
		travel(s, t.region);
		const stand = (i: number) => {
			s.x = places[i].x;
			s.z = places[i].z;
			assert.equal(nearest(s), i);
		};
		stand(t.who);
		await assert.rejects(invoke(s, t.who, "verdict_0"));
		stand(20);
		await invoke(s, 20, "inspect_stone");
		stand(t.who);
		if (c === 2) {
			await invoke(s, 10, "buy_charm");
			await invoke(s, 10, "sell_charm");
			assert.equal(s.stock, 2);
		}
		if (c === 1) {
			assert.match(await invoke(s, t.who, "verdict_0"), /Denied/);
			assert.equal(s.chapter, 1);
		}
		if (c === 7) {
			stand(14);
			await invoke(s, 14, "dawn_vote");
			stand(t.who);
		}
		if (c === 5) assert.match(await invoke(s, 8, "lock_press"), /Denied/);
		if (c === 6) assert.match(await invoke(s, 6, "cite_ledger"), /Denied/);
		const actions: Record<number, string[]> = {
			3: ["record_dream"],
			5: ["permit_read", "permit_press", "lock_press"],
			6: ["read_index", "cite_ledger"],
			7: ["dusk_vote"],
			11: ["audit_mandate"],
		};
		for (const tool of actions[c] || []) await invoke(s, t.who, tool);
		if (c === 11) {
			await assert.rejects(invoke(s, t.who, "verdict_3"));
			const ascended = structuredClone(s);
			ascended.discoveries = [9, 10];
			ascended.items.push("Sun compass");
			await invoke(ascended, t.who, "verdict_3");
			assert.match(ascended.ending, /Ascension/);
			const copy = structuredClone(s);
			await invoke(copy, t.who, "verdict_2");
			assert.match(copy.ending, /Quiet/);
		}
		await invoke(s, t.who, `verdict_${solutions[c]}`);
		assert.equal(s.chapter, c + 1);
	}
	assert.match(s.ending, /Listening/);
	assert(s.items.includes("Star atlas"));
	assert(s.events.some((e) => e.includes("A2A")));
});

test("dial rejects wrong signs, pays once and cannot operate outside crypt", async () => {
	const s = fresh();
	s.chapter = 9;
	await assert.rejects(invoke(s, 22, "turn_1"));
	s.x = -24;
	s.z = 1;
	travel(s, 7);
	s.x = 4;
	s.z = -4;
	for (const n of [0, 1, 2, 1, 0, 2, 1, 0, 2]) await invoke(s, 22, `turn_${n}`);
	assert.equal(s.xp, 100);
	assert.equal(s.items[0], "Sun compass");
});
