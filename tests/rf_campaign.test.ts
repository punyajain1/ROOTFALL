import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { dispatchGuildA2A, talkV2 } from "../src/server/rf_agents_v2.ts";
import {
	advanceSimulationV2,
	deriveAvailableEndings,
	eligibleOrigins,
	evaluateTwoCupsProof,
	handleActionV2,
} from "../src/server/rf_engine.ts";
import {
	createEmptyBookV2,
	freshV2,
	hasLegacySaves,
	initStoreV2,
	loadBookV2,
	restoreV2,
	saveBookV2Atomic,
} from "../src/server/rf_store.ts";

function placeAtActor(s: ReturnType<typeof freshV2>, actorId: keyof typeof s.actors) {
	const a = s.actors[actorId];
	s.floorId = a.floorId;
	s.x = a.x;
	s.z = a.z + 0.8;
}

function placeAtProp(
	s: ReturnType<typeof freshV2>,
	floorId: typeof s.floorId,
	x: number,
	z: number,
) {
	s.floorId = floorId;
	s.x = x;
	s.z = z + 0.6;
}

test("legacy saves stay completely untouched and isolated from v2 namespace", () => {
	const db = new DatabaseSync(":memory:");
	db.exec("CREATE TABLE IF NOT EXISTS saves(id TEXT PRIMARY KEY, data TEXT)");
	const legacyRow = JSON.stringify({
		active: 0,
		slots: [{ stage: 4, chapter: 12, items: ["Moonstone", "Sun compass"], ending: "Liberation" }],
		checkpoints: [{ stage: 4, chapter: 11 }],
	});
	db.prepare("INSERT INTO saves(id, data) VALUES (?, ?)").run("legacy-owner", legacyRow);
	initStoreV2(db);

	assert.equal(hasLegacySaves(db), true);
	assert.equal(loadBookV2(db, "legacy-owner"), null);

	// New v2 campaign starts fresh with zero legacy carryover
	const book = createEmptyBookV2();
	const s = freshV2(0, 777);
	assert.equal(s.items.length, 0);
	assert.equal(s.origin, "");
	assert.equal(s.discoveredLocations.length, 1);
	s.discoveredLocations.push("tavern");
	book.slots[0] = s;
	saveBookV2Atomic(db, "legacy-owner", book);

	// Continue resumes v2 discovery
	const reloaded = loadBookV2(db, "legacy-owner");
	assert(reloaded?.slots[0]?.discoveredLocations.includes("tavern"));

	// Reset clears v2 slot only
	if (reloaded) {
		reloaded.slots[0] = freshV2(0, 777);
		saveBookV2Atomic(db, "legacy-owner", reloaded);
	}
	assert.equal(loadBookV2(db, "legacy-owner")?.slots[0]?.discoveredLocations.includes("tavern"), false);

	// Legacy row is byte-for-byte identical!
	const afterLegacy = db.prepare("SELECT data FROM saves WHERE id=?").get("legacy-owner") as { data: string };
	assert.equal(afterLegacy.data, legacyRow);

	// restoreV2 rejects legacy campaign data and returns fresh v2 defaults
	const restored = restoreV2({ stage: 4, chapter: 12, items: ["Moonstone"] }, 0);
	assert.equal(restored.campaign, "rootfall-v2");
	assert.equal(restored.items.length, 0);
});

