import { test } from "node:test";
import assert from "node:assert/strict";
import { init, NavMeshQuery } from "recast-navigation";
import { generateSoloNavMesh } from "recast-navigation/generators";
import {
	FIND_DEFS,
	ENCOUNTER_DEFS,
	QUEST_DEFS,
	INSTITUTION_DEFS,
	NPC_DEFS,
} from "../src/shared/rf_catalog.ts";
import { AdaptiveGraphics } from "../src/shared/rf_graphics.ts";
import { movePlayerV2 } from "../src/shared/rf_movement.ts";
import { seededRng } from "../src/shared/rf_seed.ts";
import {
	LOCATIONS,
	chunkKeysAround,
	heightAt,
	isWalkable,
	measureReachableArea,
	riverCenterZ,
} from "../src/shared/rf_world_map.ts";

test("v2 open world achieves 6-10x baseline area and all 22 sites are reachable", () => {
	const m = measureReachableArea(2);
	const ratio = m.area / 6730;
	assert(ratio >= 6 && ratio <= 10, `Expected 6-10x baseline, got ${ratio.toFixed(2)}x (${m.area})`);

	// Flood fill from spawn (0, 58) with normal gates open
	const allGates = ["disputed_crossing", "archive_passage", "tower_door"];
	const seen = new Set<string>(["0,58"]);
	const q: [number, number][] = [[0, 58]];
	while (q.length) {
		const [x, z] = q.pop() as [number, number];
		for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) {
			const nx = x + dx;
			const nz = z + dz;
			const k = `${nx},${nz}`;
			if (seen.has(k) || !isWalkable(nx, nz, "surface", allGates)) continue;
			seen.add(k);
			q.push([nx, nz]);
		}
	}
	for (const loc of LOCATIONS) {
		const tx = Math.round(loc.x / 2) * 2;
		const tz = Math.round((loc.z + (loc.hasInterior ? 2 : 0)) / 2) * 2;
		assert(
			seen.has(`${tx},${tz}`) || seen.has(`${tx},${tz + 2}`) || seen.has(`${tx - 2},${tz}`),
			`Unreachable location: ${loc.id} near (${tx}, ${tz})`,
		);
	}
	// Disputed Crossing bridge middle blocks when closed, yet detours stay open
	const disputedMidZ = riverCenterZ(-42);
	assert.equal(isWalkable(-42, disputedMidZ, "surface", []), false);
	assert.equal(isWalkable(-42, disputedMidZ, "surface", ["disputed_crossing"]), true);
	assert.equal(isWalkable(0, riverCenterZ(0), "surface", []), true); // Lantern Bridge always open
	assert.equal(isWalkable(-74, riverCenterZ(-74), "surface", []), true); // Mossfoot Bridge always open
});

test("v2 content budget counts: 20+ named sites, 9 institutions, 20 encounters, 15 quests, 40 finds", () => {
	assert(LOCATIONS.length >= 20);
	assert.equal(INSTITUTION_DEFS.length, 9);
	assert.equal(ENCOUNTER_DEFS.length, 20);
	assert.equal(QUEST_DEFS.length, 15);
	assert.equal(FIND_DEFS.length, 40);
	assert.equal(new Set(ENCOUNTER_DEFS.map((e) => e.id)).size, 20);
	assert.equal(new Set(QUEST_DEFS.map((q) => q.id)).size, 15);
	assert.equal(new Set(FIND_DEFS.map((f) => f.id)).size, 40);
	assert(NPC_DEFS.length >= 18);

	// Check every surface find sits on walkable terrain (or cave/interior)
	for (const f of FIND_DEFS) {
		assert(
			isWalkable(f.x, f.z, f.floorId, ["disputed_crossing", "archive_passage", "tower_door"]),
			`Find blocked: ${f.id} at (${f.x}, ${f.z}) floor=${f.floorId}`,
		);
	}
});

