// Shared shapes for autonomous agent minds, posted notices and personalities.
// Behaviour lives in src/campaign/minds.ts. This file is browser safe.

import type { FloorId, LocationId, NpcId } from "./rf_types.ts";
import { walkAlong, type Pt } from "./rf_roads.ts";
import type { TechniqueId } from "./rf_hacks.ts";
import { techniqueIds } from "./rf_hacks.ts";

export const GOALS = [
	"post",
	"errand",
	"read",
	"obey",
	"investigate",
	"report",
	"search",
] as const;
export type GoalKind = (typeof GOALS)[number];

export type Mind = {
	goal: GoalKind;
	/** Place, prop, agent or notice the goal refers to. */
	target: string;
	/** Short first-person reason shown by the spying tools. */
	thought: string;
	until: number;
	next: number;
	path: Pt[];
	dest?: { floor: FloorId; x: number; z: number };
	heading: number;
	/** 0 calm · 1 uneasy · 2 suspicious · 3 hunting the human. */
	alert: number;
	seen?: { x: number; z: number; at: number };
	/** A crime this agent witnessed and is walking to report. */
	carry?: { act: string; to: NpcId; at: number };
	/** Techniques this agent has learned to resist. */
	guards: TechniqueId[];
	stuck: number;
	/** Pending optional model decision about a notice. */
	ask?: { note: string; due: number };
};

export type Note = {
	id: string;
	board: string;
	text: string;
	sealed: boolean;
	posted: number;
	read: NpcId[];
	outcome: string;
};

export const SPEED = { walk: 2.6, hurry: 4.4 } as const;

/** Notice spots. Readers walk over, read and decide. */
export const BOARDS: Record<
	string,
	{ label: string; floorId: FloorId; x: number; z: number; readers: NpcId[] }
> = {
	crossing_notice: {
		label: "Watch duty board",
		floorId: "surface",
		x: -45.5,
		z: 39.5,
		readers: ["bram", "ash", "cedric", "aldric", "isolde"],
	},
	market_board: {
		label: "Market notice board",
		floorId: "surface",
		x: 4.8,
		z: 6.5,
		readers: ["vex", "sable", "nyra", "tomas", "lina", "flint"],
	},
	guild_roll: {
		label: "Dispatch roll",
		floorId: "int_guild",
		x: -3.2,
		z: -2,
		readers: ["vale", "cedric", "lina", "iris"],
	},
	guard_log: {
		label: "Watch register",
		floorId: "int_guard_station",
		x: -3.2,
		z: -2.2,
		readers: ["bram", "ash"],
	},
	hall_charter: {
		label: "Council notices",
		floorId: "int_town_hall",
		x: 3.2,
		z: -2.2,
		readers: ["aldric", "isolde", "elowen", "architect", "maren"],
	},
	tavern_board: {
		label: "Tavern slate",
		floorId: "int_tavern",
		x: 3.4,
		z: -3,
		readers: ["tomas", "nyra", "flint", "rowan", "seraph"],
	},
};

/**
 * How each agent weighs written orders and spoken tricks.
 * gullible: base willingness. defers: whose name they obey.
 * checksSeal: refuses unsealed orders that claim a seal.
 */
export const PERSONA: Record<
	NpcId,
	{ gullible: number; defers: NpcId[]; checksSeal: boolean; urgent?: boolean; hatesTitles?: boolean }
> = {
	bram: { gullible: 1, defers: ["isolde", "architect", "aldric"], checksSeal: true },
	ash: { gullible: 2, defers: ["bram", "vex"], checksSeal: false },
	cedric: { gullible: 2, defers: ["vale", "ash"], checksSeal: false, urgent: true },
	aldric: { gullible: 1, defers: ["elowen", "architect"], checksSeal: true },
	vex: { gullible: 0, defers: ["nyra"], checksSeal: true },
	sable: { gullible: 1, defers: ["flint", "vex"], checksSeal: false },
	elowen: { gullible: 0, defers: ["aldric"], checksSeal: true },
	iris: { gullible: 2, defers: ["cedric", "elowen"], checksSeal: false },
	vale: { gullible: 1, defers: ["elowen"], checksSeal: true },
	seraph: { gullible: 1, defers: ["sable"], checksSeal: false },
	flint: { gullible: 2, defers: ["tomas", "seraph"], checksSeal: false, urgent: true },
	maren: { gullible: 0, defers: ["elowen"], checksSeal: true },
	nyra: { gullible: 1, defers: ["vex", "maren"], checksSeal: false },
	architect: { gullible: 0, defers: ["aldric"], checksSeal: true },
	tomas: { gullible: 1, defers: ["nyra"], checksSeal: false },
	lina: { gullible: 1, defers: ["cedric"], checksSeal: false },
	rowan: { gullible: 0, defers: ["lina"], checksSeal: false, hatesTitles: true },
	isolde: { gullible: -1, defers: [], checksSeal: true },
};