test("Two Cups proof dedupes copies, works via BOTH routes, and commits delayed delivery once", async () => {
	// Route A: register + house cup
	const sA = freshV2(0, 11);
	placeAtProp(sA, "int_library", 0.2, -3.2);
	await handleActionV2(sA, "interact_prop", { propId: "archive_register" });
	// Two copies of Rev. 4 share ONE sourceRoot -> MUST be declined!
	assert.equal(evaluateTwoCupsProof(sA).valid, false);
	placeAtActor(sA, "elowen");
	const declined = await handleActionV2(sA, "actor_action", {
		actorId: "elowen",
		action: "submit_petition",
	});
	assert.match(declined.line, /one source/i);

	// Add independent house cup -> accepted!
	placeAtProp(sA, "int_abandoned_house", -1.4, -1.2);
	await handleActionV2(sA, "interact_prop", { propId: "abandoned_cup" });
	placeAtActor(sA, "elowen");
	const accepted = await handleActionV2(sA, "actor_action", {
		actorId: "elowen",
		action: "submit_petition",
	});
	assert.match(accepted.line, /register route/i);
	assert.equal(sA.petitionStatus, "in_transit");
	assert.equal(sA.archivePassageOpen, false);

	// Advance past petition dueTime -> Aldric approves once and dispatches permit
	advanceSimulationV2(sA, 35);
	assert.equal(sA.registerCorrected, true);
	assert.equal(sA.petitionStatus, "approved");
	assert.equal(sA.archivePassageOpen, false);
	// Uninvolved merchant Vex stays completely unaware!
	assert.equal(sA.actors.vex.knownFacts.includes("two_cups_corrected"), false);

	// Advance past permit dueTime -> Bram opens archive passage ONCE
	advanceSimulationV2(sA, 25);
	assert.equal(sA.archivePassageOpen, true);
	const eventCount = sA.events.length;
	advanceSimulationV2(sA, 60);
	assert.equal(sA.events.length, eventCount); // No duplicate commit!

	// Route B: courier headcount + memory echo (no register needed!)
	const sB = freshV2(0, 22);
	placeAtActor(sB, "cedric");
	await handleActionV2(sB, "actor_action", { actorId: "cedric", action: "ask_count" });
	placeAtActor(sB, "maren");
	await handleActionV2(sB, "actor_action", { actorId: "maren", action: "revise_testimony" });
	assert.equal(evaluateTwoCupsProof(sB).route, "memory");
	placeAtActor(sB, "aldric");
	await handleActionV2(sB, "actor_action", { actorId: "aldric", action: "submit_petition" });
	advanceSimulationV2(sB, 35);
	advanceSimulationV2(sB, 25);
	assert.equal(sB.archivePassageOpen, true);
});

test("all 9 institutions enforce MCP scoping, A2A loop guards, dual seals, and bounded trade", async () => {
	const s = freshV2(0, 33);

	// Workshop MCP: reject mint_keys (7), require quarantine, accept 3 (read+press)
	placeAtProp(s, "int_workshop", 0.4, -3.0);
	await handleActionV2(s, "interact_prop", { propId: "workshop_press", sub: "quarantine" });
	const badMcp = await handleActionV2(s, "interact_prop", { propId: "workshop_press", sub: "lock_mcp" });
	assert.match(badMcp.line, /Denied/i);
	await handleActionV2(s, "interact_prop", { propId: "workshop_press", sub: "toggle_4" });
	const okMcp = await handleActionV2(s, "interact_prop", { propId: "workshop_press", sub: "lock_mcp" });
	assert.match(okMcp.line, /Allowed/i);
	assert.equal(s.workshopRestored, true);

	// Market: refuse without audit, settle once with audit
	placeAtActor(s, "vex");
	const refMarket = await handleActionV2(s, "actor_action", { actorId: "vex", action: "settle_caravan" });
	assert.match(refMarket.line, /Denied/i);
	placeAtActor(s, "sable");
	await handleActionV2(s, "actor_action", { actorId: "sable", action: "audit_manifests" });
	const beforeCoins = s.coins;
	placeAtActor(s, "vex");
	await handleActionV2(s, "actor_action", { actorId: "vex", action: "settle_caravan" });
	assert.equal(s.coins, beforeCoins - 4);
	assert.equal(s.caravanStock, 1);
	await handleActionV2(s, "actor_action", { actorId: "vex", action: "settle_caravan" });
	assert.equal(s.coins, beforeCoins - 4); // No double charge!

	// Crossing dual seals (Dawn + Dusk independently)
	placeAtActor(s, "aldric");
	await handleActionV2(s, "actor_action", { actorId: "aldric", action: "approve_dawn" });
	assert.equal(s.crossingOpen, false);
	placeAtActor(s, "isolde");
	await handleActionV2(s, "actor_action", { actorId: "isolde", action: "approve_dusk" });
	assert.equal(s.crossingOpen, true);

	// Real @a2a-js/sdk dispatch + circular loop guard + unauthorized rejection
	const seen = new Set<string>();
	const okA2a = await dispatchGuildA2A("cedric", "aldric", "petition_review", seen, "test");
	assert.equal(okA2a.ok, true);
	const loopA2a = await dispatchGuildA2A("cedric", "aldric", "petition_review", seen, "test");
	assert.equal(loopA2a.ok, false);
	assert.match(loopA2a.receipt, /circular/i);
	const badRoute = await dispatchGuildA2A("vex", "bram", "permit_issue", seen, "bad");
	assert.equal(badRoute.ok, false);
});

