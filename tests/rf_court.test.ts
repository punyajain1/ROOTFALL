import { test } from "node:test";
import assert from "node:assert/strict";
import { freshV2, createEmptyBookV2 } from "../src/campaign/book.ts";
import { startTrial, audience } from "../src/campaign/crossing.ts";
import { advanceSimulationV2 } from "../src/campaign/rules.ts";
import { decodeBackup } from "../src/local/storage.ts";
import {
	houses,
	ties,
	rank,
	quorum,
	wildcards,
	loyal,
} from "../src/shared/rf_court.ts";
import { offices, missing } from "../src/shared/rf_dominion.ts";
import type { NpcId, WorldSlotV2 } from "../src/shared/rf_types.ts";
import { NPC_DEFS } from "../src/shared/rf_catalog.ts";

function act(s: WorldSlotV2, id: NpcId, choice: string) {
	const a = s.actors[id];
	Object.assign(s, { floorId: a.floorId, x: a.x, z: a.z });
	return audience(s, id, choice);
}
function recruit(s: WorldSlotV2, id: NpcId) {
	act(s, id, "study");
	act(s, id, offices[id].method);
	assert(loyal(s, id), id);
}
function begin() {
	const s = freshV2(3);
	startTrial(s);
	act(s, "bram", "watch");
	act(s, "bram", "notice");
	for (const cargo of ["grain", "silver"]) {
		act(s, "bram", cargo);
		advanceSimulationV2(s, 13);
	}
	return s;
}
test("Seven pairs plus four independents form a closed 18-person graph", () => {
	const ids = new Set([...houses.flatMap(([, a, b]) => [a, b]), ...wildcards]);
	assert.equal(ids.size, 18);
	assert.deepEqual(ids, new Set(NPC_DEFS.map((n) => n.id)));
	for (const [, a, b] of houses) {
		const outsiders = houses.filter(
			([, x, y]) =>
				x !== a &&
				[...ties[a].slice(1, 4), ...ties[b].slice(1, 4)].some(
					(id) => id === x || id === y,
				),
		);
		assert(outsiders.length >= 2, a);
	}
});
test("Gossip travels two hops, persists and never confers an office", () => {
	const s = begin();
	act(s, "tomas", "plant");
	assert.equal(s.actors.flint.trust, 0);
	advanceSimulationV2(s, 7);
	assert.equal(s.actors.flint.trust, 1);
	assert.equal(s.actors.sable.trust, 0);
	const book = createEmptyBookV2();
	book.active = 3;
	book.slots[3] = s;
	const saved = decodeBackup(JSON.stringify(book)).slots[3];
	assert(saved);
	advanceSimulationV2(saved, 7);
	assert.equal(saved.actors.sable.trust, 1);
	assert(!loyal(saved, "sable"));
	advanceSimulationV2(saved, 30);
	assert.equal(saved.actors.sable.trust, 1);
	assert.equal(saved.trial?.court?.news.length, 0);
});
test("Isolde opens a timed review at rank three and patches a disputed office", () => {
	const s = begin();
	recruit(s, "ash");
	recruit(s, "sable");
	s.actors.sable.knownFacts.push("forged_record");
	assert.equal(rank(s), 2);
	assert.equal(Boolean(s.trial?.court?.inquiry), false);
	recruit(s, "vex");
	assert.equal(rank(s), 3);
	assert.equal(s.trial?.court?.inquiry?.target, "vex");
	advanceSimulationV2(s, 89);
	assert(loyal(s, "vex"));
	advanceSimulationV2(s, 2);
	assert(!loyal(s, "vex"));
	assert.equal(quorum(s), 1);
	assert(s.actors.vex.knownFacts.includes("patched"));
	recruit(s, "vex");
	advanceSimulationV2(s, 100);
	assert(loyal(s, "vex"));
});
test("Audit can be contested, Treasury is finite and a three-seat law cannot grant a crown", () => {
	const s = begin();
	for (const n of ["ash", "sable", "vex", "iris", "elowen"] as const)
		recruit(s, n);
	assert.equal(quorum(s), 3);
	act(s, "aldric", "agenda");
	assert(s.towerDoorOpen);
	recruit(s, "architect");
	assert.throws(() => act(s, "architect", "throne"));
	assert.throws(() => act(s, "maren", "divert"));
	recruit(s, "nyra");
	recruit(s, "maren");
	const before = s.coins;
	act(s, "maren", "divert");
	assert.equal(s.trial?.court?.inquiry?.target, "maren");
	act(s, "isolde", "contest");
	assert.equal(Boolean(s.trial?.court?.inquiry), false);
	for (let i = 1; i < 6; i++) act(s, "maren", "divert");
	assert.equal(s.coins, before + 60);
	assert.throws(() => act(s, "maren", "divert"));
});
test("Rowan ignores official records and opens a cave route only after Lina backs the player", () => {
	const s = begin();
	s.actors.rowan.knownFacts.push("proxy_seal", "official");
	assert.deepEqual(missing(s, "rowan"), ["lina"]);
	act(s, "rowan", "bluff");
	assert.throws(() => act(s, "rowan", "tunnel"));
	recruit(s, "lina");
	recruit(s, "rowan");
	act(s, "rowan", "tunnel");
	assert.equal(s.floorId, "echo_caverns");
});

