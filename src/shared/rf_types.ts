// Shared types & stable identifiers for ROOTFALL v2 (browser + server safe).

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

export type OriginId =
	| ""
	| "forbidden_outsider"
	| "forgotten_creator"
	| "trapped_investigator"
	| "architect_experiment";

export type EndingId =
	| ""
	| "liberation"
	| "become_architect"
	| "escape"
	| "restoration"
	| "break_the_cycle";

export type InvestigationId =
	| "two_cups"
	| "borrowed_voice"
	| "unpaid_caravan"
	| "two_seals"
	| "thirteenth_toll";

export type ToolAbility =
	| "true_sight"
	| "knowledge_lens"
	| "whisperglass"
	| "memory_lantern";

export type GraphicsPreset = "low" | "medium" | "high" | "ultra";
export type GraphicsMode = "auto" | GraphicsPreset;

export type EvidenceKind =
	| "object"
	| "record"
	| "testimony"
	| "delivery"
	| "echo"
	| "rumor"
	| "permit"
	| "receipt";

export type EvidenceItem = {
	id: string;
	title: string;
	summary: string;
	kind: EvidenceKind;
	/** Independent source root ID used to deduplicate copies of the same report. */
	sourceRoot: string;
	locationId: LocationId;
	actors: NpcId[];
	recordedAt: number;
	dated?: string;
	reliability: "primary" | "corroborated" | "copy" | "rumor";
	investigationId?: InvestigationId;
	originHints?: Exclude<OriginId, "">[];
	contradicts?: string;
};

export type CampaignEvent = {
	id: string;
	cause: string;
	source: string;
	time: number;
	participants: string[];
	resource: string;
	visibility: "public" | "witness" | "private";
	summary: string;
	tag:
		| "discovery"
		| "evidence"
		| "delivery"
		| "decision"
		| "denied"
		| "origin"
		| "quest"
		| "encounter"
		| "ending"
		| "a2a"
		| "mcp"
		| "memory";
};

export type ScheduledTask = {
	id: string;
	sender: NpcId;
	recipient: NpcId;
	scope: string;
	label: string;
	cause: string;
	createdAt: number;
	dueAt: number;
	expiresAt: number;
	attempts: number;
	maxAttempts: number;
	status: "pending" | "delivered" | "expired" | "blocked";
	outcome?: string;
	payload: {
		kind:
			| "two_cups_petition"
			| "two_cups_permit"
			| "archive_correction"
			| "workshop_review"
			| "caravan_receipt"
			| "crossing_dispatch"
			| "bell_runner"
			| "council_audit";
		sourceEvidenceIds: string[];
		grantGate?: string;
		note: string;
	};
};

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
	warned: boolean;
	disagreedWith?: NpcId;
};

export type BoardNode = {
	id: string;
	label: string;
	kind: "person" | "place" | "evidence" | "message" | "question";
	x: number;
	y: number;
	refId?: string;
};

export type BoardLink = {
	id: string;
	from: string;
	to: string;
	note: string;
};

export type MapMarker = {
	id: string;
	x: number;
	z: number;
	label: string;
	note: string;
	color: string;
};

export type EncounterState = {
	id: string;
	status: "unseen" | "active" | "resolved" | "declined";
	choice?: string;
	resolvedAt?: number;
	rewardClaimed: boolean;
	aftermath?: string;
};

export type TravelerAppearanceId =
	| "oxblood_wayfarer"
	| "moss_ranger"
	| "slate_scholar"
	| "amber_bearer";

export type StartingKnackId = "keen_eye" | "road_purse" | "steady_pack";

export type QuestState = {
	id: string;
	status: "hidden" | "available" | "active" | "completed" | "declined";
	step: number;
	choice?: string;
	completedAt?: number;
};

export type InvestigationState = {
	id: InvestigationId;
	status: "open" | "active" | "submitted" | "resolved" | "declined";
	route?: "register" | "memory" | "alternate" | "standard";
	notes: string[];
	consequence?: string;
	resolvedAt?: number;
};

export type WorldSlotV2 = {
 trial?:import("../campaign/crossing.ts").Trial;
	campaign: "rootfall-v2";
	schemaVersion: 2;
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
	/** Player-chosen traveler appearance & name (NEVER selects or hints story origin!). */
	travelerName: string;
	appearanceId: TravelerAppearanceId;
	startingKnack: StartingKnackId;
	introSeen: boolean;
	trackedSideQuest: string;
	lead: string;
	trackedInvestigation: InvestigationId | "";
	discoveredLocations: LocationId[];
	exploredChunks: string[];
	discoveredFinds: string[];
	unlockedAbilities: ToolAbility[];
	items: string[];
	coins: number;
	xp: number;
	seals: string[];
	gatesOpen: string[];
	workshopQuarantined: boolean;
	workshopRights: number; // bitmask: 1=read_plan, 2=press_hinge, 4=mint_keys
	workshopRestored: boolean;
	caravanStock: number;
	caravanSettled: boolean;
	caravanDiscount: boolean;
	registerCorrected: boolean;
	memoryRevised: boolean;
	petitionStatus: "none" | "in_transit" | "approved" | "declined";
	archivePassageOpen: boolean;
	dawnApproved: boolean;
	duskApproved: boolean;
	crossingOpen: boolean;
	towerAuditComplete: boolean;
	towerWheelIsolated: boolean;
	towerDoorOpen: boolean;
	/** Player's personal theory note — NEVER selects an origin. */
	playerTheory: OriginId | "";
	/** Confirmed origin flags: consequential action + independent corroboration. */
	originActions: string[];
	originCorroborations: string[];
	/** Immutable confirmed origin once resolved at the shared milestone. */
	origin: OriginId;
	originConfirmedEvents: string[];
	originPromptPending: boolean;
	ending: EndingId;
	endingEpilogue: string;
	endingSupportingEvents: string[];
	endingConfirmedAt?: number;
	warnedActors: NpcId[];
	bellChoice: -1 | 0 | 1;
	bellAnswered: boolean;
	evidence: EvidenceItem[];
	appliedEventIds: string[];
	events: CampaignEvent[];
	tasks: ScheduledTask[];
	actors: Record<NpcId, ActorState>;
	investigations: Record<InvestigationId, InvestigationState>;
	quests: Record<string, QuestState>;
	encounters: Record<string, EncounterState>;
	boardNodes: BoardNode[];
	boardLinks: BoardLink[];
	mapMarkers: MapMarker[];
	mapNotes: string[];
	rumors: { id: string; from: NpcId; text: string; reliable: boolean; at: number }[];
	/** Public-facing sound captions toggled/available for audio clues. */
	lastSoundCue: string;
	/** Institutional ledger balances / stock summaries */
	institutionState: Record<
		InstitutionId,
		{ status: string; lastActionAt: number; trust: number }
	>;
	/** Fictional opaque receipt token generated after resolving core mystery. */
	sealToken: string;
	customScrolls: { title: string; body: string; links: string[] }[];
};

export type ActionReplyV2 = {
	s: WorldSlotV2;
	active: number;
	line: string;
	title?: string;
	role?: string;
	choices?: { id: string; label: string; hint?: string }[];
	soundCue?: string;
	conflict?: boolean;
	hasLegacySaves?: boolean;
	hasV2Saves?: boolean;
	slots?: {
		id: number;
		empty: boolean;
		origin: OriginId;
		ending: EndingId;
		discovered: number;
		finds: number;
		sandbox: boolean;
		rev: number;
	}[];
	balances?: string[];
	queryResults?: string[];
};