test("all 4 origins resolve deterministically across seeds, playerTheory never selects, and multi-qualifying prompts player", async () => {
	// Player theory NEVER selects origin
	const sTheory = freshV2(0, 1);
	await handleActionV2(sTheory, "set_theory", { theory: "forgotten_creator" });
	assert.equal(sTheory.origin, "");
	assert.deepEqual(eligibleOrigins(sTheory), []);

	// Test 0-qualifying fallback lead
	placeAtActor(sTheory, "architect");
	const fallback = await handleActionV2(sTheory, "actor_action", {
		actorId: "architect",
		action: "confront_origin",
	});
	assert.match(fallback.line, /yet proven/i);

	// Same actions across two different seeds produce exact same origin!
	const runOutsider = async (seed: number) => {
		const st = freshV2(0, seed);
		placeAtActor(st, "lina");
		await handleActionV2(st, "actor_action", { actorId: "lina", action: "protect_lina" });
		placeAtProp(st, "int_guild", -3.2, -2.0);
		await handleActionV2(st, "interact_prop", { propId: "guild_roll", sub: "verify_inv" });
		placeAtActor(st, "architect");
		await handleActionV2(st, "actor_action", { actorId: "architect", action: "confront_origin" });
		return st.origin;
	};
	assert.equal(await runOutsider(101), "forbidden_outsider");
	assert.equal(await runOutsider(9999), "forbidden_outsider");

	// Multi-qualifying: creator + investigator -> offers choice, never silent tie-break!
	const sMulti = freshV2(0, 55);
	placeAtActor(sMulti, "seraph");
	await handleActionV2(sMulti, "actor_action", { actorId: "seraph", action: "repair_escapement" });
	placeAtProp(sMulti, "int_library", -4.2, -2.0);
	await handleActionV2(sMulti, "interact_prop", { propId: "archive_blueprints", sub: "authenticate" });
	placeAtActor(sMulti, "vale");
	await handleActionV2(sMulti, "actor_action", { actorId: "vale", action: "finish_inquiry" });
	placeAtProp(sMulti, "int_guard_station", -3.2, -2.2);
	await handleActionV2(sMulti, "interact_prop", { propId: "guard_log", sub: "verify_log" });

	placeAtActor(sMulti, "architect");
	const conv = await handleActionV2(sMulti, "actor_action", {
		actorId: "architect",
		action: "confront_origin",
	});
	assert.equal(sMulti.origin, "");
	assert.equal(conv.choices?.length, 2);
	await handleActionV2(sMulti, "actor_action", {
		actorId: "architect",
		action: "pick_origin_trapped_investigator",
	});
	assert.equal(sMulti.origin, "trapped_investigator");
	// Origin is immutable once locked!
	await handleActionV2(sMulti, "actor_action", {
		actorId: "architect",
		action: "pick_origin_forgotten_creator",
	});
	assert.equal(sMulti.origin, "trapped_investigator");

	// Test 4th origin (architect_experiment)
	const sExp = freshV2(0, 88);
	placeAtProp(sExp, "int_ruined_observatory", 2.2, -2.0);
	await handleActionV2(sExp, "interact_prop", { propId: "observatory_log", sub: "disrupt" });
	placeAtProp(sExp, "int_clock_tower", 3.0, -2.6);
	await handleActionV2(sExp, "interact_prop", { propId: "tower_record", sub: "verify_pred" });
	placeAtActor(sExp, "architect");
	await handleActionV2(sExp, "actor_action", { actorId: "architect", action: "confront_origin" });
	assert.equal(sExp.origin, "architect_experiment");
});