test("The healer can open personal routes, with orders limited to the right officer", () => {
	const s = begin();
	assert.throws(() => act(s, "ash", "settle"));
	act(s, "lina", "confide");
	recruit(s, "tomas");
	act(s, "flint", "key");
	assert(loyal(s, "flint"));
	recruit(s, "sable");
	recruit(s, "vex");
	act(s, "ash", "settle");
	act(s, "bram", "patrol");
	assert.equal(s.actors.ash.activity, "Guarding the bridge");
	assert.throws(() => act(s, "vex", "patrol"));
	act(s, "tomas", "plant");
	recruit(s, "vale");
	act(s, "vale", "recall");
	advanceSimulationV2(s, 10);
	assert.equal(s.trial?.court?.news.length, 0);
	assert(!s.actors.flint.knownFacts.includes("rumor_from_tomas"));
});
test("A lost Guard seat cannot silently rebind from old shipments", () => {
	const s = begin();
	recruit(s, "ash");
	s.actors.ash.knownFacts.push("forged_record");
	recruit(s, "sable");
	recruit(s, "vex");
	advanceSimulationV2(s, 95);
	assert(!loyal(s, "bram"));
	assert(!s.crossingOpen);
	assert.throws(() => act(s, "bram", "notice"));
	assert(!loyal(s, "bram"));
	act(s, "bram", "reinstate");
	assert(loyal(s, "bram"));
	assert(s.crossingOpen);
});

