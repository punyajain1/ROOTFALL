import { test } from "node:test";
import assert from "node:assert/strict";
import { freshV2, createEmptyBookV2 } from "../src/campaign/book.ts";
import {
	advanceSimulationV2 as tick,
	handleActionV2 as act,
} from "../src/campaign/rules.ts";
import { economy } from "../src/campaign/ledger.ts";
import { decodeBackup } from "../src/local/storage.ts";
import { audience } from "../src/campaign/crossing.ts";
async function begin() {
	const s = freshV2(3);
	await act(s, "crossing_trial", {
		mode: "start",
		scenario: 2,
		expectedRev: s.rev,
	});
	tick(s, 88);
	assert.equal(s.trial?.opening?.phase, "ready");
	await act(s, "intro_seen", {});
	return s;
}
test("Opening waits beside Cedric until Bram spots you; Ash pursues on foot and parole restores the purse", async () => {
	const s = await begin(),
		coins = s.coins;
	assert.equal(s.x, -45);
	assert.equal(s.z, 42);
	assert.equal(s.trial?.opening?.phase, "ready");
	tick(s, 59);
	await act(s, "intro_seen", {});
	tick(s, 1);
	// Walking away from the staging area and finishing the intro are untimed.
	await act(s, "walk", { steps: Array.from({ length: 6 }, () => [0, -0.4]) });
	assert.equal(s.trial?.opening?.phase, "ready");
	const bram = s.actors.bram;
	Object.assign(s, { x: bram.x + 1.4, z: bram.z, floorId: "surface" });
	await act(s, "walk", { steps: [[-0.05, 0]] });
	assert.equal(s.trial?.opening?.phase, "scan");
	tick(s, 59);
	assert.equal(s.trial?.opening?.phase, "scan");
	tick(s, 1);
	assert.equal(s.trial?.opening?.phase, "pursuit");
	const x = s.actors.ash.x;
	tick(s, 1);
	assert(s.actors.ash.x < x);
	for (let i = 0; i < 7; i++) tick(s, 1);
	assert.equal(s.floorId, "int_guard_station");
	assert.equal(s.coins, 0);
	tick(s, 46);
	assert.equal(s.coins, coins);
	assert(!s.trial?.court?.street?.cell);
});
test("Tag checks proximity, floor, revision, can interrupt pursuit and cannot be reused", async () => {
	const s = await begin();
	const take = (expectedRev = s.rev) =>
		act(s, "interact_prop", { propId: "rider_tag", expectedRev });
	await assert.rejects(take());
	Object.assign(s, { x: s.actors.bram.x, z: s.actors.bram.z, floorId: "surface" });
	await act(s, "actor_action", { actorId: "bram", action: "greet" });
	assert.equal(s.trial?.opening?.phase, "scan");
	tick(s, 61);
	s.x = -47;
	s.z = 39;
	s.floorId = "int_guard_station";
	await assert.rejects(take());
	s.floorId = "surface";
	await assert.rejects(take(s.rev + 1));
	await take();
	assert.equal(s.trial?.opening?.route, "tag");
	await assert.rejects(take());
	tick(s, 20);
	Object.assign(s, { x: -42, z: 39 });
	audience(s, "bram", "silver");
	assert(s.trial?.order);
});
for (const route of ["pass", "witness", "rider", "notice"]) {
	test(`Cover via ${route} and lasting first cargo consequences`, async () => {
		const s = await begin();
		if (route === "notice") {
			Object.assign(s, { x: -42, z: 39 });
			audience(s, "bram", "watch");
			audience(s, "bram", "notice");
		} else if (route === "rider") {
			s.x = -38;
			audience(s, "aldric", "roll");
			audience(s, "aldric", "edit");
		} else {
			s.x = -46;
			audience(s, "cedric", route);
		}
		assert.equal(s.trial?.opening?.route, route);
		Object.assign(s, { x: -42, z: 39 });
		if (route === "pass") audience(s, "bram", "gate");
		const grain = route === "notice" || route === "witness";
		const e = economy(s),
			debt = e.wallets.cedric.debt;
		audience(s, "bram", grain ? "grain" : "silver");
		tick(s, 13);
		assert.equal(e.wallets.cedric.debt, debt + (grain ? 3 : 0));
		assert.equal(e.wallets.cedric.favor, grain ? 0 : 1);
		if (!grain) assert.equal(e.price, 6);
		audience(s, "bram", grain ? "silver" : "grain");
		tick(s, 13);
		assert.equal(s.trial?.opening?.first, grain ? "grain" : "silver");
		const book = createEmptyBookV2();
		book.active = 3;
		book.slots[3] = s;
		const copy = decodeBackup(JSON.stringify(book)).slots[3];
		assert(copy);
		Object.assign(copy, { x: 4.8, z: 6.5 });
		const repair = () =>
			act(copy, "interact_prop", {
				propId: "market_board",
				sub: "repair_first",
				expectedRev: copy.rev,
			});
		const coins = copy.coins;
		await repair();
		assert.equal(copy.coins, coins - 3);
		assert(copy.trial?.opening?.repaired);
		await repair().catch(() => undefined);
		assert.equal(copy.coins, coins - 3);
	});
}

test("Scouting and meeting Cedric are untimed; the chosen wagon pays off only on arrival", async () => {
	for (const cargo of ["grain", "silver"] as const) {
		const s = freshV2(3);
		await act(s, "crossing_trial", { mode: "start", expectedRev: s.rev });
		const trial = s.trial;
		assert(trial);
		tick(s, 90);
		assert.equal(trial.opening?.phase, "ready");

		const cedric = s.actors.cedric;
		Object.assign(s, { x: cedric.x, z: cedric.z, floorId: cedric.floorId });
		const greeting = await act(s, "actor_action", { actorId: "cedric", action: "greet" });
		assert.match(greeting.line, /Keep your head down. Bram’s checking the bridge/);
		assert.match(greeting.line, /watch notice|watch duty/);
		assert.match(greeting.line, /I can vouch for you/);
		assert.equal(trial.opening?.phase, "ready");
		await act(s, "actor_action", { actorId: "cedric", action: "witness" });
		assert.equal(trial.opening?.phase, "clear");

		const bram = s.actors.bram;
		Object.assign(s, { x: bram.x, z: bram.z, floorId: bram.floorId });
		await act(s, "actor_action", { actorId: "bram", action: cargo });
		assert.equal(s.crossingOpen, true);
		assert.equal(trial.opening?.first, undefined);
		tick(s, 12);
		assert.equal(trial.opening?.first, cargo);
		assert.equal(trial.shift, 1);
		assert.match(trial.report, cargo === "grain" ? /ovens are lit/ : /Cedric owes you a favor/);
		tick(s, 12);
		assert.equal(trial.shift, 1);
	}
});
