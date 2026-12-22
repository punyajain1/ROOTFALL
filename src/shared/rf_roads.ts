// Walkable road graph shared by the browser worker and the renderer.
// Agents route along authored roads, bridges and door thresholds with A*.
// Built lazily once from rf_world_map.ts. No dependencies.

import {
	LOCATIONS,
	ROAD_SEGMENTS,
	isWalkable,
	onBridge,
	riverCenterZ,
} from "./rf_world_map.ts";

export type Pt = [number, number];
type Edge = { to: number; cost: number; gate?: string };
type Graph = { nodes: Pt[]; edges: Edge[][] };

export const ALL_GATES = ["disputed_crossing", "archive_passage", "tower_door"];
// Authored links where no road segment crosses the gap.
const CONNECTORS: [number, number, number, number][] = [
	[-42, 44, -42, 15.4], // Disputed Bridge between the south road and the west lane
	[-42, 44, -42, 38], // Bridge watch posts
];

export function clearLine(
	ax: number,
	az: number,
	bx: number,
	bz: number,
	gates: readonly string[] = ALL_GATES,
	step = 0.45,
) {
	const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
	for (let i = 0; i <= n; i++) {
		const t = i / n;
		if (!isWalkable(ax + (bx - ax) * t, az + (bz - az) * t, "surface", gates))
			return false;
	}
	return true;
}

function gateOn(ax: number, az: number, bx: number, bz: number) {
	const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.4));
	for (let i = 0; i <= n; i++) {
		const x = ax + ((bx - ax) * i) / n,
			z = az + ((bz - az) * i) / n;
		const br = onBridge(x, z);
		if (br?.gateId && Math.abs(z - riverCenterZ(x)) < 1.2) return br.gateId;
		if (Math.abs(z + 21) < 0.7 && x < -9.5 && x > -13.5) return "archive_passage";
	}
	return undefined;
}

let graph: Graph | undefined;
export function roadGraph(): Graph {
	if (graph) return graph;
	const nodes: Pt[] = [];
	const edges: Edge[][] = [];
	const add = (x: number, z: number) => {
		for (let i = 0; i < nodes.length; i++)
			if (Math.hypot(nodes[i][0] - x, nodes[i][1] - z) < 0.9) return i;
		nodes.push([x, z]);
		edges.push([]);
		return nodes.length - 1;
	};
	const link = (a: number, b: number) => {
		if (a === b || edges[a].some((e) => e.to === b)) return;
		const [ax, az] = nodes[a],
			[bx, bz] = nodes[b];
		if (!clearLine(ax, az, bx, bz)) return;
		const cost = Math.hypot(bx - ax, bz - az),
			gate = gateOn(ax, az, bx, bz);
		edges[a].push({ to: b, cost, gate });
		edges[b].push({ to: a, cost, gate });
	};
	const lines = [
		...ROAD_SEGMENTS.map(([x1, z1, x2, z2]) => [x1, z1, x2, z2]),
		...CONNECTORS,
	];
	for (const [x1, z1, x2, z2] of lines) {
		const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 3));
		let prev = -1;
		for (let i = 0; i <= n; i++) {
			const x = x1 + ((x2 - x1) * i) / n,
				z = z1 + ((z2 - z1) * i) / n;
			if (!isWalkable(x, z, "surface", ALL_GATES)) {
				prev = -1;
				continue;
			}
			const id = add(Math.round(x * 10) / 10, Math.round(z * 10) / 10);
			if (prev >= 0) link(prev, id);
			prev = id;
		}
	}
	// Join crossings and parallel lanes.
	for (let a = 0; a < nodes.length; a++)
		for (let b = a + 1; b < nodes.length; b++)
			if (Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]) < 3.4)
				link(a, b);
	// Door thresholds join the nearest reachable road points.
	for (const loc of LOCATIONS) {
		const [x, z] = doorPoint(loc.id);
		if (!isWalkable(x, z, "surface", ALL_GATES)) continue;
		const id = add(x, z);
		const near = nodes
			.map((p, i) => ({ i, d: Math.hypot(p[0] - x, p[1] - z) }))
			.filter((n) => n.i !== id && n.d < 18)
			.sort((a, b) => a.d - b.d)
			.slice(0, 4);
		for (const n of near) link(id, n.i);
	}
	graph = { nodes, edges };
	return graph;
}

