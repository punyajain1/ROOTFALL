import { test } from "node:test";
import assert from "node:assert/strict";
import { fresh, places } from "../src/legacy/world.ts";
import { restore, advance } from "../src/legacy/simulation.ts";
import { activity } from "../src/legacy/routines.ts";
import { talk } from "../src/legacy/agents.ts";
import { campaign } from "../src/legacy/content.ts";

test("restore hardens legacy, null, sparse, and malformed save shapes", () => {
	const fromNull = restore(null, fresh());
	assert.equal(fromNull.history.length, 22);
	assert.equal(fromNull.rep.length, 22);
	assert.equal(fromNull.bonds.length, 9);
	assert.equal(fromNull.news.length, 20);
	assert.equal(fromNull.factions.length, 2);

	const legacy = restore(
		{
			stage: 4,
			rep: [1],
			bonds: [],
			news: [],
			factions: [],
			history: [[]],
			memories: [] as unknown as Record<string, string[]>,
		},
		fresh(),
	);
	assert.equal(legacy.chapter, 1);
	assert.equal(legacy.xp, 100);
	assert.equal(legacy.rep.length, 22);
	assert.equal(legacy.rep[0], 1);
	assert.equal(legacy.bonds.length, 9);
	assert.equal(legacy.news.length, 20);
	assert.equal(legacy.factions.length, 2);
	assert.equal(legacy.history.length, 22);
	assert.deepEqual(legacy.memories, {});
});

test("advance ticks once per 45s window and reflects trust, compass and ending", () => {
	const s = fresh();
	assert.equal(advance(s, 45000 * 10), true);
	assert.equal(advance(s, 45000 * 10 + 1000), false);
	assert.match(s.news[0] || s.news[1], /copied at dawn/i);

	s.trust = -1;
	assert.equal(advance(s, 45000 * 11), true);
	assert.match(s.rumors[0], /refused/i);

	s.trust = 2;
	s.items.push("Sun compass");
	assert.equal(advance(s, 45000 * 12), true);
	assert.match(s.rumors[0], /compass/i);

	s.ending = "The Listening Crown";
	assert.equal(advance(s, 45000 * 13), true);
	assert.match(s.rumors[0], /final mandate/i);
});

test("activity and offline talk reflect duty, standing, rumors and ending", async () => {
	delete process.env.PROVIDER;
	const s = fresh();
	assert.match(activity(s, 0, 0), /registry/i);
	s.trust = -1;
	assert.match(activity(s, 0, 0), /closely/i);
	assert.match(await talk(s, 0, "What is your duty right now?"), /closely/i);
	assert.match(await talk(s, 0, "What is my standing?"), /standing/i);

	s.trust = 2;
	s.news[0] = "Lanterns lit along the north road.";
	assert.match(await talk(s, 0, "Any rumor?"), /north road/i);

	s.ending = "The Quiet Crown — every village keeps its own seed.";
	assert.match(activity(s, 0, 0), /open roads/i);
	assert.match(await talk(s, 0, "Tell me about the ending"), /Quiet Crown/i);
	assert.equal(s.chapter, 0);

	// Check offline responses across all campaign speakers never throw or grant progress.
	const world = fresh();
	world.chapter = 11;
	for (const c of campaign.slice(1)) {
		world.region = c.region;
		const who = c.who;
		world.x = places[who].x;
		world.z = places[who].z;
		const reply = await talk(world, who, "What is your duty?");
		assert.match(reply, /Offline guide/);
	}
	assert.equal(world.chapter, 11);
});
