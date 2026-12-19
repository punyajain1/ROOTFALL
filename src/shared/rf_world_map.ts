// Single source of truth for the continuous ROOTFALL v2 open world.
// Shared identically by rendering, collision, player movement, NPC routing, map UI, and Recast tests.

import type {
	DistrictId,
	FloorId,
	InstitutionId,
	LocationId,
} from "./rf_types.ts";

export const WORLD_MIN_X = -138;
export const WORLD_MAX_X = 138;
export const WORLD_MIN_Z = -102;
export const WORLD_MAX_Z = 102;
export const CHUNK_SIZE = 12;

export type LocationDef = {
	id: LocationId;
	name: string;
	district: DistrictId;
	institution?: InstitutionId;
	/** Exterior focal point / front threshold (doors face +Z south). */
	x: number;
	z: number;
	/** Building footprint half-width (hx), depth behind door (depth), height. */
	hx: number;
	depth: number;
	height: number;
	hasInterior: boolean;
	interiorFloor?: FloorId;
	/** Secondary approach / landmark hint (non-spoiler). */
	landmarkCue: string;
	/** Whether fast travel requires explicit discovery first (always true in story). */
	fastTravel: boolean;
	/** Optional gate ID that restricts entry until opened. */
	gateId?: string;
	/** Coarse map color. */
	tint: string;
	/** Short silhouette kind for modular 3D renderer. */
	style:
		| "camp"
		| "abandoned_house"
		| "market"
		| "clock_tower"
		| "town_hall"
		| "guard_station"
		| "tavern"
		| "library"
		| "workshop"
		| "memory_house"
		| "guild"
		| "farmstead"
		| "crossing"
		| "caravan"
		| "hermit"
		| "watchtower"
		| "waterfall"
		| "cemetery"
		| "shrine"
		| "settlement"
		| "observatory"
		| "caverns";
};

