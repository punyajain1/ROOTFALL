// Doors face south. Roads run in front of them, including two bank crossings.
export const sites = [
	[0, 0],
	[24, -1],
	[-24, -29],
	[24, -29],
	[24, 31],
	[-24, 31],
	[48, -1],
	[-24, -1],
	[0, -29],
	[-6, 31],
	[-47, 31],
];
export const roadX = [-47, -24, 0, 24, 48],
	roadZ = [-27, 1, 33];
export function byDoor(x: number, z: number) {
	return sites.findIndex(
		([u, v], id) => id > 0 && z >= v && Math.hypot(x - u, z - v) < 3.35,
	);
}
export function inside(x: number, z: number) {
	return Math.abs(x) < 12 && Math.abs(z) < 16;
}
export function bridge(x: number) {
	return roadX.some((u) => Math.abs(x - u) < 1.85);
}
export function water(z: number) {
	return z >= 18 && z < 22;
}
export function road(x: number, z: number) {
	return bridge(x) || roadZ.some((v) => Math.abs(z - v) < 1.75);
}
export function outdoor(x: number, z: number) {
	if (Math.abs(x) > 55 || Math.abs(z) > 37) return false;
	if (water(z) && !bridge(x)) return false;
	if (Math.abs(z + 9) < 1.2 && Math.abs(x) < 16) return false;
	return !sites.some(
		([u, v], i) => i && Math.abs(x - u) < 5.25 && z < v + 0.18 && z > v - 7.4,
	);
}
export function zoneName(x: number, z: number) {
	if (inside(x, z)) return "Whispering Village";
	if (water(z)) return "Cinderwater";
	if (z > 17 && Math.abs(x) < 12) return "The Outskirts";
	if (x < -37) return "Lost Settlement";
	if (x > 36) return "Messenger’s Keep";
	if (z < -17 && Math.abs(x) < 13) return "Aethermoor Capital";
	if (x < -14 && z > 9) return "Forest of Echoes";

	return "King’s Road";
}
export function keysAround(x: number, z: number, radius = 2) {
	const a = Math.floor(x / 12),
		b = Math.floor(z / 12);
	const keys = new Set<string>();
	for (let i = a - radius; i <= a + radius; i++)
		for (let j = b - radius; j <= b + radius; j++) keys.add(`${i},${j}`);
	return keys;
}
export const clues = [
	"The village waits beyond the bridge.",
	"East of the square, a broken lantern burns.",
	"The flood ledger lies northwest, beyond the western road.",
	"A hammer rings at the northeast crossing.",
	"Across the eastern bridge, someone deals in borrowed names.",
	"A tree whispers on the southwest bank.",
	"Riders change horses at the far eastern keep.",
	"A stair sinks beneath the western crossing.",
	"The Oracle watches the road due north.",
];
export function bearing(x: number, z: number, id: number) {
	const [a, b] = sites[id];
	const sectors = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
	return sectors[
		(Math.round((Math.atan2(a - x, z - b) * 4) / Math.PI) + 8) % 8
	];
}
