import type { NpcId, WorldSlotV2 } from "./rf_types.ts";
import { specialists, specialist } from "./rf_specialists.ts";
import { NPC_BY_ID } from "./rf_catalog.ts";

export const houses = [
	["Royal Guard", "bram", "ash"],
	["Merchant Guild", "vex", "sable"],
	["Royal Archive", "elowen", "iris"],
	["Messenger Guild", "vale", "cedric"],
	["Workshop", "seraph", "flint"],
	["Treasury", "maren", "nyra"],
	["Royal Council", "architect", "aldric"],
] as const;
export const wildcards = ["tomas", "lina", "rowan", "isolde"] as const;
// Role, trusted source, distrusted source, person told in confidence, private motive.
export const ties: Record<NpcId, [string, NpcId, NpcId, NpcId, string]> = {
	bram: [
		"Watch Captain",
		"vale",
		"vex",
		"isolde",
		"A public reprimand would end his career.",
	],
	ash: [
		"Gate Sentry",
		"vex",
		"aldric",
		"bram",
		"Owes Vex three months of wages.",
	],
	vex: [
		"Guildmaster",
		"nyra",
		"seraph",
		"sable",
		"Fears a second tax on incoming silver.",
	],
	sable: [
		"Caravan Quartermaster",
		"flint",
		"bram",
		"vex",
		"Uses Flint’s scales to certify every load.",
	],
	elowen: [
		"Chief Archivist",
		"aldric",
		"vale",
		"isolde",
		"Dreads a public correction to the royal index.",
	],
	iris: [
		"Junior Scribe",
		"cedric",
		"maren",
		"elowen",
		"Copies sealed deliveries without reading them.",
	],
	vale: [
		"Dispatch Master",
		"elowen",
		"bram",
		"aldric",
		"Only trusts addresses from the royal index.",
	],
	cedric: [
		"Nervous Courier",
		"ash",
		"nyra",
		"vale",
		"Will do anything to avoid a late delivery.",
	],
	seraph: [
		"Master Artificer",
		"sable",
		"vex",
		"bram",
		"Shares a single press with the caravan.",
	],
	flint: [
		"Apprentice Smith",
		"tomas",
		"vale",
		"sable",
		"Leaves the forge key at the inn after supper.",
	],
	maren: [
		"High Treasurer",
		"elowen",
		"bram",
		"isolde",
		"Needs the archive to back every payment.",
	],
	nyra: [
		"Tax Clerk",
		"vex",
		"iris",
		"maren",
		"Cannot reconcile the market tax alone.",
	],
	architect: [
		"Lord Chancellor",
		"aldric",
		"vale",
		"elowen",
		"Never reads clauses approved by a quorum.",
	],
	aldric: [
		"Council Secretary",
		"elowen",
		"ash",
		"architect",
		"Copies the archive’s phrasing into law.",
	],
	tomas: [
		"Innkeeper",
		"nyra",
		"isolde",
		"flint",
		"Trades news to protect his regulars.",
	],
	lina: [
		"Street Healer",
		"cedric",
		"maren",
		"nyra",
		"Protects patients who cannot pay.",
	],
	rowan: [
		"Cave Hermit",
		"lina",
		"elowen",
		"ash",
		"Hates paper titles. Trusts the healer alone.",
	],
	isolde: [
		"Royal Auditor",
		"iris",
		"aldric",
		"bram",
		"Needs a second source before accusing anyone.",
	],
};
export const nameOf = (id: NpcId) => NPC_BY_ID[id].name;
export const loyal = (s: WorldSlotV2, id: NpcId) =>
	s.actors[id].knownFacts.includes("sworn_to_player");
export const seats = (s: WorldSlotV2) =>
	houses.filter(([, chief, operator]) => loyal(s, chief) && loyal(s, operator));
export const quorum = (s: WorldSlotV2) =>
	seats(s).filter(([, chief]) => chief !== "architect").length;
export const rank = (s: WorldSlotV2) =>
	s.trial?.reign
		? 5
		: quorum(s) >= 4
			? 4
			: quorum(s) >= 2
				? 3
				: quorum(s)
					? 2
					: 1;
export const titles = [
	"",
	"Outsider",
	"Broker",
	"Manipulator",
	"Shadow Official",
	"Sovereign",
];
export const canRide = (s: WorldSlotV2) =>
	loyal(s, "lina") ||
	loyal(s, "vale") ||
	!!s.trial?.court?.street?.flags.includes("paid_ride");
