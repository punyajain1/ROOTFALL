// Isolated SQLite save namespace for ROOTFALL v2 (`saves_v2`).
// Original legacy `saves` table is NEVER modified, imported, or deleted.
// Provider budget table `inference` stays shared and independent of campaign resets.

import type { DatabaseSync } from "node:sqlite";
import {
	ENCOUNTER_DEFS,
	INSTITUTION_DEFS,
	NPC_DEFS,
	QUEST_DEFS,
	STARTER_AVAILABLE_QUESTS,
} from "../shared/rf_catalog.ts";
import { scheduledActorPose } from "../shared/rf_npc_sim.ts";
import type {
	ActorState,
	EncounterState,
	InstitutionId,
	InvestigationId,
	InvestigationState,
	NpcId,
	QuestState,
	StartingKnackId,
	TravelerAppearanceId,
	WorldSlotV2,
} from "../shared/rf_types.ts";

export const CAMPAIGN_ID = "rootfall-v2";
export const SCHEMA_VERSION = 2;
export const GENERATOR_VERSION = 1;

export type SaveBookV2 = {
	campaign: typeof CAMPAIGN_ID;
	schemaVersion: typeof SCHEMA_VERSION;
	active: number;
	slots: (WorldSlotV2 | null)[];
	checkpoints: (WorldSlotV2 | null)[];
};

export function initStoreV2(db: DatabaseSync): void {
	db.exec("CREATE TABLE IF NOT EXISTS saves_v2(id TEXT PRIMARY KEY, data TEXT)");
}

/** Read-only check: true if the original legacy `saves` table has any saved row. */
export function hasLegacySaves(db: DatabaseSync): boolean {
	try {
		const tbl = db
			.prepare(
				"SELECT name FROM sqlite_master WHERE type='table' AND name='saves'",
			)
			.get();
		if (!tbl) return false;
		const row = db.prepare("SELECT COUNT(*) as n FROM saves").get() as
			| { n: number }
			| undefined;
		return Number(row?.n || 0) > 0;
	} catch {
		return false;
	}
}

function freshActors(simTime: number): Record<NpcId, ActorState> {
	const out = {} as Record<NpcId, ActorState>;
	for (const def of NPC_DEFS) {
		const pose = scheduledActorPose(def.id, simTime);
		const isSurface = def.floorId === "surface";
		out[def.id] = {
			id: def.id,
			x: isSurface ? pose.x : def.homeX,
			z: isSurface ? pose.z : def.homeZ,
			floorId: def.floorId,
			goal: def.objective,
			activity: pose.label,
			knownFacts: [...def.knowledgeSources],
			trust: 0,
			suspicion: 0,
			mood: "watchful",
			memories: [],
			history: [],
			warned: false,
		};
	}
	return out;
}

function freshInvestigations(): Record<InvestigationId, InvestigationState> {
	return {
		two_cups: { id: "two_cups", status: "active", notes: ["Two cups are still warm beside the cold ashes."] },
		borrowed_voice: { id: "borrowed_voice", status: "open", notes: [] },
		unpaid_caravan: { id: "unpaid_caravan", status: "open", notes: [] },
		two_seals: { id: "two_seals", status: "open", notes: [] },
		thirteenth_toll: { id: "thirteenth_toll", status: "open", notes: [] },
	};
}

function freshQuests(): Record<string, QuestState> {
	const out: Record<string, QuestState> = {};
	for (const q of QUEST_DEFS) {
		out[q.id] = {
			id: q.id,
			status: STARTER_AVAILABLE_QUESTS.includes(q.id) ? "available" : "hidden",
			step: 0,
		};
	}
	return out;
}

function freshEncounters(): Record<string, EncounterState> {
	const out: Record<string, EncounterState> = {};
	for (const e of ENCOUNTER_DEFS)
		out[e.id] = { id: e.id, status: "unseen", rewardClaimed: false };
	return out;
}

function freshInstitutions(): WorldSlotV2["institutionState"] {
	const out = {} as WorldSlotV2["institutionState"];
	for (const inst of INSTITUTION_DEFS) {
		out[inst.id as InstitutionId] = {
			status: "normal",
			lastActionAt: 0,
			trust: 0,
		};
	}
	return out;
}

export type NewGameOptions = {
	travelerName?: string;
	appearanceId?: TravelerAppearanceId;
	startingKnack?: StartingKnackId;
	introSeen?: boolean;
};