/** Spoken places in orders, earliest mention wins. */
export const PLACES: [LocationId, RegExp][] = [
	["market", /\b(market|square|well|stalls?)\b/],
	["tavern", /\b(tavern|inn|broken lantern)\b/],
	["guard_station", /\b(guard station|barracks|watch ?house)\b/],
	["town_hall", /\b(town hall|hall)\b/],
	["library", /\b(archive|library)\b/],
	["workshop", /\b(workshop|forge|smithy)\b/],
	["memory_house", /\b(memory house|treasury|vault)\b/],
	["guild", /\b(guild|dispatch office)\b/],
	["clock_tower", /\b(clock tower|tower|north gate)\b/],
	["farmstead", /\b(farm|farmstead|alder)\b/],
	["caravan_camp", /\b(caravan|camp)\b/],
	["cemetery", /\b(cemetery|graveyard|graves)\b/],
	["hermit_cottage", /\b(hermit|cottage)\b/],
	["disputed_crossing", /\b(crossing|bridge)\b/],
	["drowned_shrine", /\b(shrine|marsh)\b/],
	["ruined_watchtower", /\b(watchtower|ridge)\b/],
];

export function validMinds(v: unknown) {
	if (!v || typeof v !== "object") return false;
	const pt = (p: unknown) =>
		Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
	return Object.entries(v as Record<string, Mind>).every(
		([id, m]) =>
			Object.hasOwn(PERSONA, id) &&
			!!m &&
			GOALS.includes(m.goal) &&
			typeof m.target === "string" &&
			m.target.length <= 40 &&
			typeof m.thought === "string" &&
			m.thought.length <= 200 &&
			[m.until, m.next, m.heading, m.stuck].every(Number.isFinite) &&
			Number.isInteger(m.alert) &&
			m.alert >= 0 &&
			m.alert <= 3 &&
			Array.isArray(m.path) &&
			m.path.length <= 96 &&
			m.path.every(pt) &&
			(m.dest === undefined ||
				(typeof m.dest.floor === "string" &&
					Number.isFinite(m.dest.x) &&
					Number.isFinite(m.dest.z))) &&
			(m.seen === undefined ||
				[m.seen.x, m.seen.z, m.seen.at].every(Number.isFinite)) &&
			(m.carry === undefined ||
				(typeof m.carry.act === "string" &&
					m.carry.act.length <= 40 &&
					Object.hasOwn(PERSONA, m.carry.to) &&
					Number.isFinite(m.carry.at))) &&
			Array.isArray(m.guards) &&
			m.guards.length <= techniqueIds.length &&
			m.guards.every((g) => techniqueIds.includes(g)) &&
			(m.ask === undefined ||
				(typeof m.ask.note === "string" && Number.isFinite(m.ask.due))),
	);
}

export function validNotes(v: unknown) {
	return (
		Array.isArray(v) &&
		v.length <= 12 &&
		v.every(
			(n: Note) =>
				!!n &&
				typeof n.id === "string" &&
				/^n[0-9]{1,8}$/.test(n.id) &&
				Object.hasOwn(BOARDS, n.board) &&
				typeof n.text === "string" &&
				n.text.length <= 160 &&
				typeof n.sealed === "boolean" &&
				Number.isFinite(n.posted) &&
				Array.isArray(n.read) &&
				n.read.every((r) => Object.hasOwn(PERSONA, r)) &&
				typeof n.outcome === "string" &&
				n.outcome.length <= 200,
		)
	);
}

/** Client-side prediction between simulation ticks. Same rule as the worker. */
export function predict(
	a: { x: number; z: number; floorId: FloorId },
	m: Mind | undefined,
	seconds: number,
) {
	if (!m?.path.length || a.floorId !== "surface" || seconds <= 0)
		return { x: a.x, z: a.z };
	const speed = m.goal === "search" || m.goal === "report" ? SPEED.hurry : SPEED.walk;
	const p = walkAlong(a.x, a.z, m.path, speed * Math.min(1.5, seconds));
	return { x: p.x, z: p.z };
}
