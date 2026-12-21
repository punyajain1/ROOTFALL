import { test } from "node:test";
import assert from "node:assert/strict";
import { freshV2, createEmptyBookV2 } from "../src/campaign/book.ts";
import { startTrial } from "../src/campaign/crossing.ts";
import { street } from "../src/campaign/street.ts";
import { economy } from "../src/campaign/ledger.ts";
import {
	handleActionV2 as act,
	advanceSimulationV2 as tick,
} from "../src/server/rf_engine.ts";
import { decodeBackup } from "../src/local/storage.ts";
import { WORLD_PROPS } from "../src/shared/rf_movement.ts";
import { postings, trail } from "../src/shared/rf_court.ts";
import type { WorldSlotV2 as World, NpcId } from "../src/shared/rf_types.ts";
function begin() {
	const s = freshV2(3);
	startTrial(s);
	return s;
}
function reload(s: World) {
	const book = createEmptyBookV2();
	book.active = 3;
	book.slots[3] = s;
	const copy = decodeBackup(JSON.stringify(book)).slots[3];
	assert(copy);
	return copy;
}
function use(
	s: World,
	sub: string,
	propId = "market_board",
	expectedRev = s.rev,
) {
	const p = WORLD_PROPS.find((x) => x.id === propId);
	assert(p);
	Object.assign(s, { floorId: p.floorId, x: p.x, z: p.z });
	return act(s, "interact_prop", { propId, sub, expectedRev });
}
function ask(s: World, actorId: NpcId, action: string) {
	const a = s.actors[actorId];
	Object.assign(s, { floorId: a.floorId, x: a.x, z: a.z });
	return act(s, "actor_action", { actorId, action, expectedRev: s.rev });
}
for (const [k, p] of Object.entries(postings)) {
	test(`Contract · ${k} · escrow, steps, persistence and single settlement`, async () => {
		let s = begin();
		const e = economy(s),
			coins = s.coins;
		street(s).seed = k === "hunt" ? 1 : 2;
		if (k === "tax" && s.trial?.court) s.trial.court.funds = 10;
		if (k === "grain") e.stock = 1;
		if (k === "wages") e.wallets.ash.late = 1;
		const board = await ask(s, p.patron, "q_board");
		assert(board.choices?.some((a) => a.id === `q_view_0_${k}`));
		await use(s, `q_fast_0_${k}`);
		assert.equal(e.market, 120 - p.pay - 3);
		await assert.rejects(use(s, `q_take_0_${k}`));
		for (const [i, [place]] of p.steps.entries()) {
			s = reload(s);
			const a = economy(s).active?.[0];
			assert(a);
			if (a.battle?.hp) await win(s);
			const clue = trail(a, street(s).seed);
			if (clue) {
				const due = a.due;
				await assert.rejects(use(s, `q_do_${k}_1`, place));
				await use(s, `q_do_${k}_1_${1 - clue.answer}`, place);
				assert.equal(a.due, due - 40);
			}
			const go = () =>
				place === "vex"
					? ask(s, place, `q_do_${k}_${i}`)
					: use(s, `q_do_${k}_${i}${clue ? `_${clue.answer}` : ""}`, place);
			await go();
			await assert.rejects(go());
		}
		const end = economy(s);
		assert.equal(end.active?.length, 0);
		assert.equal(s.coins, coins + p.pay + 3);
		if (k === "robbery") {
			assert(end.case);
			assert.equal(street(s).exposure, 1);
		}
		if (k === "tax") assert.equal(s.trial?.court?.funds, 22);
		if (k === "grain") assert.equal(end.stock, 6);
		if (k === "wages") assert.equal(end.wallets.ash.late, 0);
	});
}
test("Tax counteroffer spends Vex’s own cash and prevents double claims", async () => {
	const s = begin();
	assert(s.trial?.court);
	s.trial.court.funds = 8;
	const e = economy(s),
		coins = s.coins;
	await use(s, "q_take_0_tax");
	await use(s, "q_do_tax_0", "guild_roll");
	e.wallets.vex.cash = 17;
	await ask(s, "vex", "q_do_tax_1");
	assert.equal(s.coins, coins);
	e.wallets.vex.cash = 18;
	await ask(s, "vex", "q_do_tax_1");
	assert.equal(e.wallets.vex.cash, 0);
	assert.equal(e.market, 120);
	assert.equal(s.coins, coins + 18);
	assert(e.case);
	await assert.rejects(use(s, "q_do_tax_1", "hall_charter"));
});
test("Deadlines, daily rotation, stale offers, capped slots and forged saves", async () => {
	const s = begin(),
		e = economy(s);
	await assert.rejects(
		act(s, "interact_prop", {
			propId: "market_board",
			sub: "q_take_0_dispatch",
			expectedRev: s.rev,
		}),
	);
	await assert.rejects(use(s, "q_take_0_dispatch", "market_board", s.rev + 1));
	await assert.rejects(ask(s, "vex", "q_take_0_dispatch"));
	e.stock = 2;
	e.market = 1;
	await assert.rejects(use(s, "q_take_0_grain"));
	e.market = 120;
	await use(s, "q_take_0_grain");
	await use(s, "q_take_0_dispatch");
	await assert.rejects(use(s, "q_take_0_robbery"));
	await assert.rejects(use(s, "q_do_dispatch_1", "guard_log"));
	await use(s, "q_drop_grain");
	assert.equal(e.market, 115);
	const bad = reload(s);
	const a = economy(bad).active?.[0];
	assert(a);
	a.step = 7;
	assert.throws(() => reload(bad));
	tick(s, 101);
	assert.equal(e.market, 120);
	assert.equal(e.active?.length, 0);
	await assert.rejects(use(s, "q_take_0_dispatch"));
	tick(s, 81);
	assert.equal(e.day, 1);
	await assert.rejects(use(s, "q_take_0_robbery"));
	await use(s, "q_take_1_robbery");
});

