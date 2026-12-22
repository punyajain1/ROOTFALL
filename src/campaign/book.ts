import { NPC_DEFS } from "../shared/rf_catalog.ts";
import { scheduledActorPose } from "../shared/rf_npc_sim.ts";
import type {
	ActorState,
	NpcId,
	TravelerAppearanceId,
	WorldSlotV2,
} from "../shared/rf_types.ts";

export const CAMPAIGN_ID = "rootfall-kingdom";
export const SCHEMA_VERSION = 3;
export const GENERATOR_VERSION = 1;
/** Free exploration lives in slot 3. A kingdom run parks it and restores it on exit. */
export const SANDBOX_SLOT = 3;

export type SaveBookV2 = {
	campaign: typeof CAMPAIGN_ID;
	schemaVersion: typeof SCHEMA_VERSION;
	active: number;
	slots: (WorldSlotV2 | null)[];
	checkpoints: (WorldSlotV2 | null)[];
};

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
			knownFacts: [],
			trust: 0,
			suspicion: 0,
			mood: "watchful",
			memories: [],
			history: [],
		};
	}
	return out;
}

export type NewGameOptions = {
	travelerName?: string;
	appearanceId?: TravelerAppearanceId;
	introSeen?: boolean;
};

const looks: TravelerAppearanceId[] = [
	"oxblood_wayfarer",
	"moss_ranger",
	"slate_scholar",
	"amber_bearer",
];

export function freshV2(
	slotId = SANDBOX_SLOT,
	seed = 20261219,
	nowMs = Date.now(),
	opts: NewGameOptions = {},
): WorldSlotV2 {
	const sandbox = slotId === SANDBOX_SLOT;
	const appearanceId = looks.includes(opts.appearanceId as TravelerAppearanceId)
		? (opts.appearanceId as TravelerAppearanceId)
		: "oxblood_wayfarer";
	const travelerName =
		(opts.travelerName || "Traveler").trim().slice(0, 28) || "Traveler";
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
		clockHour: 20.5,
		weather: "clear",
		x: 0,
		z: 58,
		y: 0,
		floorId: "surface",
		travelerName,
		appearanceId,
		introSeen: Boolean(opts.introSeen),
		lead: "Explore freely, or open the menu to seize the kingdom.",
		discoveredLocations: ["roadside_camp"],
		exploredChunks: ["0,4", "-1,4", "1,4", "0,5"],
		items: [],
		coins: 12,
		gatesOpen: sandbox ? ["disputed_crossing", "archive_passage", "tower_door"] : [],
		crossingOpen: sandbox,
		archivePassageOpen: sandbox,
		towerDoorOpen: sandbox,
		actors: freshActors(0),
		mapMarkers: [],
		mapNotes: [],
		lastSoundCue: "",
	};
}

/** Validate campaign identity and fill missing fields with fresh defaults. */
export function restoreV2(
	raw: unknown,
	slotId = SANDBOX_SLOT,
	nowMs = Date.now(),
): WorldSlotV2 {
	const safe =
		raw && typeof raw === "object" && !Array.isArray(raw)
			? (raw as Partial<WorldSlotV2>)
			: null;
	if (
		!safe ||
		safe.campaign !== CAMPAIGN_ID ||
		safe.schemaVersion !== SCHEMA_VERSION
	)
		return freshV2(slotId, 20261219, nowMs);
	const base = freshV2(
		typeof safe.slotId === "number" ? safe.slotId : slotId,
		typeof safe.seed === "number" && Number.isFinite(safe.seed)
			? Math.floor(safe.seed)
			: 20261219,
		nowMs,
	);
	const list = <T,>(v: T[] | undefined, fallback: T[], unique = false) =>
		Array.isArray(v) ? (unique ? [...new Set(v)] : [...v]) : fallback;
	const merged: WorldSlotV2 = {
		...base,
		...safe,
		campaign: CAMPAIGN_ID,
		schemaVersion: SCHEMA_VERSION,
		generatorVersion: GENERATOR_VERSION,
		discoveredLocations: list(safe.discoveredLocations, base.discoveredLocations, true),
		exploredChunks: list(safe.exploredChunks, base.exploredChunks, true),
		items: list(safe.items, base.items),
		gatesOpen: list(safe.gatesOpen, base.gatesOpen, true),
		mapMarkers: list(safe.mapMarkers, base.mapMarkers),
		mapNotes: list(safe.mapNotes, base.mapNotes),
		actors: { ...base.actors },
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
						: [],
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
	merged.travelerName =
		typeof safe.travelerName === "string" && safe.travelerName.trim()
			? safe.travelerName.trim().slice(0, 28)
			: base.travelerName;
	merged.appearanceId = looks.includes(safe.appearanceId as TravelerAppearanceId)
		? (safe.appearanceId as TravelerAppearanceId)
		: "oxblood_wayfarer";
	merged.introSeen = Boolean(safe.introSeen);
	merged.rev =
		typeof safe.rev === "number" && safe.rev >= 0 ? Math.floor(safe.rev) : 0;
	merged.sandbox = merged.slotId === SANDBOX_SLOT;
	return merged;
}

export function createEmptyBookV2(): SaveBookV2 {
	return {
		campaign: CAMPAIGN_ID,
		schemaVersion: SCHEMA_VERSION,
		active: SANDBOX_SLOT,
		slots: [null, null, null, null],
		checkpoints: [null, null, null, null],
	};
}

export function slotSummariesV2(book: SaveBookV2 | null) {
	return [0, 1, 2, 3].map((id) => {
		const slot = book?.slots[id];
		return {
			id,
			empty: !slot,
			discovered: slot?.discoveredLocations.length ?? 0,
			kingdom: Boolean(slot?.trial),
			sworn: slot
				? Object.values(slot.actors).filter((a) =>
						a.knownFacts.includes("sworn_to_player"),
					).length
				: 0,
			sandbox: id === SANDBOX_SLOT,
			rev: slot?.rev ?? 0,
		};
	});
}
