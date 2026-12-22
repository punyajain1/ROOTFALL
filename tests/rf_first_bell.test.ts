import { test } from "node:test";
import assert from "node:assert/strict";
import { freshV2, createEmptyBookV2 } from "../src/campaign/book.ts";
import {
	advanceSimulationV2 as tick,
	handleActionV2 as act,
} from "../src/server/rf_engine.ts";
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
test("First bell starts after the intro, Ash pursues on foot and parole restores the purse", async () => {
	const s = await begin(),
		coins = s.coins;
	tick(s, 59);
	await act(s, "intro_seen", {});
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
	s.x = -42;
	audience(s, "bram", "silver");
	assert(s.trial?.order);
});
for (const route of ["pass", "witness", "rider", "notice"]) {
	test(`Cover via ${route} and lasting first cargo consequences`, async () => {
		const s = await begin();
		if (route === "notice") {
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
		s.x = -42;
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