import {
	specialists,
	specialist,
	positionAt,
} from "../src/shared/rf_specialists.ts";
import { fight, intent, commissions } from "../src/shared/rf_court.ts";
import { isWalkable } from "../src/shared/rf_world_map.ts";
import { nearestInteractive } from "../src/shared/rf_movement.ts";
function meet(s: World, propId: string, sub = "q_board") {
	const person = specialist(propId);
	assert(person);
	const { x, z } = positionAt(person, s.clockHour);
	Object.assign(s, { x, z, floorId: "surface" });
	return act(s, "interact_prop", { propId, sub, expectedRev: s.rev });
}
test("Six scripted specialists have distinct reachable posts outside the 18 AI actors", () => {
	const s = begin();
	assert.equal(specialists.length, 6);
	assert.equal(Object.keys(s.actors).length, 18);
	for (const p of specialists) {
		assert(!Object.hasOwn(s.actors, p.id));
		const positions = new Set();
		for (let i = 0; i < 1440; i++) {
			s.clockHour = i / 60;
			const { x, z } = positionAt(p, s.clockHour);
			assert(isWalkable(x, z, "surface"), p.name);
			positions.add(x + z);
			Object.assign(s, { x, z, floorId: "surface" });
			const target = nearestInteractive(s);
			assert(target?.kind === "prop" && target.id === p.id, p.name);
		}
		assert(positions.size >= 3);
	}
});
for (const person of specialists)
	for (const index of [0, 1]) {
		const k = person.id + index,
			p = commissions[k];
		test(`${person.name} · ${p.title} · economy, return and standing`, async () => {
			let s = begin();
			assert(s.trial?.court);
			const e = economy(s),
				coins = s.coins;
			if (index) {
				e.price = 6;
				e.stock = 2;
				e.wallets.ash.late = 1;
				s.trial.court.funds = 10;
			}
			const menu = await meet(s, person.id);
			assert(menu.choices?.some((x) => x.id === `q_view_0_${k}`));
			await assert.rejects(
				meet(s, person.id, `q_take_0_${person.id}${1 - index}`),
			);
			await assert.rejects(use(s, `q_take_0_${k}`));
			await meet(s, person.id, `q_take_0_${k}`);
			for (const [i, [place]] of p.steps.entries()) {
				s = reload(s);
				const a = economy(s).active?.[0];
				assert(a);
				if (a.battle?.hp) await win(s);
				const clue = trail(a, street(s).seed);
				const command = `q_do_${k}_${i}${clue ? `_${clue.answer}` : ""}`;
				if (person.id === "dorian" && i === 1) {
					const r = await act(s, "fast_travel", { locationId: "market" });
					assert.match(r.line ?? "", /Escort/);
				}
				if (place === person.id) {
					assert((await meet(s, place)).choices?.some((x) => x.id === command));
					await meet(s, place, command);
				} else await use(s, command, place);
			}
			const end = economy(reload(s));
			assert.equal(end.reputation?.[person.id], 1);
			assert.equal(s.coins, coins + p.pay);
			if (k === "garrick1") assert.equal(s.trial?.court?.funds, 22);
			if (k === "silas1") assert.equal(end.stock, 1);
			if (k === "dorian1") assert.equal(end.wallets.ash.late, 0);
			if (k === "mira1") assert.equal(end.stock, 4);
			if (person.id === "silas") {
				assert(end.case);
				assert.equal(street(s).exposure, 1);
			}
			await assert.rejects(meet(s, person.id, `q_take_0_${k}`));
		});
	}