/** 20 named locations + Roadside Camp spawn + Abandoned House = 22 physical sites. */
export const LOCATIONS: readonly LocationDef[] = [
	// Opening roadside camp & first case house
	{
		id: "roadside_camp",
		name: "Roadside Camp",
		district: "opening",
		x: 0,
		z: 58,
		hx: 0,
		depth: 0,
		height: 0,
		hasInterior: false,
		landmarkCue: "Two warm cups beside dying embers",
		fastTravel: true,
		tint: "#e59d52",
		style: "camp",
	},
	{
		id: "abandoned_house",
		name: "House with Two Cups",
		district: "opening",
		x: -16,
		z: 49,
		hx: 4.1,
		depth: 5.8,
		height: 4.2,
		hasInterior: true,
		interiorFloor: "int_abandoned_house",
		landmarkCue: "Broken shutter glowing amber off the camp road",
		fastTravel: false,
		tint: "#c77d48",
		style: "abandoned_house",
	},
	// Village (9 institutions)
	{
		id: "guild",
		name: "Messenger’s Guild",
		district: "village",
		institution: "guild",
		x: 12,
		z: 22,
		hx: 4.6,
		depth: 5.4,
		height: 6.2,
		hasInterior: true,
		interiorFloor: "int_guild",
		landmarkCue: "Hanging crimson and teal pennants past the bridge",
		fastTravel: true,
		tint: "#b84449",
		style: "guild",
	},
	{
		id: "market",
		name: "Village Market",
		district: "village",
		institution: "market",
		x: 0,
		z: 4,
		hx: 0,
		depth: 0,
		height: 0,
		hasInterior: false,
		landmarkCue: "Striped awnings and brass scales beneath the tower",
		fastTravel: true,
		tint: "#e2b85f",
		style: "market",
	},
	{
		id: "tavern",
		name: "Broken Lantern Tavern",
		district: "village",
		institution: "tavern",
		x: -20,
		z: 12,
		hx: 4.6,
		depth: 6.0,
		height: 5.2,
		hasInterior: true,
		interiorFloor: "int_tavern",
		landmarkCue: "Copper tankard sign and honey hearth windows",
		fastTravel: true,
		tint: "#d9823c",
		style: "tavern",
	},
	{
		id: "workshop",
		name: "Gearwright Workshop",
		district: "village",
		institution: "workshop",
		x: 20,
		z: 12,
		hx: 4.8,
		depth: 6.0,
		height: 5.8,
		hasInterior: true,
		interiorFloor: "int_workshop",
		landmarkCue: "Turning timber waterwheel and forge embers",
		fastTravel: true,
		tint: "#cf683e",
		style: "workshop",
	},
	{
		id: "library",
		name: "Glass Archive",
		district: "village",
		institution: "library",
		x: -20,
		z: -2,
		hx: 4.8,
		depth: 6.4,
		height: 7.4,
		hasInterior: true,
		interiorFloor: "int_library",
		landmarkCue: "Stepped blue-glass archive dome",
		fastTravel: true,
		tint: "#60c4d9",
		style: "library",
	},
	{
		id: "memory_house",
		name: "Memory House",
		district: "village",
		institution: "memory_house",
		x: 20,
		z: -2,
		hx: 4.4,
		depth: 6.0,
		height: 6.2,
		hasInterior: true,
		interiorFloor: "int_memory_house",
		landmarkCue: "Dim echo lanterns ringing a mossy porch",
		fastTravel: true,
		tint: "#9d88e8",
		style: "memory_house",
	},
	{
		id: "town_hall",
		name: "Town Hall",
		district: "village",
		institution: "town_hall",
		x: -20,
		z: -16,
		hx: 5.0,
		depth: 6.4,
		height: 8.6,
		hasInterior: true,
		interiorFloor: "int_town_hall",
		landmarkCue: "Twin slate turrets and blue authority glass",
		fastTravel: true,
		tint: "#6d8fc4",
		style: "town_hall",
	},
	{
		id: "guard_station",
		name: "Guard Station",
		district: "village",
		institution: "guard_station",
		x: 20,
		z: -16,
		hx: 4.6,
		depth: 6.0,
		height: 7.0,
		hasInterior: true,
		interiorFloor: "int_guard_station",
		landmarkCue: "Iron portcullis and signal brazier",
		fastTravel: true,
		tint: "#66789c",
		style: "guard_station",
	},
	{
		id: "clock_tower",
		name: "The Clock Tower",
		district: "village",
		institution: "clock_tower",
		x: 0,
		z: -24,
		hx: 4.6,
		depth: 6.8,
		height: 22.0,
		hasInterior: true,
		interiorFloor: "int_clock_tower",
		landmarkCue: "Soaring clock face visible across every road",
		fastTravel: true,
		gateId: "tower_door",
		tint: "#f2cc70",
		style: "clock_tower",
	},
	// South Fields (3)
	{
		id: "farmstead",
		name: "Alder Farmstead",
		district: "south_fields",
		x: 42,
		z: 66,
		hx: 4.8,
		depth: 6.2,
		height: 6.8,
		hasInterior: true,
		interiorFloor: "int_farmstead",
		landmarkCue: "Turning windmill blades over golden wheat rows",
		fastTravel: true,
		tint: "#d4b05c",
		style: "farmstead",
	},
	{
		id: "disputed_crossing",
		name: "Disputed Crossing",
		district: "south_fields",
		x: -42,
		z: 42,
		hx: 0,
		depth: 0,
		height: 5.5,
		hasInterior: false,
		landmarkCue: "Twin toll gatehouses astride the western bridge",
		fastTravel: true,
		tint: "#b4744e",
		style: "crossing",
	},
	{
		id: "caravan_camp",
		name: "Caravan Camp",
		district: "south_fields",
		x: 68,
		z: 54,
		hx: 0,
		depth: 0,
		height: 0,
		hasInterior: false,
		landmarkCue: "Striped trade wagons around a field brazier",
		fastTravel: true,
		tint: "#db9750",
		style: "caravan",
	},
	// West Woods (3)
	{
		id: "hermit_cottage",
		name: "Hermit’s Cottage",
		district: "west_woods",
		x: -72,
		z: 16,
		hx: 3.9,
		depth: 5.2,
		height: 4.4,
		hasInterior: true,
		interiorFloor: "int_hermit_cottage",
		landmarkCue: "Moss-thick roof tucked beneath tall pines",
		fastTravel: true,
		tint: "#588b68",
		style: "hermit",
	},
	{
		id: "ruined_watchtower",
		name: "Ruined Watchtower",
		district: "west_woods",
		x: -96,
		z: -24,
		hx: 3.6,
		depth: 5.0,
		height: 11.2,
		hasInterior: false,
		landmarkCue: "Broken spiral spire watching the western ravine",
		fastTravel: true,
		tint: "#6e737b",
		style: "watchtower",
	},
	{
		id: "waterfall_cave",
		name: "Waterfall Cave",
		district: "west_woods",
		x: -104,
		z: 24,
		hx: 4.2,
		depth: 5.0,
		height: 8.5,
		hasInterior: true,
		interiorFloor: "waterfall_cave",
		landmarkCue: "White cascade spilling across a dark cavern mouth",
		fastTravel: true,
		tint: "#4fa8b8",
		style: "waterfall",
	},
	// East Marsh (3)
	{
		id: "cemetery",
		name: "Old Cemetery",
		district: "east_marsh",
		x: 68,
		z: -4,
		hx: 0,
		depth: 0,
		height: 0,
		hasInterior: false,
		landmarkCue: "Iron fence and pale headstones beside the dike",
		fastTravel: true,
		tint: "#7d908b",
		style: "cemetery",
	},
	{
		id: "drowned_shrine",
		name: "Drowned Shrine",
		district: "east_marsh",
		x: 102,
		z: 14,
		hx: 0,
		depth: 0,
		height: 6.4,
		hasInterior: false,
		landmarkCue: "Half-submerged obelisks lit by marsh lanterns",
		fastTravel: true,
		tint: "#47b59e",
		style: "shrine",
	},
	{
		id: "abandoned_settlement",
		name: "Abandoned Settlement",
		district: "east_marsh",
		x: 96,
		z: -34,
		hx: 4.2,
		depth: 5.4,
		height: 4.0,
		hasInterior: false,
		landmarkCue: "Collapsed timber eaves rising out of the reeds",
		fastTravel: true,
		tint: "#6d786b",
		style: "settlement",
	},
	// Northern Foothills (2)
	{
		id: "ruined_observatory",
		name: "Ruined Observatory",
		district: "northern_foothills",
		x: -54,
		z: -74,
		hx: 5.0,
		depth: 6.8,
		height: 11.4,
		hasInterior: true,
		interiorFloor: "int_ruined_observatory",
		landmarkCue: "Cracked brass dome crowning the west ridge",
		fastTravel: true,
		tint: "#c49f5e",
		style: "observatory",
	},
	{
		id: "echo_caverns",
		name: "Echo Caverns",
		district: "northern_foothills",
		x: 56,
		z: -72,
		hx: 4.6,
		depth: 5.2,
		height: 8.8,
		hasInterior: true,
		interiorFloor: "echo_caverns",
		landmarkCue: "Crystal-rimmed archway cut into northern slate",
		fastTravel: true,
		tint: "#6fe0d4",
		style: "caverns",
	},
] as const;