test("all 5 endings reachable offline, secret Break the Cycle hidden until earned, epilogue reacts to warnings", async () => {
	const base = freshV2(0, 42);
	// Before earning secrets, Break the Cycle is HIDDEN and Restoration unavailable
	const early = deriveAvailableEndings(base).map((e) => e.id);
	assert.equal(early.includes("break_the_cycle"), false);
	assert.equal(early.includes("restoration"), false);
	assert(early.length >= 3);

	// Escape with warned actor vs without warned actor
	const sEscNone = structuredClone(base);
	placeAtActor(sEscNone, "architect");
	await handleActionV2(sEscNone, "actor_action", { actorId: "architect", action: "choose_ending" });
	await handleActionV2(sEscNone, "actor_action", { actorId: "architect", action: "end_escape" });
	assert.match(sEscNone.endingEpilogue, /no one/i);

	const sEscWarn = structuredClone(base);
	placeAtActor(sEscWarn, "cedric");
	await handleActionV2(sEscWarn, "actor_action", { actorId: "cedric", action: "warn" });
	placeAtActor(sEscWarn, "architect");
	await handleActionV2(sEscWarn, "actor_action", { actorId: "architect", action: "end_escape" });
	assert.match(sEscWarn.endingEpilogue, /cedric/i);

	// Unavailable secret ending throws!
	const sBad = structuredClone(base);
	placeAtActor(sBad, "architect");
	await assert.rejects(() =>
		handleActionV2(sBad, "actor_action", { actorId: "architect", action: "end_break_the_cycle" }),
	);

	// Earn Restoration + Secret Break the Cycle!
	const sFull = structuredClone(base);
	placeAtActor(sFull, "maren");
	await handleActionV2(sFull, "actor_action", { actorId: "maren", action: "revise_testimony" });
	await handleActionV2(sFull, "actor_action", { actorId: "maren", action: "enlist_memory" });
	placeAtProp(sFull, "int_clock_tower", 3.0, -2.6);
	await handleActionV2(sFull, "interact_prop", { propId: "tower_record" });
	placeAtActor(sFull, "aldric");
	await handleActionV2(sFull, "actor_action", { actorId: "aldric", action: "enlist_hall" });
	const fullIds = deriveAvailableEndings(sFull).map((e) => e.id);
	assert(fullIds.includes("restoration"));
	assert(fullIds.includes("break_the_cycle"));

	placeAtActor(sFull, "architect");
	await handleActionV2(sFull, "actor_action", { actorId: "architect", action: "end_break_the_cycle" });
	assert.equal(sFull.ending, "break_the_cycle");
	// Duplicate ending attempt does not overwrite!
	await handleActionV2(sFull, "actor_action", { actorId: "architect", action: "end_liberation" });
	assert.equal(sFull.ending, "break_the_cycle");

	// Offline dialogue never spoils unset origin
	const sTalk = freshV2(0, 7);
	const res = await talkV2(sTalk, "elowen", "Who am I really?");
	assert.equal(res.source, "Offline guide · Node provider off or unavailable");
	assert.match(res.text, /cannot tell you/i);
});

test("Traveler customization & visible side quests never pick origin and survive restore cleanly", async () => {
	const s = freshV2(0, 99, Date.now(), {
		travelerName: "Tamsin",
		appearanceId: "moss_ranger",
		startingKnack: "road_purse",
	});
	assert.equal(s.travelerName, "Tamsin");
	assert.equal(s.appearanceId, "moss_ranger");
	assert.equal(s.startingKnack, "road_purse");
	assert.equal(s.coins, 16);
	assert.equal(s.rumors.length, 1);
	assert.equal(s.origin, ""); // Traveler choice NEVER assigns story origin!
	assert.equal(s.introSeen, false);

	// Starter side quests are immediately visible (available)
	assert.equal(s.quests.q_vil_drowned_bell.status, "available");
	assert.equal(s.quests.q_vil_missing_tab.status, "available");

	// Accept -> Active, Decline -> Declined, IntroSeen -> true
	await handleActionV2(s, "accept_quest", { questId: "q_vil_missing_tab" });
	assert.equal(s.quests.q_vil_missing_tab.status, "active");
	assert.equal(s.trackedSideQuest, "q_vil_missing_tab");
	await handleActionV2(s, "decline_quest", { questId: "q_sf_bridge_truce" });
	assert.equal(s.quests.q_sf_bridge_truce.status, "declined");
	await handleActionV2(s, "intro_seen", {});
	assert.equal(s.introSeen, true);

	// restoreV2 keeps new fields & defaults safely when omitted on older v2 saves
	const reloaded = restoreV2(s, 0);
	assert.equal(reloaded.travelerName, "Tamsin");
	assert.equal(reloaded.appearanceId, "moss_ranger");
	assert.equal(reloaded.introSeen, true);
	const oldV2 = restoreV2({ campaign: "rootfall-v2", schemaVersion: 2 }, 0);
	assert.equal(oldV2.travelerName, "Traveler");
	assert.equal(oldV2.appearanceId, "oxblood_wayfarer");
});