export function freshV2(
	slotId = 0,
	seed = 20261219,
	nowMs = Date.now(),
	opts: NewGameOptions = {},
): WorldSlotV2 {
	const sandbox = slotId === 3;
	const knack: StartingKnackId =
		opts.startingKnack === "road_purse" || opts.startingKnack === "steady_pack"
			? opts.startingKnack
			: "keen_eye";
	const appearanceId: TravelerAppearanceId =
		opts.appearanceId === "moss_ranger" ||
		opts.appearanceId === "slate_scholar" ||
		opts.appearanceId === "amber_bearer"
			? opts.appearanceId
			: "oxblood_wayfarer";
	const travelerName = (opts.travelerName || "Traveler").trim().slice(0, 28) || "Traveler";
	const startItems = knack === "steady_pack" ? ["Lantern oil"] : [];
	const startNotes =
		knack === "steady_pack"
			? ["Campfork note: follow lantern lights north across Cinderwater, or west to the amber house."]
			: [];
	const startRumors =
		knack === "road_purse"
			? [
					{
						id: "rumor_purse_start",
						from: "tomas" as NpcId,
						text: "Overheard on the road: Tomas keeps a spare tally slip for anyone asking about two warm bowls.",
						reliable: false,
						at: 0,
					},
				]
			: [];
	return {
		campaign: CAMPAIGN_ID,
		schemaVersion: SCHEMA_VERSION,
		generatorVersion: GENERATOR_VERSION,
		seed,
		slotId,
		sandbox,
		rev: 0,
		simTime: 0,
		lastTickMs: nowMs,
		clockHour: 20.5, // Moody dusk-blue twilight with glowing amber camp embers
		weather: "clear",
		x: 0,
		z: 58,
		y: 0,
		floorId: "surface",
		travelerName,
		appearanceId,
		startingKnack: knack,
		introSeen: Boolean(opts.introSeen),
		trackedSideQuest: "q_vil_drowned_bell",
		lead: "Find out who shared your fire.",
		trackedInvestigation: "two_cups",
		discoveredLocations: ["roadside_camp"],
		exploredChunks: ["0,4", "-1,4", "1,4", "0,5"],
		discoveredFinds: [],
		unlockedAbilities: ["true_sight"],
		items: startItems,
		coins: knack === "road_purse" ? 16 : 12,
		xp: 0,
		seals: [],
		gatesOpen: sandbox ? ["disputed_crossing", "archive_passage", "tower_door"] : [],
		workshopQuarantined: false,
		workshopRights: 7, // starts over-permissioned (read+press+mint_keys) until scoped!
		workshopRestored: false,
		caravanStock: 2,
		caravanSettled: false,
		caravanDiscount: false,
		registerCorrected: false,
		memoryRevised: false,
		petitionStatus: "none",
		archivePassageOpen: sandbox,
		dawnApproved: false,
		duskApproved: false,
		crossingOpen: sandbox,
		towerAuditComplete: false,
		towerWheelIsolated: false,
		towerDoorOpen: sandbox,
		playerTheory: "",
		originActions: [],
		originCorroborations: [],
		origin: "",
		originConfirmedEvents: [],
		originPromptPending: false,
		ending: "",
		endingEpilogue: "",
		endingSupportingEvents: [],
		warnedActors: [],
		bellChoice: -1,
		bellAnswered: false,
		evidence: [],
		appliedEventIds: [],
		events: [
			{
				id: "ev_awaken",
				cause: "new_journey",
				source: "roadside_camp",
				time: 0,
				participants: ["player"],
				resource: "camp",
				visibility: "public",
				summary: `${travelerName} wakes beside cold ashes and two warm cups. A lone toll echoes north.`,
				tag: "discovery",
			},
		],
		tasks: [],
		actors: freshActors(0),
		investigations: freshInvestigations(),
		quests: freshQuests(),
		encounters: freshEncounters(),
		boardNodes: [
			{
				id: "node_q_cups",
				label: "Who shared my fire?",
				kind: "question",
				x: 240,
				y: 120,
			},
			{
				id: "node_camp",
				label: "Roadside Camp",
				kind: "place",
				x: 90,
				y: 230,
				refId: "roadside_camp",
			},
		],
		boardLinks: [],
		mapMarkers: [],
		mapNotes: startNotes,
		rumors: startRumors,
		lastSoundCue: "A distant bell tolls from the Clock Tower. A courier counts one fewer traveler.",
		institutionState: freshInstitutions(),
		sealToken: "",
		customScrolls: [],
	};
}