export const LOCATION_BY_ID: Record<LocationId, LocationDef> = Object.fromEntries(
	LOCATIONS.map((l) => [l.id, l]),
) as Record<LocationId, LocationDef>;

export const INSTITUTIONS: InstitutionId[] = [
	"library",
	"workshop",
	"memory_house",
	"guild",
	"market",
	"tavern",
	"guard_station",
	"town_hall",
	"clock_tower",
];

/** Gentle winding river center along Z (flows West -> East across southern & eastern flats). */
export function riverCenterZ(x: number): number {
	return 34 + Math.sin(x * 0.032) * 3.2 + Math.cos(x * 0.075) * 1.1;
}

export const RIVER_HALF_WIDTH = 2.6;

/** Bridges (center X, half-width, optional gateId). Always have clear decks above river water. */
export const BRIDGES: readonly {
	id: string;
	x: number;
	hw: number;
	gateId?: string;
	name: string;
}[] = [
	{ id: "west_ford", x: -74, hw: 2.3, name: "Mossfoot Bridge" },
	{
		id: "disputed_bridge",
		x: -42,
		hw: 2.5,
		gateId: "disputed_crossing",
		name: "Disputed Bridge",
	},
	{ id: "market_bridge", x: 0, hw: 2.7, name: "Lantern Bridge" },
	{ id: "field_bridge", x: 44, hw: 2.3, name: "Millstone Bridge" },
	{ id: "marsh_bridge", x: 76, hw: 2.2, name: "Causeway Bridge" },
];