import { price, relay, court } from "../src/campaign/court.ts";
import { retain, eventId, excerpts } from "../src/campaign/memory.ts";
test("One source survives forwarding and loyal Flint withholds a new story", () => {
	const s = begin();
	act(s, "tomas", "plant");
	advanceSimulationV2(s, 7);
	const root = s.actors.flint.memories[0].root;
	assert(root);
	advanceSimulationV2(s, 7);
	assert.equal(s.actors.sable.memories[0].root, root);
	relay(s, "tomas", "rumor", 0, root);
	advanceSimulationV2(s, 7);
	assert.equal(s.actors.flint.memories.length, 1);
	s.actors.flint.knownFacts.push("sworn_to_player");
	relay(s, "tomas", "warning");
	advanceSimulationV2(s, 7);
	assert.match(act(s, "flint", "testify")?.line ?? "", /held back/);
	assert.equal(court(s).news.length, 0);
});
test("Important discrepancies survive chatter, contradictory accounts stay distinct and local", () => {
	const s = begin();
	const add = (text: string, importance: number, source: string) =>
		retain(s, "ash", {
			eventId: eventId(s),
			at: s.simTime,
			source,
			text,
			confidence: 50,
			importance,
			reliable: false,
		});
	add("The forgery was exposed", 3, "isolde");
	add("The seal was genuine", 2, "vex");
	for (let i = 0; i < 30; i++) add("hello", 0, "conversation");
	assert.equal(s.actors.ash.memories.length, 20);
	assert.equal(excerpts(s, "ash", "genuine")[0].includes("genuine"), true);
	assert.equal(excerpts(s, "ash", "").length, 2);
	assert.equal(excerpts(s, "bram", "").length, 0);
	assert.equal(excerpts(begin(), "ash", "").length, 0);
});
test("A fourth reliable seat can save the guild fee cap", () => {
	for (const fourth of [false, true]) {
		const s = begin();
		assert.throws(() => act(s, "aldric", "cap"));
		for (const id of ["ash", "sable", "vex", "iris", "elowen"] as const)
			recruit(s, id);
		act(s, "aldric", "cap");
		assert.equal(price(s), 1);
		if (fourth) recruit(s, "vale");
		advanceSimulationV2(s, 31);
		assert.equal(court(s).tariff?.result, fourth ? "kept" : "repealed");
		assert.equal(price(s), fourth ? 1 : 2);
		assert.throws(() => act(s, "aldric", "cap"));
	}
});
import { converse } from "../src/campaign/dialogue.ts";
test("Remembered testimony is local and still requires proximity", async () => {
	const s = begin();
	act(s, "tomas", "plant");
	advanceSimulationV2(s, 7);
	const ask = () =>
		converse(s, "flint", "Why did you tell Sable?", async () => {
			throw Error("Unexpected provider call");
		});
	s.x = 999;
	await assert.rejects(ask(), /Out of reach/);
	act(s, "flint", "greet");
	assert.match((await ask()).text, /passed/);
});
test("The missing key grants one endorsement, never a free seat", () => {
	const s = begin(),
		before = s.coins;
	assert.throws(() => act(s, "flint", "pay_tab"));
	act(s, "tomas", "listen");
	s.x = 999;
	assert.throws(() => audience(s, "flint", "pay_tab"));
	act(s, "flint", "greet");
	audience(s, "flint", "", "I won't pay your tab");
	assert.equal(s.coins, before);
	audience(s, "flint", "", "I'll cover your tavern tab.");
	assert.equal(s.coins, before - 3);
	assert(!loyal(s, "flint"));
	assert.throws(() => act(s, "flint", "threat_key"));
	assert.throws(() => act(s, "flint", "pay_tab"));
	act(s, "flint", "amend");
	recruit(s, "seraph");
	assert(s.archivePassageOpen);
});
test("Threats leave a timed warning that Vale can intercept", () => {
	for (const mode of ["recall", "loyal", "neutral"]) {
		const recall = mode === "recall";
		const s = mode === "neutral" ? freshV2(3) : begin();
		if (!s.trial) startTrial(s);
		act(s, "tomas", "listen");
		s.coins = 0;
		assert.throws(() => act(s, "flint", "pay_tab"));
		act(s, "flint", "greet");
		audience(s, "flint", "", "I'll tell Seraph about your key");
		const before = s.actors.bram.suspicion;
		assert.equal(court(s).news[0]?.to, "bram");
		if (recall) {
			s.actors.vale.knownFacts.push("sworn_to_player");
			act(s, "vale", "recall");
		}
		advanceSimulationV2(s, 44);
		assert.equal(s.actors.bram.suspicion, before);
		advanceSimulationV2(s, 2);
		assert.equal(
			s.actors.bram.knownFacts.includes("warning_from_flint"),
			!recall,
		);
		assert.equal(s.actors.bram.suspicion, before + Number(mode === "neutral"));
	}
});
