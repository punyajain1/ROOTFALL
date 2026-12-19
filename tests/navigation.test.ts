import { test } from "node:test";
import assert from "node:assert/strict";
import { init, NavMeshQuery } from "recast-navigation";
import { generateSoloNavMesh } from "recast-navigation/generators";
import { valid } from "../src/legacy/world.ts";
import { sites } from "../src/legacy/geography.ts";

// Independent clearance check. One square per walkable cell, eroded for a traveler.
test("Recast reaches every doorstep and respects the vault seal", async () => {
	await init();
	for (const open of [false, true]) {
		const vertices: number[] = [],
			indices: number[] = [];
		for (let x = -55; x <= 55; x++)
			for (let z = -37; z <= 37; z++) {
				if (!valid(x, z, open)) continue;
				const n = vertices.length / 3;
				vertices.push(
					x - 0.5,
					0,
					z - 0.5,
					x - 0.5,
					0,
					z + 0.5,
					x + 0.5,
					0,
					z + 0.5,
					x + 0.5,
					0,
					z - 0.5,
				);
				indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
			}
		const mesh = generateSoloNavMesh(
			new Float32Array(vertices),
			new Uint32Array(indices),
			{
				cs: 0.25,
				ch: 0.15,
				walkableRadius: 2,
				walkableHeight: 10,
				walkableClimb: 1,
			},
		);
		assert(mesh.success);
		const query = new NavMeshQuery(mesh.navMesh);
		try {
			function reaches(x: number, z: number) {
				const route = query.computePath(
					{ x: 0, y: 0, z: 33 },
					{ x, y: 0, z },
					{ halfExtents: { x: 0.45, y: 1, z: 0.45 } },
				);
				const end = route.path.at(-1);
				return !!(
					route.success &&
					end &&
					Math.hypot(end.x - x, end.z - z) < 0.4
				);
			}
			for (const [x, z] of sites)
				assert(reaches(x, z + 2), `door at ${x},${z} open=${open}`);
			assert.equal(reaches(0, -13), open);
			assert.equal(reaches(12, 20), false);
		} finally {
			query.destroy();
			mesh.navMesh.destroy();
		}
	}
});