test("whole-step movement respects water, elevation, and chunk window stays bounded at 25", () => {
	const p = { x: 10, z: 30, y: 0, floorId: "surface" as const, gatesOpen: [] as string[] };
	movePlayerV2(p, 0, 12); // attempt to cross river off-bridge!
	assert(p.z < riverCenterZ(10) - 2.4, `Expected river block, got z=${p.z}`);

	const first = chunkKeysAround(-0.01, 0, 2);
	const next = chunkKeysAround(0, 0, 2);
	assert.equal(first.size, 25);
	assert.equal([...next].filter((k) => !first.has(k)).length, 5);
	assert(heightAt(-54, -74, "surface") > heightAt(0, 4, "surface"));
});

test("seeded PRNG streams are deterministic across repeated reads", () => {
	const a = seededRng(12345, 1, "0,0", "terrain");
	const b = seededRng(12345, 1, "0,0", "terrain");
	const c = seededRng(99999, 1, "0,0", "terrain");
	const seqA = [a(), a(), a()];
	const seqB = [b(), b(), b()];
	const seqC = [c(), c(), c()];
	assert.deepEqual(seqA, seqB);
	assert.notDeepEqual(seqA, seqC);
});

test("adaptive graphics enforces warmup, stall isolation, hysteresis, cooldown, clamps, and manual override", () => {
	const ag = new AdaptiveGraphics("auto", "medium");
	// Warmup (first 2.5s ignored)
	for (let t = 50; t <= 2000; t += 50) ag.recordFrame(50, t, { active: true });
	assert.equal(ag.effective, "medium");

	// Travel stalls excluded from steady downgrade
	for (let t = 2100; t <= 12000; t += 80) {
		ag.recordFrame(80, t, { active: true, traveling: true });
	}
	assert.equal(ag.effective, "medium");
	assert(ag.travelStalls > 0);

	// Sustained slow frames: 2 consecutive 5s windows > 33ms -> medium -> low
	let now = 13000;
	for (let k = 0; k < 280; k++) {
		now += 40;
		ag.recordFrame(40, now, { active: true });
	}
	assert.equal(ag.effective, "low");

	// Pause / hidden frames ignored
	assert.equal(ag.recordFrame(12, now + 50000, { active: false }), false);
	assert.equal(ag.effective, "low");

	// Sustained fast frames > 30s -> climbs 1 tier (low -> medium)
	for (let k = 0; k < 2400; k++) {
		now += 16;
		ag.recordFrame(16, now, { active: true });
	}
	assert.equal(ag.effective, "medium");

	// Manual override stays fixed regardless of load
	ag.setMode("ultra", now);
	for (let k = 0; k < 500; k++) {
		now += 45;
		ag.recordFrame(45, now, { active: true });
	}
	assert.equal(ag.effective, "ultra");
});

test("Recast navmesh verifies core village corridor from camp to Clock Tower", async () => {
	await init();
	const vertices: number[] = [];
	const indices: number[] = [];
	for (let x = -30; x <= 30; x += 2) {
		for (let z = -28; z <= 60; z += 2) {
			if (!isWalkable(x, z, "surface", ["archive_passage"])) continue;
			const n = vertices.length / 3;
			vertices.push(x - 1, 0, z - 1, x - 1, 0, z + 1, x + 1, 0, z + 1, x + 1, 0, z - 1);
			indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
		}
	}
	const mesh = generateSoloNavMesh(new Float32Array(vertices), new Uint32Array(indices), {
		cs: 0.5,
		ch: 0.25,
		walkableRadius: 1,
		walkableHeight: 8,
		walkableClimb: 1,
	});
	assert(mesh.success);
	const query = new NavMeshQuery(mesh.navMesh);
	try {
		const path = query.computePath(
			{ x: 0, y: 0, z: 58 },
			{ x: 0, y: 0, z: -22 },
			{ halfExtents: { x: 1, y: 2, z: 1 } },
		);
		const end = path.path.at(-1);
		assert(path.success && end && Math.hypot(end.x, end.z + 22) < 1.5);
	} finally {
		query.destroy();
		mesh.navMesh.destroy();
	}
});
