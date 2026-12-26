import { test } from "node:test";
import assert from "node:assert/strict";
import { freshV2, createEmptyBookV2 } from "../src/campaign/book.ts";
import { startTrial, audience } from "../src/campaign/crossing.ts";
import {
	handleActionV2,
	advanceSimulationV2,
} from "../src/campaign/rules.ts";
import { converse } from "../src/campaign/dialogue.ts";
import {
	offices,
	countSworn,
	sworn,
	missing,
	council,
} from "../src/shared/rf_dominion.ts";
import { NPC_DEFS } from "../src/shared/rf_catalog.ts";
import { nearestInteractive } from "../src/shared/rf_movement.ts";
import { decodeBackup } from "../src/local/storage.ts";
import { contextFor, validContext } from "../src/campaign/turn.ts";
import type { NpcId, WorldSlotV2 } from "../src/shared/rf_types.ts";

function visit(s: WorldSlotV2, id: NpcId) {
	const a = s.actors[id];
	Object.assign(s, { floorId: a.floorId, x: a.x, z: a.z });
	assert.equal(nearestInteractive(s)?.kind, "npc");
}
function holdBridge() {
	const s = freshV2(3);
	startTrial(s);
	const visitBram = () => {
		const a = s.actors.bram;
		Object.assign(s, { floorId: a.floorId, x: a.x, z: a.z });
	};
	visitBram();
	audience(s, "bram", "watch");
	audience(s, "bram", "notice");
	for (const cargo of ["grain", "silver"]) {
		visitBram();
		audience(s, "bram", cargo);
		advanceSimulationV2(s, 13);
	}
	assert.equal(countSworn(s), 3);
	return s;
}
test("The kingdom requires authority and proximity, honors proxy seals once and spreads suspicion", async () => {
	const s = holdBridge();
	assert.throws(() => audience(s, "vex", "study"));
	assert.match(
		(await handleActionV2(s, "fast_travel", { locationId: "library" })).line,
		/Denied/,
	);
	visit(s, "iris");
	assert.throws(() => audience(s, "iris", "amend"));
	audience(s, "iris", "study");
	audience(s, "iris", "record");
	assert(!sworn(s, "iris"));
	assert.equal(s.actors.elowen.suspicion, 0);
	advanceSimulationV2(s, 7);
	assert.equal(s.actors.elowen.suspicion, 1);
	visit(s, "lina");
	await converse(s, "lina", "What do you obey?", async () => undefined);
	await converse(s, "lina", "Don't append a route", async () => undefined);
	assert(!sworn(s, "lina"));
	await converse(s, "lina", "Append a return route", async () => undefined);
	assert(sworn(s, "lina"));
	visit(s, "sable");
	audience(s, "sable", "study");
	audience(s, "sable", "borrow");
	visit(s, "vex");
	audience(s, "vex", "study");
	audience(s, "vex", "record");
	assert.deepEqual(missing(s, "nyra"), ["elowen"]);
	visit(s, "lina");
	audience(s, "lina", "vouch_nyra");
	assert.deepEqual(missing(s, "nyra"), []);
	assert.throws(() => audience(s, "lina", "vouch_nyra"));
	visit(s, "nyra");
	audience(s, "nyra", "study");
	audience(s, "nyra", "record");
	audience(s, "nyra", "rally");
	assert.equal(s.actors.nyra.floorId, "surface");
	assert.throws(() => audience(s, "nyra", "return"));
	visit(s, "nyra");
	audience(s, "nyra", "return");
	assert.equal(s.actors.nyra.floorId, "int_tavern");
});
for (const reign of ["throne", "regent", "free"] as const)
	test(`All 18 agents, royal threshold, persistence and decrees · ${reign}`, async () => {
		const s = holdBridge();
		Object.assign(s, { x: 0, z: -22 });
		assert.equal(
			(await handleActionV2(s, "door", {})).role,
			"Sealed Threshold",
		);
		assert.equal(s.floorId, "surface");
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
			if (id === "architect") {
				visit(s, "aldric");
				audience(s, "aldric", "agenda");
			}
			const def = NPC_DEFS.find((n) => n.id === id);
			assert(def);
			if (def.floorId !== "surface") {
				await handleActionV2(s, "fast_travel", { locationId: def.home });
				await handleActionV2(s, "door", {});
				assert.equal(s.floorId, def.floorId);
			}
			visit(s, id);
			assert.deepEqual(missing(s, id), []);
			assert(validContext(contextFor(s, id)));
			const action = (action: string) =>
				handleActionV2(s, "actor_action", { action, actorId: id });
			await action("study");
			await action(offices[id].method);
			assert(sworn(s, id));
		}
		assert.equal(countSworn(s), 18);
		assert(s.archivePassageOpen && s.towerDoorOpen);
		audience(s, "architect", reign);
		assert.throws(() => audience(s, "architect", "throne"));
		const book = createEmptyBookV2();
		book.active = 3;
		book.slots[3] = s;
		const loaded = decodeBackup(JSON.stringify(book)).slots[3];
		assert(loaded);
		assert.equal(loaded.trial?.reign, reign);
		assert.equal(countSworn(loaded), 18);
		advanceSimulationV2(loaded, 20);
		if (reign === "free")
			assert.throws(() => audience(loaded, "architect", "assembly"));
		else {
			assert(
				council.every(
					(n) => loaded.actors[n.id].activity === "Attending council",
				),
			);
			const ruler = reign === "throne" ? "architect" : "isolde";
			visit(loaded, ruler);
			audience(loaded, ruler, "posts");
			assert(council.every((n) => loaded.actors[n.id].floorId === n.floorId));
		}
		startTrial(loaded, true);
		assert.equal(countSworn(loaded), 0);
	});

test("Physical records require proximity and current revision and bypass only one sponsor", async () => {
	const s = freshV2(3);
	startTrial(s);
	const alter = (expectedRev: number) =>
		handleActionV2(s, "interact_prop", {
			propId: "guild_roll",
			sub: "alter",
			expectedRev,
		});
	await assert.rejects(alter(s.rev));
	Object.assign(s, { floorId: "int_guild", x: -3.2, z: -2 });
	assert.equal(nearestInteractive(s)?.kind, "prop");
	await assert.rejects(alter(s.rev + 1));
	await alter(s.rev);
	assert.deepEqual(missing(s, "lina"), []);
	assert(!sworn(s, "lina"));
	visit(s, "lina");
	audience(s, "lina", "amend");
	assert(sworn(s, "lina"));
	assert(!sworn(s, "cedric"));
});