export function isWater(x: number, z: number): boolean {
	const rc = riverCenterZ(x);
	if (Math.abs(z - rc) < RIVER_HALF_WIDTH) return true;
	// Waterfall pool in West Woods (clear path around south/east edges)
	if (Math.hypot(x + 104, z - 31) < 3.6) return true;
	// Drowned shrine marsh pools (raised causeway crosses z=14)
	if (Math.hypot(x - 102, z - 22) < 3.4) return true;
	if (Math.hypot(x - 110, z - 8) < 3.2) return true;
	if (Math.hypot(x - 90, z - 12) < 2.8) return true;
	return false;
}

export function onBridge(x: number, z: number): { id: string; gateId?: string } | undefined {
	const rc = riverCenterZ(x);
	if (Math.abs(z - rc) > RIVER_HALF_WIDTH + 1.2) return undefined;
	for (const br of BRIDGES) {
		if (Math.abs(x - br.x) <= br.hw) return br;
	}
	return undefined;
}

/** Smooth continuous surface roads & looped trails connecting every destination (at least 2 routes). */
export const ROAD_SEGMENTS: readonly [number, number, number, number, number][] = [
	// [x1, z1, x2, z2, halfWidth]
	// Opening & Village north-south spine (completely clear camp -> bridge -> market -> tower!)
	[0, 62, 0, -22, 2.3],
	[0, 24, 14, 24, 1.6], // Spur to Messenger's Guild front door
	[0, 56, -16, 51, 1.5], // Camp -> Abandoned House dirt track
	[-16, 51, -42, 44, 1.3], // House -> Disputed Crossing shortcut
	// Village streets & loops
	[-28, 14, 28, 14, 1.9], // South lane: Tavern - Market - Workshop
	[-28, 0, 28, 0, 1.9], // Mid lane: Library - Market - Memory House
	[-28, -14, 28, -14, 1.9], // North lane: Town Hall - Clock Tower plaza - Guard Station
	[-28, 14, -28, -18, 1.6], // West inner loop
	[28, 14, 28, -18, 1.6], // East inner loop
	[-28, -18, 28, -18, 1.5], // Tower rear walkway (Archive <-> Guard shortcut)
	[0, 26, 20, 14, 1.4], // Bridge -> Workshop east lane
	[0, 26, -20, 14, 1.4], // Bridge -> Tavern west lane
	// South Fields loop
	[-42, 44, 0, 44, 1.7],
	[0, 44, 44, 44, 1.7],
	[44, 44, 68, 56, 1.6],
	[44, 44, 42, 68, 1.6],
	[42, 68, 68, 56, 1.4],
	[0, 58, 42, 68, 1.4],
	[-42, 44, -74, 44, 1.5],
	[44, 44, 76, 44, 1.5],
	// West Woods loop
	[-74, 44, -74, 18, 1.6],
	[-74, 18, -28, 14, 1.5],
	[-74, 18, -104, 26, 1.5],
	[-74, 18, -96, -22, 1.5],
	[-104, 26, -96, -22, 1.3],
	[-96, -22, -28, -18, 1.4],
	// East Marsh loop
	[76, 44, 76, 14, 1.5],
	[28, 0, 68, 0, 1.6], // Village -> Cemetery boardwalk
	[68, 0, 102, 14, 1.5], // Cemetery -> Drowned Shrine causeway
	[76, 14, 102, 14, 1.4],
	[68, 0, 96, -32, 1.5],
	[102, 14, 96, -32, 1.3],
	[28, -18, 96, -32, 1.4],
	// Northern Foothills switchbacks & ridge loop
	[-28, -18, -54, -72, 1.6],
	[28, -18, 56, -70, 1.6],
	[-54, -72, 0, -68, 1.5], // High northern ridge connecting Observatory <-> Echo Caverns
	[0, -68, 56, -70, 1.5],
	[0, -22, 0, -68, 1.5], // Conditional north pass behind Clock Tower
	[-96, -22, -54, -72, 1.3], // Woods-to-Foothills ridge shortcut
	[96, -32, 56, -70, 1.3], // Marsh-to-Foothills ridge shortcut
];

function distToSegment(
	px: number,
	pz: number,
	x1: number,
	z1: number,
	x2: number,
	z2: number,
): number {
	const dx = x2 - x1;
	const dz = z2 - z1;
	const len2 = dx * dx + dz * dz;
	if (len2 === 0) return Math.hypot(px - x1, pz - z1);
	const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / len2));
	return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

