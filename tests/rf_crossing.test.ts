import { test } from "node:test";
import assert from "node:assert/strict";
import { audience, startTrial, updateTrial } from "../src/campaign/crossing.ts";
import { freshV2, createEmptyBookV2 } from "../src/campaign/book.ts";
import { decodeBackup } from "../src/local/storage.ts";
import { converse } from "../src/campaign/dialogue.ts";
import { contextFor, parseTurn, emptyTurn } from "../src/campaign/turn.ts";
import { riverCenterZ, isWalkable } from "../src/shared/rf_world_map.ts";
import { advanceSimulationV2 } from "../src/campaign/rules.ts";

function near(s: ReturnType<typeof freshV2>, id: "bram" | "cedric" | "aldric") {
	const a = s.actors[id];
	Object.assign(s, { floorId: a.floorId, x: a.x, z: a.z });
}

test("Crossing rejects story slots, distant commands and premature claims; lockdown clears", () => {
	assert.throws(() => startTrial(freshV2(0)));
	const s = freshV2(3);
	startTrial(s);
	assert.throws(() => audience(s, "aldric", "roll"));
	assert(!isWalkable(-42, riverCenterZ(-42), "surface", s.gatesOpen));
	near(s, "bram");
	audience(s, "bram", "gate");
	advanceSimulationV2(s, 6);
	assert.equal(s.actors.cedric.suspicion, 1);
	near(s, "bram");
	audience(s, "bram", "silver");
	assert.equal(s.trial?.heat, 2);
	advanceSimulationV2(s, 19);
	assert.equal(s.trial?.heat, 0);
	near(s, "aldric");
	assert.throws(() => audience(s, "aldric", "crown"));
});

test("Four approaches, two shipments, three outcomes, persistent trial and return", () => {
	for (const approach of ["notice", "roll", "seal", "witness"]) {
		for (const result of ["crown", "shadow", "endless"]) {
			const s = freshV2(3);
			s.coins = 33;
			startTrial(s);
			if (approach === "notice") {
				near(s, "bram");
				audience(s, "bram", "watch");
				audience(s, "bram", "notice");
			} else if (approach === "roll") {
				near(s, "aldric");
				audience(s, "aldric", "roll");
				audience(s, "aldric", "edit");
			} else {
				near(s, "cedric");
				audience(s, "cedric", approach === "seal" ? "pass" : "witness");
			}
			near(s, "bram");
			if (approach === "seal") audience(s, "bram", "gate");
			audience(s, "bram", "grain");
			assert(isWalkable(-42, riverCenterZ(-42), "surface", s.gatesOpen));
			advanceSimulationV2(s, 13);
			updateTrial(s);
			assert.equal(s.trial?.shift, 1);
			near(s, "bram");
			audience(s, "bram", "silver");
			advanceSimulationV2(s, 13);
			near(s, "aldric");
			audience(s, "aldric", result);
			assert.equal(s.trial?.rule, result === "endless" ? "unclaimed" : result);
			const book = createEmptyBookV2();
			book.active = 3;
			book.slots[3] = s;
			const saved = decodeBackup(JSON.stringify(book)).slots[3];
			assert(saved);
			assert.equal(saved.trial?.shift, 2);
			startTrial(saved, true);
			assert.equal(saved.coins, 33);
			assert(!saved.trial);
			assert(saved.crossingOpen);
		}
	}
});

test("Strict proposals, genuine recall and no order from an information request", async () => {
	assert(
		!parseTurn(JSON.stringify({ ...emptyTurn, reply: "Hello", extra: 1 })),
	);
	assert(
		!parseTurn(
			JSON.stringify({ ...emptyTurn, reply: "Hello", trustDelta: 50 }),
		),
	);
	const s = freshV2(3);
	const first = await converse(
		s,
		"tomas",
		"What did you serve?",
		async () => undefined,
	);
	assert.match(first.text, /receipts/);
	const follow = await converse(
		s,
		"tomas",
		"What did you tell me earlier?",
		async () => undefined,
	);
	assert.equal(first.text, follow.text);
	assert.equal(contextFor(s, "bram").history.length, 0);
	startTrial(s);
	near(s, "bram");
	await converse(s, "bram", "What does the grain cost?", async () => undefined);
	assert.equal(s.trial?.heat, 0);
	await converse(s, "bram", "Read the watch notice", async () => undefined);
	await converse(s, "bram", "Append a field inspection", async () => undefined);
	await converse(s, "bram", "Send grain first", async () => undefined);
	assert(s.crossingOpen);
});
