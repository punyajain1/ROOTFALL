import { houses, places, type Point, type State, valid } from "./world.ts";
const routes = new Map<string, Point[]>();
// Shortest path between a duty station and another post. Bound the search
// to a single scene. Regional floors have a central aisle and one lectern.
function path(home: Point, goal: Point, region: number) {
	const key = [region, home.x, home.z, goal.x, goal.z].join(",");
	const cached = routes.get(key);
	if (cached) return cached;
	const queue = [
		{ x: Math.round(home.x), z: Math.round(home.z), steps: [home] },
	];
	const visited = new Set<string>();
	while (queue.length && visited.size < 670) {
		const node = queue.shift();
		if (!node) break;
		if (node.x === goal.x && node.z === goal.z) {
			routes.set(key, node.steps);
			return node.steps;
		}
		for (const [a, b] of [
			[0, -1],
			[1, 0],
			[-1, 0],
			[0, 1],
		]) {
			const x = node.x + a,
				z = node.z + b,
				id = `${x},${z}`;
			if (visited.has(id)) continue;
			visited.add(id);
			if (
				region
					? Math.abs(x) > 4 || Math.abs(z) > 4 || (x === -4 && z === -3)
					: !valid(x, z, false) ||
						houses.some(([u, v]) => Math.abs(x - u) < 3 && Math.abs(z - v) < 2)
			)
				continue;
			queue.push({ x, z, steps: [...node.steps, { x, z }] });
		}
	}
	return [home];
}
export const duties = [
	"At the post",
	"Inspecting the ward",
	"Trading news",
	"Keeping watch",
];
export function activity(
	s: State,
	id: number,
	phase: number,
): string {
	const standing = (s.rep[id] || 0) + (id < 2 ? s.trust : 0);
	const bond = s.bonds[s.region] || 0;
	if (standing < 0) return "Watching the traveler closely";
	if (s.ending) return "Celebrating the open roads";
	if (bond >= 3 && phase === 2) return "Sharing trusted dispatches";
	const byNpc: Record<number, string[]> = {
		0: ["Copying the registry", "Checking courier wax", "Sorting seals", "Guarding the ledger"],
		1: ["Inspecting gate bolts", "Reading witness marks", "Logging entries", "Watching the north road"],
		4: ["Wiping the counter", "Sheltering quiet guests", "Trading lantern rumors", "Locking the guest book"],
		5: ["Studying old ribbons", "Rewriting exile notes", "Comparing dates", "Watching the hearth"],
		6: ["Cataloging folios", "Tracing torn margins", "Checking citations", "Sealing the stacks"],
		7: ["Binding flood ledgers", "Drying ink leaves", "Cross-checking authors", "Tending the shelves"],
		8: ["Inspecting tool racks", "Auditing guild stamps", "Tempering brass locks", "Guarding the forge"],
		9: ["Checking crate seals", "Counting shipped parts", "Sweeping soot", "Watching the furnace"],
		10: ["Balancing amber scales", "Pricing seed parcels", "Checking receipts", "Counting crowns"],
		11: ["Auditing bond wax", "Weighing coin stamps", "Reviewing ledgers", "Verifying marks"],
		12: ["Reading tree rings", "Tending ancient roots", "Separating dreams", "Listening to the canopy"],
		13: ["Gathering echoes", "Drifting by the stones", "Tracing faint memories", "Guarding the grove"],
		14: ["Checking courier seals", "Comparing court lines", "Reading dispatches", "Standing ready"],
		15: ["Reviewing truce terms", "Drafting dawn seals", "Checking council rolls", "Weighing witnesses"],
		16: ["Silencing old gears", "Checking broken chains", "Guarding the oath keys", "Tracing wheel marks"],
		17: ["Logging fault lines", "Inspecting iron wheels", "Recording old errors", "Holding the lantern"],
		18: ["Modeling winter stores", "Awaiting court mandate", "Checking twin seals", "Weighing proposals"],
		19: ["Holding the oath gate", "Listening to the bells", "Guarding the crown", "Watching the hall"],
	};
	return byNpc[id]?.[phase % 4] || duties[phase % 4];
}
export function station(
	i: number,
	region: number,
	phase: number,
	time: number,
) {
	const home = places[i];
	const goals = region
		? i % 2
			? [
					[4, -4],
					[1, 0],
					[3, 3],
				]
			: [
					[-3, -3],
					[-1, 0],
					[-3, 3],
				]
		: i
			? [
					[3, -5],
					[0, -2],
					[2, -7],
				]
			: [
					[-3, 3],
					[0, 0],
					[-3, -1],
				];
	const [x, z] = goals[Math.max(0, phase - 1)];
	const points = path(home, { x, z }, region);
	const p = phase ? Math.min(1, time / 7, (45 - time) / 7) : 0;
	const cursor = Math.max(0, p) * (points.length - 1);
	const from = points[Math.floor(cursor)],
		to = points[Math.ceil(cursor)];
	return {
		x: from.x + (to.x - from.x) * (cursor % 1),
		z: from.z + (to.z - from.z) * (cursor % 1),
	};
}
// Connected kingdom roads used for hop-by-hop rumor propagation.
const roadLinks: Record<number, number[]> = {
	0: [1, 2],
	1: [0, 4, 7],
	2: [0, 5, 7],
	3: [4, 6, 7],
	4: [1, 3],
	5: [2, 8],
	6: [3, 8],
	7: [1, 2, 3, 8],
	8: [5, 6, 7],
};
export function social(s: State, tick: number) {
	for (const region of s.visited) {
		const first = region ? 2 * region + 2 : 0;
		const from = first + (tick % 2),
			to = first + 1 - (tick % 2);
		const opinion = (s.rep[from] || 0) + (s.factions[from % 2] || 0);
		const delta = opinion < 0 ? -1 : s.chapter > 0 || opinion > 0 ? 1 : 0;
		const bond = Math.max(-5, Math.min(5, (s.bonds[region] || 0) + delta));
		s.bonds[region] = bond;
		if (s.news[from] && bond >= 0) {
			s.news[to] = s.news[from];
			// Carry one rumor along a connected road to a neighboring visited region.
			const neighbors = (roadLinks[region] || []).filter((n) =>
				s.visited.includes(n),
			);
			if (neighbors.length) {
				const hop = neighbors[Math.abs(tick) % neighbors.length];
				const recipient = hop ? 2 * hop + 2 : 0;
				if (!s.news[recipient] || tick % 3 === 0)
					s.news[recipient] = s.news[from];
			}
		}
	}
}