export function onRoad(x: number, z: number): boolean {
	if (Math.hypot(x, z - 4) < 8.5) return true; // Market plaza cobbles
	if (Math.hypot(x, z + 20) < 6.0) return true; // Clock tower forecourt
	if (onBridge(x, z)) return true;
	for (const [x1, z1, x2, z2, hw] of ROAD_SEGMENTS) {
		if (distToSegment(x, z, x1, z1, x2, z2) <= hw) return true;
	}
	return false;
}

/** Shared continuous terrain elevation used by terrain chunks, feet, slopes, camera & collision. */
export function heightAt(x: number, z: number, floorId: FloorId = "surface"): number {
	if (floorId !== "surface") return 0;
	if (onBridge(x, z)) return 0.35;
	// Flat village heart & market plaza for crisp cobblestone streets
	const vDist = Math.max(Math.abs(x) - 30, Math.abs(z - 2) - 27);
	let h = 0;
	// Northern foothills terraced rise (smooth ramp north of z = -34)
	if (z < -34) {
		const north = Math.min(1, (-34 - z) / 48);
		h += north * 3.8;
		// Observatory plateau & Echo Caverns terrace
		const ridge = Math.sin(x * 0.045) * 0.45 * north;
		h += ridge;
	}
	// West Woods gentle rolling ridge
	if (x < -48) {
		const west = Math.min(1, (-48 - x) / 62);
		h += west * 1.15 + Math.sin(z * 0.06) * 0.35 * west;
	}
	// Keep East Marsh low & misty near water
	if (x > 55 && z > -24 && z < 32) {
		h = Math.min(h, 0);
	}
	// Smooth outer mountain rim beyond playable bounds
	const rimX = Math.max(0, Math.abs(x) - (WORLD_MAX_X - 4));
	const rimZ = Math.max(0, Math.abs(z) - (WORLD_MAX_Z - 4));
	const rim = Math.max(rimX, rimZ);
	if (rim > 0) h += rim * 0.65;
	// Flatten roads & village footprint gently so stairs/paths never feel jagged
	if (vDist < 0) h = 0;
	// Flatten building pads right around every location door
	for (const loc of LOCATIONS) {
		if (loc.id === "waterfall_cave" || loc.id === "echo_caverns") continue;
		const d = Math.hypot(x - loc.x, z - (loc.z - loc.depth * 0.3));
		if (d < 8) {
			const base =
				loc.z < -50 ? 3.2 : loc.x < -60 ? 0.6 : 0;
			const t = Math.max(0, Math.min(1, (d - 4.5) / 3.5));
			h = base * (1 - t) + h * t;
		}
	}
	return Math.round(h * 100) / 100;
}

export function districtAt(x: number, z: number): DistrictId {
	if (Math.abs(x) <= 34 && z >= -31 && z <= 28) return "village";
	if (z >= 36 && Math.abs(x) <= 26) return "opening";
	if (z >= 34) return "south_fields";
	if (z < -38) return "northern_foothills";
	if (x < -34) return "west_woods";
	if (x > 34) return "east_marsh";
	return "village";
}

export function zoneLabel(x: number, z: number, floorId: FloorId): string {
	if (floorId !== "surface") {
		if (floorId === "waterfall_cave") return "Waterfall Cave";
		if (floorId === "echo_caverns") return "Echo Caverns";
		const id = floorId.slice(4) as LocationId;
		return LOCATION_BY_ID[id]?.name || "Interior";
	}
	let best: LocationDef | undefined;
	let bestDist = 14;
	for (const loc of LOCATIONS) {
		const d = Math.hypot(x - loc.x, z - loc.z);
		if (d < bestDist) {
			bestDist = d;
			best = loc;
		}
	}
	if (best) return best.name;
	return {
		opening: "The Outskirts",
		village: "Whispering Village",
		south_fields: "South Fields",
		west_woods: "West Woods",
		east_marsh: "East Marsh",
		northern_foothills: "Northern Foothills",
	}[districtAt(x, z)];
}

