import { test } from "node:test";
import assert from "node:assert/strict";
import { freshV2, createEmptyBookV2 } from "../src/campaign/book.ts";
import { startTrial } from "../src/campaign/crossing.ts";
import {
	advanceSimulationV2 as tick,
	handleActionV2,
} from "../src/server/rf_engine.ts";
import { street } from "../src/campaign/street.ts";
import { converse } from "../src/campaign/dialogue.ts";
import { economy, transfer } from "../src/campaign/ledger.ts";
import { asking } from "../src/campaign/business.ts";
import { decodeBackup } from "../src/local/storage.ts";
import type { WorldSlotV2 as World, NpcId } from "../src/shared/rf_types.ts";
function begin() {
	const s = freshV2(3);
	startTrial(s);
	return s;
}
function visit(s: World, id: NpcId) {
	const a = s.actors[id];
	Object.assign(s, { x: a.x, z: a.z, floorId: a.floorId });
}
function act(s: World, id: NpcId, action: string) {
	visit(s, id);
	return handleActionV2(s, "actor_action", {
		actorId: id,
		action: `coin_${action}`,
		expectedRev: s.rev,
	});
}
function reload(s: World) {
	const b = createEmptyBookV2();
	b.active = 3;
	b.slots[3] = s;
	const saved = decodeBackup(JSON.stringify(b)).slots[3];
	assert(saved);
	return saved;
}
function total(s: World) {
	const e = economy(s);
	return (
		e.market +
		s.coins +
		(s.trial?.court?.funds ?? 0) +
		Object.values(e.wallets).reduce((n, w) => w.cash + n, 0)
	);
}
test("Typed counteroffer is local, requires confirmation and survives reload", async () => {
	const s = begin(),
		price = asking(s, "ash"),
		coins = s.coins;
	visit(s, "ash");
	const r = await converse(s, "ash", "Offer 2 crowns", async () => {
		throw Error("No inference needed");
	});
	assert.match(r.text, /Too little/);
	assert.equal(s.coins, coins);
	const next = reload(s);
	const all = total(next);
	await act(next, "ash", `accept_${price}`);
	assert.equal(next.coins, coins - price);
	assert.equal(total(next), all);
	assert(street(next).flags.includes("divert"));
	await assert.rejects(act(next, "ash", `accept_${price}`));
	tick(next, 76);
	assert.equal(street(next).exposure, 1);
});
test("Corruption can be declared, refused or lead to a second demand", async () => {
	const s = begin();
	await act(s, "isolde", "bid_7");
	assert.equal(street(s).exposure, 1);
	const n = asking(s, "vex");
	await act(s, "vex", `bid_${n}`);
	await act(s, "vex", `accept_${n}`);
	tick(s, 76);
	assert.equal(economy(s).demand?.id, "vex");
	await act(s, "vex", "hush");
	assert(!economy(s).demand);
	const other = begin();
	await act(other, "rowan", "cloak");
	await act(other, "isolde", "fine");
	tick(other, 90);
	assert.equal(street(other).exposure, 0);
});
test("Zero-crown letter work, favors, one-time deliveries and market conservation", async () => {
	const s = begin();
	s.coins = 0;
	const all = total(s);
	await act(s, "ash", "job");
	await act(s, "bram", "deliver");
	assert.equal(s.coins, 4);
	await assert.rejects(act(s, "bram", "deliver"));
	await act(s, "ash", "favor");
	assert(street(s).flags.includes("divert"));
	await act(s, "vex", "grain_3");
	tick(s, 181);
	await act(s, "vex", "sell_6");
	assert.equal(total(s), all);
	assert.equal(s.coins, 7);
});
test("ROOT policies and payroll transfer existing money once and obey control", async () => {
	const s = begin(),
		e = economy(s);
	assert.equal(Object.keys(e.wallets).length, 18);
	await assert.rejects(act(s, "architect", "tax2"));
	for (const a of Object.values(s.actors)) a.knownFacts.push("sworn_to_player");
	assert(s.trial);
	s.trial.reign = "throne";
	street(s).flags.push("root");
	await act(s, "architect", "tax2");
	await act(s, "architect", "raise2");
	await act(s, "architect", "relief_0");
	await act(s, "maren", "freeze");
	const all = total(s);
	tick(s, 181);
	assert.equal(e.wallets.ash.late, 1);
	assert.equal(e.day, 1);
	assert.equal(total(s), all);
	const next = reload(s);
	tick(next, 1);
	assert.equal(economy(next).day, 1);
	tick(next, 181);
	assert.equal(total(next), all);
	assert.equal(economy(next).wallets.ash.late, 0);
});
test("Empty wallets, forged backups, stale quotes and distant payments fail", async () => {
	const s = begin(),
		e = economy(s);
	assert.throws(() => transfer(s, "ash", 500, "invalid"));
	assert.throws(() => transfer(s, "ash", -500, "invalid"));
	await assert.rejects(
		handleActionV2(s, "actor_action", {
			actorId: "rowan",
			action: "coin_cloak",
			expectedRev: s.rev,
		}),
	);
	visit(s, "ash");
	await assert.rejects(
		handleActionV2(s, "actor_action", {
			actorId: "ash",
			action: "coin_job",
			expectedRev: s.rev + 1,
		}),
	);
	const n = asking(s, "ash");
	await act(s, "ash", `bid_${n}`);
	tick(s, 46);
	await assert.rejects(act(s, "ash", `accept_${n}`));
	e.wallets.ash.cash = -1;
	assert.throws(() => reload(s));
});

test("Forgiveness synchronizes Ash’s original route with his wallet", async () => {
	const s = begin();
	s.actors.vex.knownFacts.push("sworn_to_player");
	s.actors.ash.knownFacts.push("debt_known");
	visit(s, "ash");
	await handleActionV2(s, "actor_action", {
		actorId: "ash",
		action: "settle",
		expectedRev: s.rev,
	});
	assert.equal(economy(s).wallets.ash.debt, 0);
	await assert.rejects(act(s, "vex", "forgive"));
});
test("Shipment diversion pays once and cancels delivery", async () => {
	const s = begin(),
		before = s.coins;
	assert(s.trial);
	s.trial.order = true;
	s.trial.next = s.simTime + 10;
	s.actors.sable.knownFacts.push("sworn_to_player");
	await act(s, "sable", "smuggle");
	tick(s, 11);
	assert.equal(s.coins, before + 12);
	assert(!s.trial.tokens.includes("grain"));
	await assert.rejects(act(s, "sable", "smuggle"));
});
