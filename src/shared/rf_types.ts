// Shared types and stable identifiers for ROOTFALL · Seize the Kingdom.

export type DistrictId =
	| "opening"
	| "village"
	| "south_fields"
	| "west_woods"
	| "east_marsh"
	| "northern_foothills";

export type InstitutionId =
	| "library"
	| "workshop"
	| "memory_house"
	| "guild"
	| "market"
	| "tavern"
	| "guard_station"
	| "town_hall"
	| "clock_tower";

export type LocationId =
	| InstitutionId
	| "roadside_camp"
	| "abandoned_house"
	| "farmstead"
	| "disputed_crossing"
	| "caravan_camp"
	| "hermit_cottage"
	| "ruined_watchtower"
	| "waterfall_cave"
	| "cemetery"
	| "drowned_shrine"
	| "abandoned_settlement"
	| "ruined_observatory"
	| "echo_caverns";

export type FloorId =
	| "surface"
	| "waterfall_cave"
	| "echo_caverns"
	| `int_${Exclude<LocationId, "roadside_camp" | "waterfall_cave" | "echo_caverns" | "disputed_crossing" | "caravan_camp" | "cemetery" | "drowned_shrine" | "abandoned_settlement">}`;

export type NpcId =
	| "elowen"
	| "tomas"
	| "maren"
	| "bram"
	| "seraph"
	| "vex"
	| "cedric"
	| "aldric"
	| "architect"
	| "lina"
	| "iris"
	| "flint"
	| "nyra"
	| "sable"
	| "rowan"
	| "ash"
	| "vale"
	| "isolde";

/** The four spying tools. Stable IDs are kept for key bindings. */
export type ToolAbility =
	| "true_sight"
	| "knowledge_lens"
	| "whisperglass"
	| "memory_lantern";

export type GraphicsPreset = "low" | "medium" | "high" | "ultra";
export type GraphicsMode = "auto" | GraphicsPreset;

export type ActorState = {
	id: NpcId;
	x: number;
	z: number;
	floorId: FloorId;
	goal: string;
	activity: string;
	knownFacts: string[];
	trust: number;
	suspicion: number;
	mood: "warm" | "watchful" | "guarded" | "troubled";
	memories: { eventId?:string; root?:string; importance?:number; confidence?:number; decision?:string; at: number; source: string; text: string; reliable: boolean }[];
	history: string[];
};

export type MapMarker = {
	id: string;
	x: number;
	z: number;
	label: string;
	note: string;
	color: string;
};

export type TravelerAppearanceId =
	| "oxblood_wayfarer"
	| "moss_ranger"
	| "slate_scholar"
	| "amber_bearer";

export type WorldSlotV2 = {
	trial?: import("../campaign/crossing.ts").Trial;
	campaign: "rootfall-kingdom";
	schemaVersion: 3;
	generatorVersion: 1;
	seed: number;
	slotId: number;
	sandbox: boolean;
	rev: number;
	simTime: number;
	lastTickMs: number;
	clockHour: number;
	weather: "clear" | "mist" | "rain" | "wind";
	x: number;
	z: number;
	y: number;
	floorId: FloorId;
	returnPortal?: { x: number; z: number; floorId: FloorId };
	travelerName: string;
	appearanceId: TravelerAppearanceId;
	introSeen: boolean;
	lead: string;
	discoveredLocations: LocationId[];
	exploredChunks: string[];
	items: string[];
	coins: number;
	gatesOpen: string[];
	crossingOpen: boolean;
	archivePassageOpen: boolean;
	towerDoorOpen: boolean;
	actors: Record<NpcId, ActorState>;
	mapMarkers: MapMarker[];
	mapNotes: string[];
	/** Public-facing sound caption for audio clues. */
	lastSoundCue: string;
};

export type ActionReplyV2 = {
	inspection?: "obey" | "ignore" | "report";
	s: WorldSlotV2;
	active: number;
	line: string;
	title?: string;
	role?: string;
	choices?: { id: string; label: string; hint?: string }[];
	soundCue?: string;
	conflict?: boolean;
	hasV2Saves?: boolean;
	/** A new technique the player just learned about. */
	lesson?: string;
	slots?: {
		id: number;
		empty: boolean;
		discovered: number;
		kingdom: boolean;
		sworn: number;
		sandbox: boolean;
		rev: number;
	}[];
};
