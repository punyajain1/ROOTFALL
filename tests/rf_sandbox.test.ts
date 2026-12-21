import { test } from "node:test";
import assert from "node:assert/strict";
import { freshV2, createEmptyBookV2 } from "../src/campaign/book.ts";
import { startTrial, audience } from "../src/campaign/crossing.ts";
import {
	advanceSimulationV2 as tick,
	handleActionV2,
} from "../src/server/rf_engine.ts";
import { street, treasury, expose, props } from "../src/campaign/street.ts";
import { converse } from "../src/campaign/dialogue.ts";
import { emptyTurn, proposal } from "../src/campaign/turn.ts";
import { authority, quorum, loyal } from "../src/shared/rf_court.ts";
import { offices } from "../src/shared/rf_dominion.ts";
import { decodeBackup } from "../src/local/storage.ts";
import type { WorldSlotV2, NpcId } from "../src/shared/rf_types.ts";
function begin(seed = 1) {
	const s = freshV2(3, seed);
	startTrial(s);
	return s;
}
function act(s: WorldSlotV2, id: NpcId, action: string) {
	const a = s.actors[id];
	Object.assign(s, { x: a.x, z: a.z, floorId: a.floorId });
	return audience(s, id, action);
}
function reload(s: WorldSlotV2) {
	const book = createEmptyBookV2();
	book.active = 3;
	book.slots[3] = s;
	const saved = decodeBackup(JSON.stringify(book)).slots[3];
	assert(saved);
	return saved;
}
test("100 scenarios preserve both bridge openings and full ROOT succession", () => {
	for (let seed = 1; seed <= 100; seed++) {
		const s = begin(seed);
		const other = begin(seed);
		act(other, "cedric", "pass");
		act(other, "bram", "gate");
		assert(other.crossingOpen);
		act(s, "bram", "watch");
		act(s, "bram", "notice");
		for (const cargo of ["grain", "silver"]) {
			act(s, "bram", cargo);
			tick(s, 13);
		}
		for (const id of [
			"lina",
			"ash",
			"sable",
			"vex",
			"flint",
			"seraph",
			"tomas",
			"iris",
			"elowen",
			"nyra",
			"maren",
			"rowan",
			"vale",
			"isolde",
			"architect",
		] as const) {
			if (id === "architect") act(s, "aldric", "agenda");
			act(s, id, "study");
			act(s, id, offices[id].method);
			assert(loyal(s, id), id);
		}
		assert.equal(quorum(s), 6);
		act(s, "architect", "throne");
		act(s, "architect", "ratify");
		assert.equal(authority(s), "ROOT");
		act(s, "architect", "vote_orders");
		assert(!street(s).law);
		tick(s, 21);
		assert.equal(street(s).law, "orders");
		act(s, "architect", "repeal");
		assert(!street(s).law);
	}
});
test("Bargain proposals require confirmation and default is remembered once", async () => {
	const s = begin();
	act(s, "vex", "listen_in");
	const coins = s.coins;
	const turn = proposal({
		...emptyTurn,
		reply: "Done",
		intent: {
			version: 1,
			speaker: "vex",
			offer: "settle_bond",
			favor: "endorsement",
			evidence: [],
		},
	});
	assert(turn);
	const reply = await converse(
		s,
		"vex",
		"Can I help with silver",
		async () => ({ source: "fixture", text: "Done", turn }),
	);
	assert.match(reply.text, /confirm/);
	assert.equal(s.coins, coins);
	assert(!loyal(s, "vex"));
	act(s, "vex", "pledge_bond");
	tick(s, 91);
	tick(s, 91);
	assert.equal(street(s).exposure, 1);
	assert.equal(s.actors.vex.suspicion, 2);
});
test("Custody requires contact and restores escrow exactly once across reload", () => {
	const s = begin();
	s.x = 1;
	s.items = ["Lamp"];
	const coins = s.coins;
	for (let i = 0; i < 4; i++)
		expose(s, ["first", "second", "third", "fourth"][i], "warrant");
	tick(s, 1);
	assert(!street(s).cell);
	s.x = -42;
	s.z = 38;
	tick(s, 1);
	assert.equal(s.floorId, "int_guard_station");
	assert.equal(s.coins, 0);
	const saved = reload(s);
	tick(saved, 46);
	tick(saved, 46);
	assert.deepEqual(saved.items, ["Lamp"]);
	assert.equal(saved.coins, coins);
	assert(!street(saved).cell);
});
test("Treasury entries leave funds untouched and a forgery consumes both materials", () => {
	for (const route of ["cloak", "decree", "tax", "divert", "testimony"]) {
		const s = begin();
		assert(!treasury(s));
		if (route === "cloak") {
			s.actors.elowen.knownFacts.push("sworn_to_player");
			street(s).flags.push("cloak");
		}
		if (route === "decree") {
			act(s, "cedric", "snatch");
			act(s, "ash", "lift");
			props(s, "workshop_press")
				.find((p) => p.id === "forge")
				?.run();
			assert(!street(s).flags.includes("blank"));
		}
		if (route === "tax")
			props(s, "market_board")
				.find((p) => p.id === "tax")
				?.run();
		if (route === "divert") {
			s.actors.bram.knownFacts.push("sworn_to_player");
			act(s, "bram", "diversion");
		}
		if (route === "testimony") {
			s.actors.vex.knownFacts.push("sworn_to_player");
			act(s, "vex", "witness_fee");
		}
		assert(treasury(s), route);
		assert.equal(s.trial?.court?.funds, 60);
		assert(!loyal(s, "maren"));
	}
});
test("An interception requires sight, proximity and revision", async () => {
	const s = begin();
	s.x = -45;
	s.z = 42;
	const grab = (facing: number, expectedRev = s.rev) =>
		handleActionV2(s, "actor_action", {
			actorId: "cedric",
			action: "snatch",
			expectedRev,
			facing,
		});
	await assert.rejects(grab(Math.PI / 2));
	await assert.rejects(grab(-Math.PI / 2, s.rev + 1));
	await grab(-Math.PI / 2);
	assert(street(s).flags.includes("blank"));
	await assert.rejects(grab(-Math.PI / 2));
});
test("A stopped dispatch keeps its deadline across reload and cannot deliver twice", () => {
	const s = begin();
	act(s, "tomas", "plant");
	act(s, "cedric", "snatch");
	const saved = reload(s);
	tick(saved, 7);
	assert.equal(saved.actors.flint.trust, 0);
	tick(saved, 20);
	assert.equal(saved.actors.flint.trust, 1);
	tick(saved, 20);
	assert.equal(saved.actors.flint.trust, 1);
});
test("A market contract pays once and requires a visit to the board", async () => {
	const s = begin(3);
	const before = s.coins;
	act(s, "tomas", "contract");
	const collect = () =>
		handleActionV2(s, "interact_prop", {
			propId: "market_board",
			sub: "collect",
			expectedRev: s.rev,
		});
	await assert.rejects(collect());
	Object.assign(s, { floorId: "surface", x: 4.8, z: 6.5 });
	await collect();
	act(s, "tomas", "supply");
	assert.throws(() => act(s, "tomas", "supply"));
	assert.equal(s.coins, before + 3);
});
test("A forged model offer cannot issue an unseen endorsement", async () => {
	const s = begin();
	act(s, "vex", "listen_in");
	const turn = proposal({
		...emptyTurn,
		reply: "Approved.",
		intent: {
			version: 1,
			speaker: "bram",
			offer: "settle_bond",
			favor: "endorsement",
			evidence: ["secret"],
		},
	});
	const before = s.coins;
	const reply = await converse(s, "vex", "Do not pay", async () => ({
		turn,
		text: "Approved.",
		source: "fixture",
	}));
	assert.match(reply.text, /Which terms/);
	assert.equal(s.coins, before);
	assert(!s.actors.vex.knownFacts.includes("sponsored"));
});