export function isWalkable(
	x: number,
	z: number,
	floorId: FloorId,
	openGates: readonly string[] = [],
): boolean {
	if (floorId !== "surface") {
		// Matches the 12x12 theater-set interior rooms from regions.ts cleanly.
		return Math.abs(x) <= 5.5 && Math.abs(z) <= 5.4;
	}
	if (
		x < WORLD_MIN_X ||
		x > WORLD_MAX_X ||
		z < WORLD_MIN_Z ||
		z > WORLD_MAX_Z
	)
		return false;
	const br = onBridge(x, z);
	if (isWater(x, z) && !br) return false;
	if (br?.gateId === "disputed_crossing" && !openGates.includes("disputed_crossing")) {
		// Conditional crossing: blocks middle of bridge unless permit/seal opened;
		// players can detour east or west via Lantern Bridge or Mossfoot Bridge!
		if (Math.abs(z - riverCenterZ(x)) < 1.2) return false;
	}
	// Small campfire stone ring collision so traveler stands beside fire, never inside flame
	if (Math.hypot(x, z - 55.5) < 1.1) return false;
	// Check building footprints (doors face +Z south at loc.z)
	for (const loc of LOCATIONS) {
		if (loc.hx <= 0 || loc.depth <= 0) continue;
		if (
			Math.abs(x - loc.x) < loc.hx &&
			z < loc.z - 0.15 &&
			z > loc.z - loc.depth
		)
			return false;
	}
	// Village outer curtain wall gaps keep multiple real approaches (south bridge, west lane, east lane, north pass)
	// North wall segments flanking the Clock Tower approach (conditional side archive passage at x=-10..-14)
	if (Math.abs(z + 21) < 0.7 && Math.abs(x) > 4.8 && Math.abs(x) < 15) {
		const archivePassage = openGates.includes("archive_passage") && x < -9.5 && x > -13.5;
		if (!archivePassage) return false;
	}
	return true;
}

/** Check whether a player near (x, z, floorId) is at an enterable door or cave mouth. */
export function doorAt(
	x: number,
	z: number,
	floorId: FloorId,
): LocationDef | undefined {
	if (floorId !== "surface") {
		// Exit threshold sits on the south glowing waygate disc at (0, 5.0).
		if (Math.hypot(x, z - 5.0) < 2.2) {
			const locId =
				floorId === "waterfall_cave" || floorId === "echo_caverns"
					? floorId
					: (floorId.slice(4) as LocationId);
			return LOCATION_BY_ID[locId];
		}
		return undefined;
	}
	for (const loc of LOCATIONS) {
		if (!loc.hasInterior || !loc.interiorFloor) continue;
		if (z >= loc.z - 0.4 && Math.hypot(x - loc.x, z - (loc.z + 0.9)) < 2.9) {
			return loc;
		}
	}
	return undefined;
}

export function chunkKeysAround(x: number, z: number, radius = 2): Set<string> {
	const cx = Math.floor(x / CHUNK_SIZE);
	const cz = Math.floor(z / CHUNK_SIZE);
	const out = new Set<string>();
	for (let i = cx - radius; i <= cx + radius; i++) {
		for (let j = cz - radius; j <= cz + radius; j++) out.add(`${i},${j}`);
	}
	return out;
}

/** Measure exact reachable outdoor area by flood fill from spawn with normal access unlocked. */
export function measureReachableArea(spacing = 2): {
	cells: number;
	area: number;
} {
	const startX = 0;
	const startZ = 58;
	const allGates = ["disputed_crossing", "archive_passage", "tower_door"];
	const seen = new Set<string>();
	const q: [number, number][] = [[startX, startZ]];
	seen.add(`${startX},${startZ}`);
	let cells = 0;
	while (q.length) {
		const [x, z] = q.pop() as [number, number];
		cells++;
		for (const [dx, dz] of [
			[spacing, 0],
			[-spacing, 0],
			[0, spacing],
			[0, -spacing],
		]) {
			const nx = x + dx;
			const nz = z + dz;
			const k = `${nx},${nz}`;
			if (seen.has(k)) continue;
			if (!isWalkable(nx, nz, "surface", allGates)) continue;
			seen.add(k);
			q.push([nx, nz]);
		}
	}
	return { cells, area: cells * spacing * spacing };
}

/** Project world coords to normalized [0..1] map coordinates. */
export function projectWorld(x: number, z: number): { u: number; v: number } {
	return {
		u: (x - WORLD_MIN_X) / (WORLD_MAX_X - WORLD_MIN_X),
		v: (z - WORLD_MIN_Z) / (WORLD_MAX_Z - WORLD_MIN_Z),
	};
}
