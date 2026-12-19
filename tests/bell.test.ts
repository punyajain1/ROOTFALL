import { test } from "node:test";
import assert from "node:assert/strict";
import { hearBell } from "../src/legacy/bell.ts";
import { advance, restore } from "../src/legacy/simulation.ts";
import { fresh } from "../src/legacy/world.ts";

test("Ink branches survive save, prompt one delayed reply and grant no permission", () => {
	for (const choice of [0, 1]) {
		const s = { ...fresh(), stage: 1, z: 1 };
		assert.equal(hearBell(s, -1).choices.length, 2);
		const result = hearBell(s, choice);
		assert.match(result.line, choice ? /runner comes back/ : /funeral peal/);
		const loaded = restore(JSON.parse(JSON.stringify(s)), fresh());
		assert.deepEqual(hearBell(loaded, -1), result);
		assert.throws(() => hearBell(loaded, 1 - choice));
		assert.equal(advance(loaded, (loaded.ticks + 1) * 45000), true);
		assert.match(loaded.news[1], choice ? /second witness/ : /burial slip/);
		advance(loaded, (loaded.ticks + 1) * 45000);
		assert.equal(
			loaded.events.filter((e) => e.startsWith("Bram → Elowen · I ")).length,
			1,
		);
		assert.equal(loaded.stage, 1);
		assert.equal(loaded.flag, "");
		assert.equal(s.bellAnswered, false);
	}
});
test("Bell rejects remote, premature and invalid choices and repairs old saves", () => {
	const s = restore({ bellChoice: 15, bellAnswered: true }, fresh());
	assert.equal(s.bellChoice, -1);
	assert.equal(s.bellAnswered, false);
	assert.throws(() => hearBell(s, 1));
	s.stage = 1;
	for (const id of [2, 0.1, -2]) assert.throws(() => hearBell(s, id));
	s.z = 30;
	assert.throws(() => hearBell(s, 0));
});

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { service } from "../src/legacy/quest.ts";
import { talk } from "../src/legacy/agents.ts";

test("Only the witnesses recall the bell through MCP and offline dialogue", async () => {
	const s = { ...fresh(), stage: 1, z: 1 };
	hearBell(s, 1);
	for (const actor of [0, 1, 6]) {
		const server = service(s, actor);
		const client = new Client({ name: "bell-check", version: "1" });
		const [a, b] = InMemoryTransport.createLinkedPair();
		try {
			await server.connect(a);
			await client.connect(b);
			const read = async () => {
				const result = await client.readResource({
					uri: "rootfall://local/ledger",
				});
				const content = result.contents[0];
				assert("text" in content);
				return JSON.parse(content.text).bell;
			};
			if (actor === 0) {
				assert.match(await read(), /runner/);
				advance(s, (s.ticks + 1) * 45000);
				s.news[1] = "Unrelated news";
			}
			if (actor < 2) assert.match(await read(), /second witness/);
			else assert.equal(await read(), undefined);
		} finally {
			await client.close();
			await server.close();
		}
	}
	const original = process.env;
	try {
		process.env = { PROVIDER: "offline" };
		assert.match(await talk(s, 1, "What about the bell?"), /second witness/);
	} finally {
		process.env = original;
	}
});
