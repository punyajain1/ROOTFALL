import { outdoor, inside } from "./geography.ts";
import { cast } from "./content.ts";
export const places = [
	{ name: "Elowen", role: "Village scribe", x: -1.6, z: 1, color: 0x28877a },
	{ name: "Bram", role: "Gate warden", x: 1.35, z: -6.5, color: 0x4554a2 },
	{ name: "Moon chest", role: "Hidden vault", x: 0, z: -13, color: 0xfca437 },
	{ name: "Old well", role: "Mossy stones", x: -4, z: 5, color: 0xffffff },
	...cast.map(([name, role], j) => ({
		name,
		role,
		x: j % 2 ? 2 : -1.6,
		z: j % 2 ? -2 : 0,
		color: [
			0x984267, 0x694a9e, 0x276985, 0x98552e, 0xb54223, 0x546282, 0x17736c,
			0xba6d26,
		][j % 8],
	})),
	{
		name: "Lore stone",
		role: "Wayfarer’s inscription",
		x: -4,
		z: -3,
		color: 0xaaaaff,
	},
	{ name: "Waygate", role: "Kingdom roads", x: 0, z: 5, color: 0xffffff },
	{
		name: "Buried dial",
		role: "Sunken shrine",
		x: 3.9,
		z: -4,
		color: 0xffdc79,
	},
	{
		name: "Secret cellar",
		role: "Hidden passage",
		x: -5.2,
		z: -1.0,
		color: 0x57dcac,
	},
	{
		name: "Notice board",
		role: "Village square",
		x: 3.1,
		z: 2.2,
		color: 0xffd761,
	},
];
export const houses = [
	[-7, -4],
	[7, -4],
	[-8, 2],
	[8, 3],
	[6, 11],
	[-6, 12],
];
export function valid(x: number, z: number, open: boolean) {
	return (
		(inside(x, z) ? z > -8 || (open && Math.abs(x) < 1.45) : outdoor(x, z)) &&
		!houses.some(
			([a, b]) => Math.abs(a - x) < 2.64 && Math.abs(b - z) < 2.25,
		) &&
		Math.hypot(x + 4, z - 5) > 1.45
	);
}
export type Point = { x: number; z: number; region?: number };
export function move(p: Point, dx: number, dz: number, open: boolean) {
	if (p.region) {
		const clear = (x: number, z: number) =>
			Math.abs(x) < 5.1 && Math.abs(z) < 5.1 && Math.hypot(x + 4, z + 3) > 0.75;
		if (clear(p.x + dx, p.z)) p.x += dx;
		if (clear(p.x, p.z + dz)) p.z += dz;
		return;
	}
	if (valid(p.x + dx, p.z, open)) p.x += dx;
	if (valid(p.x, p.z + dz, open)) p.z += dz;
}
export function nearest(p: Point) {
	if (!p.region) {
		const core = places
			.slice(0, 4)
			.findIndex((a) => Math.hypot(p.x - a.x, p.z - a.z) < 2.65);
		if (core >= 0) return core;
		for (const i of [23, 24]) {
			const a = places[i];
			if (a && Math.hypot(p.x - a.x, p.z - a.z) < 1.9) return i;
		}
		return -1;
	}
	const first = p.region * 2 + 2;
	let id = -1,
		d = 2.4;
	for (const i of [first, first + 1, 20, 21, ...(p.region === 7 ? [22] : [])]) {
		const a = places[i],
			distance = Math.hypot(p.x - a.x, p.z - a.z);
		if (distance < d) {
			id = i;
			d = distance;
		}
	}
	return id;
}
export function fresh() {
	return {
		x: 0,
		z: 3,
		sandbox: false,
		stage: 0,
		bellChoice: -1,
		bellAnswered: false,
		unbound: false,
		discoveries: [] as number[],
		region: 0,
		chapter: 0,
		visited: [0],
		xp: 0,
		coins: 12,
		skills: [] as string[],
		evidence: [] as number[],
		tales: [] as string[],
		ending: "",
		discount: false,
		stock: 2,
		transactions: [] as string[],
		rep: Array<number>(22).fill(0),
		memories: {} as Record<string, string[]>,
		factions: [0, 0],
		ticks: 0,
		bonds: Array<number>(9).fill(0),
		news: Array<string>(20).fill(""),
		rumors: [] as string[],
		proofs: [] as string[],
		access: 0,
		dial: [] as number[],
		attempts: 0,
		trust: 0,
		items: [] as string[],
		events: [] as string[],
		history: Array.from({ length: 22 }, () => [] as string[]),
		clue: false,
		cellar: false,
		rev: 0,
		customScrolls: [] as { title: string; body: string; links: string[] }[],
		flag: "",
	};
}
export type State = ReturnType<typeof fresh>;