/** Validate campaign identity & fill missing fields with fresh v2 defaults. */
export function restoreV2(
	raw: unknown,
	slotId = 0,
	nowMs = Date.now(),
): WorldSlotV2 {
	const safe =
		raw && typeof raw === "object" && !Array.isArray(raw)
			? (raw as Partial<WorldSlotV2>)
			: null;
	if (!safe || safe.campaign !== CAMPAIGN_ID || safe.schemaVersion !== SCHEMA_VERSION) {
		return freshV2(slotId, 20261219, nowMs);
	}
	const base = freshV2(
		typeof safe.slotId === "number" ? safe.slotId : slotId,
		typeof safe.seed === "number" && Number.isFinite(safe.seed) ? Math.floor(safe.seed) : 20261219,
		nowMs,
	);
	const merged: WorldSlotV2 = {
		...base,
		...safe,
		campaign: CAMPAIGN_ID,
		schemaVersion: SCHEMA_VERSION,
		generatorVersion: GENERATOR_VERSION,
		discoveredLocations: Array.isArray(safe.discoveredLocations)
			? [...new Set(safe.discoveredLocations)]
			: base.discoveredLocations,
		exploredChunks: Array.isArray(safe.exploredChunks)
			? [...new Set(safe.exploredChunks)]
			: base.exploredChunks,
		discoveredFinds: Array.isArray(safe.discoveredFinds)
			? [...new Set(safe.discoveredFinds)]
			: base.discoveredFinds,
		unlockedAbilities: Array.isArray(safe.unlockedAbilities)
			? [...new Set(safe.unlockedAbilities)]
			: base.unlockedAbilities,
		items: Array.isArray(safe.items) ? [...safe.items] : base.items,
		seals: Array.isArray(safe.seals) ? [...safe.seals] : base.seals,
		gatesOpen: Array.isArray(safe.gatesOpen) ? [...new Set(safe.gatesOpen)] : base.gatesOpen,
		originActions: Array.isArray(safe.originActions)
			? [...new Set(safe.originActions)]
			: base.originActions,
		originCorroborations: Array.isArray(safe.originCorroborations)
			? [...new Set(safe.originCorroborations)]
			: base.originCorroborations,
		originConfirmedEvents: Array.isArray(safe.originConfirmedEvents)
			? [...safe.originConfirmedEvents]
			: base.originConfirmedEvents,
		endingSupportingEvents: Array.isArray(safe.endingSupportingEvents)
			? [...safe.endingSupportingEvents]
			: base.endingSupportingEvents,
		warnedActors: Array.isArray(safe.warnedActors)
			? [...new Set(safe.warnedActors)]
			: base.warnedActors,
		evidence: Array.isArray(safe.evidence) ? [...safe.evidence] : base.evidence,
		appliedEventIds: Array.isArray(safe.appliedEventIds)
			? [...new Set(safe.appliedEventIds)]
			: base.appliedEventIds,
		events: Array.isArray(safe.events) ? [...safe.events].slice(0, 180) : base.events,
		tasks: Array.isArray(safe.tasks) ? [...safe.tasks] : base.tasks,
		boardNodes: Array.isArray(safe.boardNodes) ? [...safe.boardNodes] : base.boardNodes,
		boardLinks: Array.isArray(safe.boardLinks) ? [...safe.boardLinks] : base.boardLinks,
		mapMarkers: Array.isArray(safe.mapMarkers) ? [...safe.mapMarkers] : base.mapMarkers,
		mapNotes: Array.isArray(safe.mapNotes) ? [...safe.mapNotes] : base.mapNotes,
		rumors: Array.isArray(safe.rumors) ? [...safe.rumors].slice(0, 30) : base.rumors,
		customScrolls: Array.isArray(safe.customScrolls)
			? [...safe.customScrolls].slice(0, 6)
			: [],
		actors: { ...base.actors },
		investigations: { ...base.investigations },
		quests: { ...base.quests },
		encounters: { ...base.encounters },
		institutionState: { ...base.institutionState },
	};
	if (safe.actors && typeof safe.actors === "object") {
		for (const def of NPC_DEFS) {
			const incoming = safe.actors[def.id];
			if (incoming && typeof incoming === "object") {
				merged.actors[def.id] = {
					...base.actors[def.id],
					...incoming,
					knownFacts: Array.isArray(incoming.knownFacts)
						? [...new Set(incoming.knownFacts)]
						: base.actors[def.id].knownFacts,
					memories: Array.isArray(incoming.memories)
						? [...incoming.memories].slice(0, 20)
						: [],
					history: Array.isArray(incoming.history)
						? [...incoming.history].slice(-12)
						: [],
				};
			}
		}
	}
	if (safe.investigations && typeof safe.investigations === "object") {
		for (const k of Object.keys(base.investigations) as InvestigationId[]) {
			if (safe.investigations[k]) {
				merged.investigations[k] = {
					...base.investigations[k],
					...safe.investigations[k],
					notes: Array.isArray(safe.investigations[k].notes)
						? [...safe.investigations[k].notes]
						: base.investigations[k].notes,
				};
			}
		}
	}
	if (safe.quests && typeof safe.quests === "object") {
		for (const q of QUEST_DEFS) {
			if (safe.quests[q.id]) {
				merged.quests[q.id] = { ...base.quests[q.id], ...safe.quests[q.id] };
			}
		}
	}
	if (safe.encounters && typeof safe.encounters === "object") {
		for (const e of ENCOUNTER_DEFS) {
			if (safe.encounters[e.id]) {
				merged.encounters[e.id] = {
					...base.encounters[e.id],
					...safe.encounters[e.id],
				};
			}
		}
	}
	if (safe.institutionState && typeof safe.institutionState === "object") {
		for (const inst of INSTITUTION_DEFS) {
			if (safe.institutionState[inst.id]) {
				merged.institutionState[inst.id] = {
					...base.institutionState[inst.id],
					...safe.institutionState[inst.id],
				};
			}
		}
	}
	merged.travelerName =
		typeof safe.travelerName === "string" && safe.travelerName.trim()
			? safe.travelerName.trim().slice(0, 28)
			: base.travelerName;
	merged.appearanceId =
		safe.appearanceId === "moss_ranger" ||
		safe.appearanceId === "slate_scholar" ||
		safe.appearanceId === "amber_bearer"
			? safe.appearanceId
			: "oxblood_wayfarer";
	merged.startingKnack =
		safe.startingKnack === "road_purse" || safe.startingKnack === "steady_pack"
			? safe.startingKnack
			: "keen_eye";
	merged.introSeen = Boolean(safe.introSeen);
	merged.trackedSideQuest =
		typeof safe.trackedSideQuest === "string"
			? safe.trackedSideQuest
			: base.trackedSideQuest;
	merged.rev =
		typeof safe.rev === "number" && safe.rev >= 0 ? Math.floor(safe.rev) : 0;
	merged.sandbox = merged.slotId === 3;
	merged.bellChoice =
		safe.bellChoice === 0 || safe.bellChoice === 1 ? safe.bellChoice : -1;
	merged.bellAnswered = merged.bellChoice !== -1 && safe.bellAnswered === true;
	return merged;
}