export const clause = (s: WorldSlotV2) =>
	s.actors.aldric.knownFacts.includes("agenda_clause");
export const admitted = (s: WorldSlotV2) =>
	loyal(s, "architect") || (clause(s) && quorum(s) >= 3 && loyal(s, "aldric"));
export type Court = {
	economy?: import("../campaign/ledger.ts").Economy;
	street?: Street;
	sequence?: number;
	tariff?: { due: number; result?: "kept" | "repealed" };
	news: {
		root?: string;
		from: NpcId;
		to: NpcId;
		due: number;
		kind: "warning" | "rumor";
		hop: number;
	}[];
	inquiry?: { target: NpcId; due: number; witness: NpcId };
	journal: string[];
	funds: number;
};
export const validEvent = (v: unknown) =>
	typeof v === "string" && /^v1-[0-9]{1,16}$/.test(v);
export function validCourt(c: Court) {
	const id = (n: NpcId) => typeof n === "string" && Object.hasOwn(ties, n);
	return (
		!!c &&
		(c.street === undefined || validStreet(c.street)) &&
		(c.sequence === undefined ||
			(Number.isSafeInteger(c.sequence) &&
				c.sequence >= 0 &&
				c.sequence < Number.MAX_SAFE_INTEGER)) &&
		(c.tariff === undefined ||
			(!!c.tariff &&
				Number.isFinite(c.tariff.due) &&
				(c.tariff.result === undefined ||
					["kept", "repealed"].includes(c.tariff.result)))) &&
		Array.isArray(c.news) &&
		c.news.length <= 12 &&
		c.news.every(
			(n) =>
				n &&
				id(n.from) &&
				(n.root === undefined || validEvent(n.root)) &&
				id(n.to) &&
				Number.isFinite(n.due) &&
				["warning", "rumor"].includes(n.kind) &&
				[0, 1].includes(n.hop),
		) &&
		Array.isArray(c.journal) &&
		c.journal.length <= 8 &&
		c.journal.every((x) => typeof x === "string" && x.length <= 500) &&
		Number.isSafeInteger(c.funds) &&
		c.funds >= 0 &&
		c.funds <= 60 &&
		(!c.inquiry ||
			(houses.some(
				([, chief]) => chief === c.inquiry?.target && chief !== "architect",
			) &&
				id(c.inquiry.witness) &&
				Number.isFinite(c.inquiry.due)))
	);
}
export function forgeLead(s: WorldSlotV2) {
	const knows = (fact: string) => s.actors.flint.knownFacts.includes(fact);
	if (knows("tab_paid"))
		return "Flint’s tab is settled. His order carries your name.";
	if (knows("key_threat")) return "Flint remembers your threat.";
	if (knows("inn_secret") && !loyal(s, "flint"))
		return "Flint left his key with Tomas. Offer to pay his tab or threaten to tell Seraph.";
	return "";
}

export const shortages = ["grain", "silver", "lamp oil"] as const;
export const patrons = ["tomas", "lina", "sable"] as const;
export const danger = [
	"Unknown",
	"Questioned",
	"Watched",
	"Wanted",
	"Hunted",
	"Detained",
];
export const laws = {
	toll: "Abolish guild fees",
	permit: "Open Treasury and Archive passage",
	orders: "Delegate royal orders to Aldric",
};
export type Law = keyof typeof laws;
export type Street = {
	version: 1;
	seed: number;
	exposure: number;
	cause: string;
	hidden: number;
	shift: number;
	chaseAt?: number;
	flags: string[];
	promise?: { id: NpcId; due: number };
	cell?: { due: number; coins: number; items?: string[] };
	law?: Law;
	previous?: Law;
	vote?: { law: Law; due: number };
	hold: number;
};
export function validStreet(v: Street) {
	const legal = (k?: Law) => k === undefined || Object.hasOwn(laws, k);
	return (
		!!v &&
		v.version === 1 &&
		v.seed >= 0 &&
		v.seed <= 2000000000 &&
		[v.seed, v.exposure, v.shift].every(Number.isSafeInteger) &&
		v.exposure >= 0 &&
		v.exposure <= 5 &&
		typeof v.cause === "string" &&
		v.cause.length <= 200 &&
		Number.isFinite(v.hidden) &&
		Number.isFinite(v.hold) &&
		(v.chaseAt === undefined || Number.isFinite(v.chaseAt)) &&
		Array.isArray(v.flags) &&
		v.flags.length <= 128 &&
		v.flags.every((k) => typeof k === "string" && /^[a-z_]{1,50}$/.test(k)) &&
		(v.promise === undefined ||
			(!!v.promise &&
				typeof v.promise.id === "string" &&
				Object.hasOwn(ties, v.promise.id) &&
				Number.isFinite(v.promise.due))) &&
		(v.cell === undefined
			? v.exposure !== 5
			: !!v.cell &&
				v.exposure === 5 &&
				Number.isFinite(v.cell.due) &&
				(v.cell.items === undefined ||
					(Array.isArray(v.cell.items) &&
						v.cell.items.every((i) => typeof i === "string"))) &&
				Number.isSafeInteger(v.cell.coins) &&
				v.cell.coins >= 0) &&
		legal(v.law) &&
		legal(v.previous) &&
		(v.vote === undefined ||
			(!!v.vote &&
				typeof v.vote.law === "string" &&
				Object.hasOwn(laws, v.vote.law) &&
				Number.isFinite(v.vote.due)))
	);
}
export function authority(s: WorldSlotV2) {
	const f = s.trial?.court?.street?.flags ?? [];
	return f.includes("root")
		? "ROOT"
		: s.trial?.reign === "throne"
			? "Administrator"
			: quorum(s) >= 4
				? "Shadow Official"
				: quorum(s) > 0
					? "Social Engineer"
					: f.includes("admitted") || loyal(s, "bram")
						? "Impersonator"
						: "Unauthorized Human";
}