/** Outdoor standing point in front of a location's door or landmark. */
export function doorPoint(id: string): Pt {
	const loc = LOCATIONS.find((l) => l.id === id);
	if (!loc) return [0, 4];
	return [loc.x, loc.z + (loc.hasInterior ? 1.6 : 0)];
}

function nearest(g: Graph, x: number, z: number, gates: readonly string[]) {
	return g.nodes
		.map((p, i) => ({ i, d: Math.hypot(p[0] - x, p[1] - z) }))
		.filter((n) => n.d < 26)
		.sort((a, b) => a.d - b.d)
		.slice(0, 8)
		.filter((n) => clearLine(x, z, g.nodes[n.i][0], g.nodes[n.i][1], gates));
}

/**
 * Route between two outdoor points. Returns waypoints ending at the target,
 * or undefined when gates or terrain separate them.
 */
export function findPath(
	from: Pt,
	to: Pt,
	gates: readonly string[] = ALL_GATES,
	limit = 96,
): Pt[] | undefined {
	const [fx, fz] = from,
		[tx, tz] = to;
	if (Math.hypot(tx - fx, tz - fz) < 16 && clearLine(fx, fz, tx, tz, gates))
		return [[tx, tz]];
	const g = roadGraph();
	const starts = nearest(g, fx, fz, gates),
		goals = nearest(g, tx, tz, gates);
	if (!starts.length || !goals.length) return;
	const goalCost = new Map(goals.map((n) => [n.i, n.d]));
	const cost = new Map<number, number>(),
		back = new Map<number, number>();
	const open: { i: number; f: number }[] = [];
	for (const s of starts) {
		cost.set(s.i, s.d);
		open.push({ i: s.i, f: s.d + Math.hypot(g.nodes[s.i][0] - tx, g.nodes[s.i][1] - tz) });
	}
	let best = -1,
		bestCost = Infinity;
	while (open.length) {
		open.sort((a, b) => a.f - b.f);
		const cur = open.shift() as { i: number; f: number };
		const c = cost.get(cur.i) ?? Infinity;
		if (cur.f >= bestCost) break;
		const finish = goalCost.get(cur.i);
		if (finish !== undefined && c + finish < bestCost) {
			bestCost = c + finish;
			best = cur.i;
		}
		for (const e of g.edges[cur.i]) {
			if (e.gate && !gates.includes(e.gate)) continue;
			const next = c + e.cost;
			if (next >= (cost.get(e.to) ?? Infinity)) continue;
			cost.set(e.to, next);
			back.set(e.to, cur.i);
			const [nx, nz] = g.nodes[e.to];
			open.push({ i: e.to, f: next + Math.hypot(nx - tx, nz - tz) });
		}
	}
	if (best < 0) return;
	const chain: Pt[] = [[tx, tz]];
	for (let i: number | undefined = best; i !== undefined; i = back.get(i))
		chain.unshift(g.nodes[i]);
	return chain.slice(-limit);
}

/** Advance a point along waypoints. Mutates nothing. */
export function walkAlong(
	x: number,
	z: number,
	path: readonly Pt[],
	distance: number,
): { x: number; z: number; used: number; heading?: number } {
	let used = 0,
		heading: number | undefined;
	while (used < path.length && distance > 0) {
		const [px, pz] = path[used];
		const d = Math.hypot(px - x, pz - z);
		if (d > 1e-6) heading = Math.atan2(px - x, pz - z);
		if (d <= distance) {
			distance -= d;
			x = px;
			z = pz;
			used++;
		} else {
			x += ((px - x) * distance) / d;
			z += ((pz - z) * distance) / d;
			distance = 0;
		}
	}
	return { x, z, used, heading };
}