test("Returning clients pay more, offer both routes, and demote after expiry", async () => {
	const s = begin(),
		e = economy(s);
	for (let day = 0; day < 2; day++) {
		e.stock = 8;
		e.price = 3;
		const before = s.coins;
		await meet(s, "mira", `q_take_${day}_mira0`);
		await use(s, "q_do_mira0_0", "guild_roll");
		await meet(s, "mira", "q_do_mira0_1");
		assert.equal(s.coins, before + 6 + day * 2);
		tick(s, 181);
	}
	assert.equal((await meet(s, "mira")).choices?.length, 2);
	await meet(s, "mira", "q_fast_2_mira1");
	const copy = reload(s),
		job = economy(copy).active?.[0];
	assert(job);
	assert.equal(job.bonus, 4);
	job.bonus = 1000;
	assert.throws(() => reload(copy));
	tick(s, 160);
	assert.equal(e.reputation?.mira, 1);
	assert.equal(e.reputation?.finn, undefined);
});
test("Specialist rejects distant, wrong-floor and stale interactions", async () => {
	const s = begin();
	const action = (rev: number) =>
		act(s, "interact_prop", {
			propId: "finn",
			sub: "q_take_0_finn0",
			expectedRev: rev,
		});
	await assert.rejects(action(s.rev));
	await meet(s, "finn");
	await assert.rejects(action(s.rev + 1));
	s.floorId = "int_guild";
	await assert.rejects(action(s.rev));
});

function strike(s: World, sub: string, expectedRev = s.rev) {
	return act(s, "interact_prop", { propId: "skirmish", sub, expectedRev });
}
async function travel(s: World) {
	Object.assign(s, { floorId: "surface", x: 0, z: 30 });
	await act(s, "walk", { steps: Array.from({ length: 12 }, () => [0, -0.5]) });
	assert(fight(s));
	assert.equal(s.z, 25);
}
async function win(s: World) {
	await travel(s);
	for (let i = 0; i < 8; i++) {
		const a = fight(s);
		if (!a) return;
		const due = a.battle?.hitAt;
		assert(due);
		tick(s, due - s.simTime - 0.32);
		await strike(s, intent(a) === 1 ? "block" : "dodge");
		tick(s, 0.34);
		if (!fight(s)) return;
		assert.equal(a.battle?.guard, 5);
		tick(s, 0.77);
		await strike(s, "strike");
		tick(s, 0.27);
	}
	assert.fail("Failed to clear encounter");
}
test("Field combat gates delivery, persists and returns escrow after defeat", async () => {
	const s = begin(),
		e = economy(s),
		coins = s.coins;
	await meet(s, "dorian", "q_take_0_dorian0");
	await use(s, "q_do_dorian0_0", "farm_ledger");
	await use(s, "q_do_dorian0_1", "market_board");
	assert.equal(e.active?.[0].step, 1);
	await travel(s);
	await assert.rejects(strike(s, "strike", s.rev + 1));
	await assert.rejects(strike(s, "skip"));
	await assert.rejects(act(s, "door", {}));
	await strike(s, "strike");
	tick(s, 2.45);
	const copy = reload(s);
	assert.equal(fight(copy)?.battle?.guard, 4);
	const bad = fight(s)?.battle;
	assert(bad);
	bad.hp = 100;
	assert.throws(() => reload(s));
	tick(copy, 12);
	assert.equal(economy(copy).market, 120);
	assert.equal(copy.coins, coins);
	assert.equal(economy(copy).active?.length, 0);
	assert.equal((await strike(copy, "strike")).line, "Encounter over.");
	assert.equal(copy.coins, coins);
});

test("Real-time combat · early attack misses, block cannot cancel a charge, dodge cooldown and contact survive saves", async () => {
	const s = begin();
	await meet(s, "finn", "q_take_0_finn0");
	await use(s, "q_do_finn0_0", "hermit_note");
	await travel(s);
	await strike(s, "strike");
	tick(s, 0.3);
	assert.equal(fight(s)?.battle?.hp, 5);
	tick(s, 1.8);
	await strike(s, "block");
	await strike(s, "dodge");
	assert.equal(fight(s)?.battle?.move, 1);
	tick(s, 0.32);
	assert.equal(fight(s)?.battle?.guard, 3);
	tick(s, 0.6);
	await strike(s, "strike");
	tick(s, 0.12);
	const copy = reload(s);
	assert.equal(fight(copy)?.battle?.hp, 5);
	tick(copy, 0.14);
	assert.equal(fight(copy)?.battle?.hp, 2);
	tick(copy, 0.3);
	assert.equal(fight(copy)?.battle?.hp, 2);
});