// Only compact progress is saved. Objectives and prices come from this catalogue.
type Posting = {
	worker?: string;
	title: string;
	patron: NpcId;
	pay: number;
	seconds: number;
	reason: string;
	steps: [string, string][];
};
export const postings: Record<string, Posting> = {
	dispatch: {
		title: "The last dispatch",
		patron: "vale",
		pay: 5,
		seconds: 100,
		reason: "The watch needs its orders before the next shift.",
		steps: [
			["guild_roll", "Collect orders at the Messenger’s Guild roll"],
			["guard_log", "File orders at the Guard Station register"],
		],
	},
	wages: {
		title: "Unpaid watch",
		patron: "nyra",
		pay: 7,
		seconds: 150,
		reason: "Wages are overdue. Find the oldest unpaid account.",
		steps: [
			["guard_log", "Copy arrears at the Guard Station register"],
			["hall_charter", "Release back pay at the Town Hall charter"],
		],
	},
	hunt: {
		title: "The tusked thief",
		patron: "rowan",
		pay: 8,
		seconds: 240,
		reason: "Boars are stripping the fields. Save the next harvest.",
		steps: [
			["hermit_note", "Trace the herd on the map in Hermit’s Cottage"],
			["farm_ledger", "Set a snare by the Alder Farmstead tally"],
			["market_board", "Claim the boar bounty at Village Market"],
		],
	},
	bounty: {
		title: "The false courier",
		patron: "bram",
		pay: 8,
		seconds: 180,
		reason: "Two couriers carry the same seal. Prove which stamp was copied.",
		steps: [
			["guild_roll", "Lift a seal print from the Messenger’s Guild roll"],
			[
				"workshop_press",
				"Match the counterfeit at the Gearwright Workshop press",
			],
			["guard_log", "Turn in the proof at the Guard Station register"],
		],
	},
	grain: {
		title: "Bread before dawn",
		patron: "sable",
		pay: 10,
		seconds: 140,
		reason: "Grain is scarce. Bring the reserve cart to market.",
		steps: [
			["farm_ledger", "Sign out grain at the Alder Farmstead tally"],
			["market_board", "Deliver the reserve cart to the Village Market board"],
		],
	},
	robbery: {
		title: "The payroll robbery",
		patron: "vex",
		pay: 13,
		seconds: 165,
		reason:
			"The guild wants the payroll chest. Theft raises exposure and leaves a witness.",
		steps: [
			[
				"workshop_press",
				"Copy the payroll key at the Gearwright Workshop press",
			],
			["hall_charter", "Steal the chest beside the Town Hall charter"],
			["vex", "Fence the chest with Vex"],
		],
	},
	tax: {
		title: "The missing levy",
		patron: "maren",
		pay: 9,
		seconds: 180,
		reason:
			"The vault is running low. Recover the tax receipts. Vex will pay double to burn them if he has the cash.",
		steps: [
			["guild_roll", "Recover receipts at the Messenger’s Guild roll"],
			[
				"hall_charter",
				"File receipts at the Town Hall charter or sell to Vex for double at risk of audit",
			],
		],
	},
};
// Keep public board jobs separate from the specialists' private commissions.
export const commissions = { ...postings };
for (const person of specialists) {
	person.jobs.forEach(([title, reason, pay, ...steps], index) => {
		if (steps.at(-1)?.[0] !== person.id)
			steps.push([person.id, `Report to ${person.name} · ${person.home}`]);
		commissions[person.id + index] = {
			worker: person.id,
			patron: person.sponsor,
			title,
			reason,
			pay,
			steps,
			seconds: pay >= 10 ? 240 : 180,
		};
	});
}
export const issuer = (job: Posting) =>
	job.worker ? specialist(job.worker)?.name : nameOf(job.patron);