export function loadBookV2(db: DatabaseSync, sessionId: string): SaveBookV2 | null {
	const row = db
		.prepare("SELECT data FROM saves_v2 WHERE id=?")
		.get(sessionId) as { data: string } | undefined;
	if (!row) return null;
	try {
		const parsed = JSON.parse(String(row.data)) as Partial<SaveBookV2>;
		if (
			parsed.campaign !== CAMPAIGN_ID ||
			parsed.schemaVersion !== SCHEMA_VERSION ||
			!Array.isArray(parsed.slots)
		) {
			return null;
		}
		return {
			campaign: CAMPAIGN_ID,
			schemaVersion: SCHEMA_VERSION,
			active:
				typeof parsed.active === "number" && parsed.active >= 0 && parsed.active <= 3
					? parsed.active
					: 0,
			slots: [0, 1, 2, 3].map((i) =>
				parsed.slots?.[i] ? restoreV2(parsed.slots[i], i) : null,
			),
			checkpoints: [0, 1, 2, 3].map((i) =>
				parsed.checkpoints?.[i] ? restoreV2(parsed.checkpoints[i], i) : null,
			),
		};
	} catch {
		return null;
	}
}

export function createEmptyBookV2(): SaveBookV2 {
	return {
		campaign: CAMPAIGN_ID,
		schemaVersion: SCHEMA_VERSION,
		active: 0,
		slots: [null, null, null, null],
		checkpoints: [null, null, null, null],
	};
}

export function saveBookV2Atomic(
	db: DatabaseSync,
	sessionId: string,
	book: SaveBookV2,
): void {
	const payload = JSON.stringify(book);
	db.exec("BEGIN IMMEDIATE");
	try {
		db.prepare("INSERT OR REPLACE INTO saves_v2(id, data) VALUES (?, ?)").run(
			sessionId,
			payload,
		);
		db.exec("COMMIT");
	} catch (err) {
		db.exec("ROLLBACK");
		throw err;
	}
}

export function slotSummariesV2(book: SaveBookV2 | null) {
	return [0, 1, 2, 3].map((id) => {
		const slot = book?.slots[id];
		if (!slot) {
			return {
				id,
				empty: true,
				origin: "" as const,
				ending: "" as const,
				discovered: 0,
				finds: 0,
				sandbox: id === 3,
				rev: 0,
			};
		}
		return {
			id,
			empty: false,
			origin: slot.origin,
			ending: slot.ending,
			discovered: slot.discoveredLocations.length,
			finds: slot.discoveredFinds.length,
			sandbox: id === 3,
			rev: slot.rev,
		};
	});
}