export const freightStops = {
 tally:["farm_ledger","Inspect the harvest tally"],
 axle:["grain_axle","Inspect the broken axle"],
 load:["grain_load","Pick up the reserve sacks"],
 carry:["grain_axle","Carry the grain to the repaired cart"],
 check:["grain_check","Take the cart to the road seal"],
 deliver:["market_board","Unload at the market board"]
} as const;
export type Freight = {stage:keyof typeof freightStops; fix?:"repair"|"rent"|"favor"; route?:"honest"|"divert"|"relief"};
export type Contract = {
 freight?:Freight;
	battle?: Skirmish;
	bonus?: number;
	key: string;
	fast: boolean;
	due: number;
	step: number;
};
export const fee = (a: Contract) =>
	commissions[a.key].pay + (a.fast ? 3 : 0) + (a.bonus ?? 0);

// A wrong answer costs time, so the trail must stay stable as the clock changes.
export function trail(a: Contract, seed: number) {
	if (a.step === 1 && a.key.startsWith("finn")) {
		const answer = Math.abs(seed + Math.floor(a.due / 20)) % 2;
		return {
			answer,
			hint: answer
				? "Fresh tracks lead uphill. The creek bed is frozen."
				: "Wet prints by the creek. The ridge is untouched.",
			options: ["Check the creek", "Check the ridge"],
		};
	}
	if (a.step !== 1 || (a.key !== "hunt" && a.key !== "bounty")) return;
	const hunt = a.key === "hunt";
	const answer = Math.abs(seed + Math.floor(a.due / 20)) % 2;
	const clues = hunt
		? [
				"Fresh mud on the reeds. The orchard prints are dry.",
				"Crushed apples still drip. The river prints are dry.",
			]
		: [
				"The wax bears two cuts. The crown die has one tooth, the stag two.",
				"A single cut in the wax. The crown die has one tooth, the stag two.",
			];
	return {
		answer,
		hint: clues[answer],
		options: hunt
			? ["Snare the river path", "Snare the orchard path"]
			: ["Seize the stag die", "Seize the crown die"],
	};
}

export type Skirmish = {
	distance: number;
	hp: number;
	guard: number;
	turn: number;
	hitAt?: number;
	lastHit?: number;
	move?: number;
	started?: number;
	contact?: number;
};
export const recovery = [0.69, 0.86, 1.08];
export function foe(key: string) {
	switch (key) {
		case "hunt":
			return "Wild boar";
		case "finn0":
			return "Grey wolf";
		case "finn1":
			return "Pack leader";
		case "dorian0":
			return "Road brigand";
		case "dorian1":
			return "Deserter";
		default:
			return "";
	}
}
export function fight(s: WorldSlotV2) {
	if (s.floorId !== "surface" || s.trial?.court?.street?.cell) return;
	return s.trial?.court?.economy?.active?.find(
		(a) => a.battle?.hp && a.battle.distance >= 5,
	);
}
export function intent(a: Contract) {
	const phase = ((a.battle?.turn ?? 0) + (a.key.endsWith("1") ? 2 : 0)) % 4;
	return (a.key.startsWith("dorian") ? [1, 2, 1, 1] : [2, 1, 1, 2])[phase];
}
export function taskText(a: Contract) {
 if(a.freight)return freightStops[a.freight.stage][1];
	const b = a.battle;
	if (b?.hp)
		return b.distance >= 5
			? `Face the ${foe(a.key)} · 1 Strike, 2 Block, 3 Dodge`
			: `Walk ${Math.ceil(5 - b.distance)} m outdoors · ${a.key.startsWith("dorian") ? "Guard the wagon" : `Track the ${foe(a.key)}`}`;
	return commissions[a.key].steps[a.step][1];
}
