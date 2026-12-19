// Authored ROOTFALL v2 catalog: 9 institutions, 18 NPCs, 5 investigations,
// 20 encounters, 15 optional quests, 40 hidden finds, 4 origins, 5 endings.

import type {
	DistrictId,
	EndingId,
	FloorId,
	InstitutionId,
	InvestigationId,
	LocationId,
	NpcId,
	OriginId,
	StartingKnackId,
	ToolAbility,
	TravelerAppearanceId,
} from "./rf_types.ts";

export type TravelerArchetypeDef = {
	id: TravelerAppearanceId;
	title: string;
	subtitle: string;
	cloak: number;
	trim: number;
	cowl: number;
	hat: "cowl" | "brim" | "cap" | "mantle";
	prop: "sword" | "staff" | "ledger" | "beacon";
	accentHex: string;
};

/** 4 visual Traveler looks — purely cosmetic & identity-flavor, NEVER assigns story origin. */
export const TRAVELER_ARCHETYPES: readonly TravelerArchetypeDef[] = [
	{
		id: "oxblood_wayfarer",
		title: "Oxblood Wayfarer",
		subtitle: "Crimson cowl, chipped sword, waxed satchel",
		cloak: 0x801f2f,
		trim: 0x4d121d,
		cowl: 0xad2c38,
		hat: "cowl",
		prop: "sword",
		accentHex: "#9e2c3a",
	},
	{
		id: "moss_ranger",
		title: "Moss Ranger",
		subtitle: "Pine cloak, brimmed hat, carved ash staff",
		cloak: 0x2f5944,
		trim: 0x1d382c,
		cowl: 0x5c8c5e,
		hat: "brim",
		prop: "staff",
		accentHex: "#78c28c",
	},
	{
		id: "slate_scholar",
		title: "Slate Scholar",
		subtitle: "Indigo mantle, strapped ledger, cyan lamp",
		cloak: 0x3b4875,
		trim: 0x262e4d,
		cowl: 0x6b9de0,
		hat: "cap",
		prop: "ledger",
		accentHex: "#72b8f0",
	},
	{
		id: "amber_bearer",
		title: "Amber Lantern-Bearer",
		subtitle: "Ochre mantle, hooded shawl, heavy beacon",
		cloak: 0x8e5d28,
		trim: 0x5e3b1b,
		cowl: 0xefb458,
		hat: "mantle",
		prop: "beacon",
		accentHex: "#f5c266",
	},
];

export const STARTING_KNACKS: readonly {
	id: StartingKnackId;
	title: string;
	desc: string;
}[] = [
	{
		id: "keen_eye",
		title: "Keen Eye",
		desc: "Clue glints and footprints shimmer more clearly around the road.",
	},
	{
		id: "road_purse",
		title: "Road Purse",
		desc: "Begin with +4 crowns and an extra unverified tavern rumor lead.",
	},
	{
		id: "steady_pack",
		title: "Steady Pack",
		desc: "Begin with Lantern Oil in your pack and a camp route note on the map.",
	},
];

export const RANDOM_TRAVELER_NAMES: readonly string[] = [
	"Rowan",
	"Mira",
	"Kael",
	"Soren",
	"Tamsin",
	"Corin",
	"Vesper",
	"Eira",
	"Bramwell",
	"Nessa",
];

/** Starter side quests visible right away with `!` world beacons & Notice Board entries. */
export const STARTER_AVAILABLE_QUESTS: readonly string[] = [
	"q_vil_drowned_bell",
	"q_vil_missing_tab",
	"q_vil_loose_rivet",
	"q_sf_bridge_truce",
	"q_sf_seed_count",
	"q_sf_windmill_pin",
	"q_ww_snagged_cloth",
	"q_em_borrowed_name",
	"q_nf_broken_lens",
];

export type InstitutionDef = {
	id: InstitutionId;
	name: string;
	primaryActor: NpcId;
	secondaryActors: NpcId[];
	dependency: string;
	observableResult: string;
	glassTint: number;
};

export const INSTITUTION_DEFS: readonly InstitutionDef[] = [
	{
		id: "library",
		name: "Glass Archive",
		primaryActor: "elowen",
		secondaryActors: ["iris"],
		dependency: "Retrieve permitted records with citations and revision dates; compare conflicting sources.",
		observableResult: "A dated correction reaches the Town Hall clerk.",
		glassTint: 0x62d2e8,
	},
	{
		id: "workshop",
		name: "Gearwright Workshop",
		primaryActor: "seraph",
		secondaryActors: ["flint"],
		dependency: "Inspect device and execute actor-scoped MCP permission change.",
		observableResult: "The press isolates suspect instructions and restores service with a receipt.",
		glassTint: 0xff9d54,
	},
	{
		id: "memory_house",
		name: "Memory House",
		primaryActor: "maren",
		secondaryActors: [],
		dependency: "Recall personal experiences with provenance, age, and confidence.",
		observableResult: "Testimony revises without overwriting the official register.",
		glassTint: 0xaa96f2,
	},
	{
		id: "guild",
		name: "Messenger’s Guild",
		primaryActor: "cedric",
		secondaryActors: ["lina"],
		dependency: "Route an A2A SDK task with sender, recipient, scope, and expiry.",
		observableResult: "Follow courier delivery live or learn why a dispatch expired.",
		glassTint: 0xd95f5b,
	},
	{
		id: "market",
		name: "Village Market",
		primaryActor: "vex",
		secondaryActors: ["sable"],
		dependency: "Negotiate bounded order checking price, stock, funds, and approval together.",
		observableResult: "Inventory and crowns settle once; news reaches the tavern.",
		glassTint: 0xf0cc6a,
	},
	{
		id: "tavern",
		name: "Broken Lantern Tavern",
		primaryActor: "tomas",
		secondaryActors: ["nyra"],
		dependency: "Exchange witnessed facts and rumors separately.",
		observableResult: "Patrons disagree and cite distinct sources.",
		glassTint: 0xffb35c,
	},
	{
		id: "guard_station",
		name: "Guard Station",
		primaryActor: "bram",
		secondaryActors: [],
		dependency: "Evaluate current signed permit and verify named issuer.",
		observableResult: "A specific gate opens or refusal names an actionable lead.",
		glassTint: 0x7fa0d9,
	},
	{
		id: "town_hall",
		name: "Town Hall",
		primaryActor: "aldric",
		secondaryActors: ["isolde"],
		dependency: "Delegate review, compare replies, require human confirmation.",
		observableResult: "A local policy change reaches affected actors.",
		glassTint: 0x8db2e8,
	},
	{
		id: "clock_tower",
		name: "The Clock Tower",
		primaryActor: "architect",
		secondaryActors: [],
		dependency: "Reconstruct the Architect’s decisions from verified facts and records.",
		observableResult: "Resolve origin and decide how the village wakes tomorrow.",
		glassTint: 0xffdc7a,
	},
];

export type NpcDef = {
	id: NpcId;
	name: string;
	role: string;
	home: LocationId;
	floorId: FloorId;
	homeX: number;
	homeZ: number;
	color: number;
	skin: number;
	hat: "hood" | "cap" | "helm" | "turban" | "crown" | "brim" | "none";
	prop: "scroll" | "tankard" | "lantern" | "halberd" | "hammer" | "scale" | "satchel" | "ledger" | "key" | "staff" | "spade" | "spyglass" | "quill";
	voiceSample: string;
	objective: string;
	duties: string[];
	contacts: NpcId[];
	refusal: string;
	permittedTools: string[];
	knowledgeSources: string[];
	/** 4-stop daily surface route coordinates (used when player watches schedules). */
	route: [number, number, string][];
};

export const NPC_DEFS: readonly NpcDef[] = [
	{
		id: "elowen",
		name: "Elowen",
		role: "Archive Keeper",
		home: "library",
		floorId: "int_library",
		homeX: -2.2,
		homeZ: -1.4,
		color: 0x2a7d8a,
		skin: 0xeec198,
		hat: "hood",
		prop: "scroll",
		voiceSample: "A date scratched out speaks louder than the name left behind.",
		objective: "Preserve original revisions without bending to hurried orders.",
		duties: ["Dating arrivals", "Comparing ink revisions", "Checking sealed folios", "Filing corrections"],
		contacts: ["iris", "aldric", "maren"],
		refusal: "Bring independent proof before asking me to alter a signed register.",
		permittedTools: ["read_register", "file_correction", "authenticate_plans"],
		knowledgeSources: ["arrival_register", "flood_ledger", "tower_blueprints"],
		route: [[-20, -1, "Glass Archive"], [-12, 0, "West Lane"], [0, 4, "Market Square"], [-20, 13, "Broken Lantern"]],
	},
	{
		id: "iris",
		name: "Iris",
		role: "Bookbinder",
		home: "library",
		floorId: "int_library",
		homeX: 2.6,
		homeZ: -1.2,
		color: 0x4b6a88,
		skin: 0xdba47c,
		hat: "cap",
		prop: "quill",
		voiceSample: "Three clean copies can still descend from one torn sheet.",
		objective: "Guard the flood-rescued copy of the founding register.",
		duties: ["Drying linen leaves", "Stitching spines", "Indexing duplicates", "Verifying paper grain"],
		contacts: ["elowen", "aldric"],
		refusal: "I lend originals only for inspection beside the seal.",
		permittedTools: ["compare_copies", "produce_flood_copy"],
		knowledgeSources: ["flood_ledger", "torn_copies"],
		route: [[-20, -1, "Glass Archive"], [-20, -15, "Town Hall"], [-28, -2, "Archive Alley"], [-20, -1, "Glass Archive"]],
	},
	{
		id: "tomas",
		name: "Tomas",
		role: "Tavern Keeper",
		home: "tavern",
		floorId: "int_tavern",
		homeX: 0,
		homeZ: -2.2,
		color: 0x9b4d32,
		skin: 0xe3b184,
		hat: "cap",
		prop: "tankard",
		voiceSample: "Rumors spill cheap here; receipts cost silver and ink.",
		objective: "Keep paying regulars safe and gossip separated from sworn truth.",
		duties: ["Serving warm stew", "Tallying meal tabs", "Trading road rumors", "Banking the hearth"],
		contacts: ["nyra", "vex", "cedric"],
		refusal: "A story told over ale never unlocked a town gate.",
		permittedTools: ["recall_meals", "share_rumor"],
		knowledgeSources: ["meal_tally", "tavern_gossip"],
		route: [[-20, 13, "Broken Lantern"], [-8, 14, "South Lane"], [0, 5, "Market Well"], [-20, 13, "Broken Lantern"]],
	},
	{
		id: "nyra",
		name: "Nyra",
		role: "Regular Witness",
		home: "tavern",
		floorId: "int_tavern",
		homeX: -3.2,
		homeZ: 1.4,
		color: 0x7d3f5f,
		skin: 0xc28463,
		hat: "hood",
		prop: "tankard",
		voiceSample: "Two bowls went out before dusk. One cloak smelled of marsh peat.",
		objective: "Remember travelers the official book pretends never sat down.",
		duties: ["Listening by the fire", "Tracing coat marks", "Checking order slips", "Walking the south lane"],
		contacts: ["tomas", "maren", "lina"],
		refusal: "Don’t twist what I saw to fit a tidy story.",
		permittedTools: ["give_witness_account"],
		knowledgeSources: ["two_meals_memory", "unsigned_order_slip"],
		route: [[-20, 13, "Broken Lantern"], [-28, 12, "West Woods Gate"], [-14, 14, "Market Edge"], [-20, 13, "Broken Lantern"]],
	},
	{
		id: "maren",
		name: "Maren",
		role: "Memory Keeper",
		home: "memory_house",
		floorId: "int_memory_house",
		homeX: 0,
		homeZ: -1.6,
		color: 0x624d8f,
		skin: 0xe6c3a4,
		hat: "hood",
		prop: "lantern",
		voiceSample: "Memory holds warmth and distortion in the same lantern.",
		objective: "Preserve human testimony with provenance, age, and confidence.",
		duties: ["Trimming echo wicks", "Weighing old recollections", "Comparing dates", "Guiding grief"],
		contacts: ["elowen", "nyra", "ash"],
		refusal: "An echo can revise testimony; it cannot rewrite the Town Hall roll.",
		permittedTools: ["revise_testimony", "listen_echo", "enlist_memory_house"],
		knowledgeSources: ["echo_lanterns", "marsh_testimony"],
		route: [[20, -1, "Memory House"], [10, 0, "East Lane"], [0, 4, "Market Square"], [28, -2, "Marsh Trail"]],
	},
	{
		id: "bram",
		name: "Bram",
		role: "Gate Warden",
		home: "guard_station",
		floorId: "int_guard_station",
		homeX: 0,
		homeZ: -1.8,
		color: 0x3b4d82,
		skin: 0xdca984,
		hat: "helm",
		prop: "halberd",
		voiceSample: "No stamped wax passes without a named issuer and a live route.",
		objective: "Hold town walls against forged orders while respecting lawful permits.",
		duties: ["Checking seals", "Inspecting north arch", "Auditing guard log", "Walking the east wall"],
		contacts: ["aldric", "cedric", "isolde"],
		refusal: "Show me a signed permit from Town Hall or a matching witness.",
		permittedTools: ["evaluate_permit", "verify_field_log", "open_crossing"],
		knowledgeSources: ["seal_register", "guard_watch_log"],
		route: [[20, -15, "Guard Station"], [6, -14, "Tower Forecourt"], [20, 0, "East Street"], [20, -15, "Guard Station"]],
	},
	{
		id: "seraph",
		name: "Seraph",
		role: "Master Gearwright",
		home: "workshop",
		floorId: "int_workshop",
		homeX: -1.8,
		homeZ: -1.6,
		color: 0xa44b2c,
		skin: 0xb97654,
		hat: "cap",
		prop: "hammer",
		voiceSample: "Give a press only the teeth it needs to cut one hinge.",
		objective: "Keep mechanical devices scoped to honest, auditable rights.",
		duties: ["Inspecting waterwheel", "Auditing press rights", "Quarantining slips", "Checking clock escapement"],
		contacts: ["flint", "vex", "architect"],
		refusal: "I never hand a master key to an unmarked slip of paper.",
		permittedTools: ["quarantine_order", "scope_press", "repair_mechanism"],
		knowledgeSources: ["press_manifest", "clock_blueprints"],
		route: [[20, 13, "Workshop"], [10, 14, "Market South"], [20, 0, "East Lane"], [20, 13, "Workshop"]],
	},
	{
		id: "flint",
		name: "Flint",
		role: "Workshop Apprentice",
		home: "workshop",
		floorId: "int_workshop",
		homeX: 2.8,
		homeZ: 0.6,
		color: 0x6b5344,
		skin: 0xeac096,
		hat: "none",
		prop: "hammer",
		voiceSample: "That crate arrived with no maker’s stamp and a whisper inside the latch.",
		objective: "Verify shipment origins before anything touches the forge.",
		duties: ["Checking crate stamps", "Oiling gears", "Sorting brass rivets", "Sweeping soot"],
		contacts: ["seraph", "sable"],
		refusal: "Not putting that part on the wheel until Seraph signs it.",
		permittedTools: ["inspect_crate"],
		knowledgeSources: ["crate_tag", "iron_moth_note"],
		route: [[20, 13, "Workshop"], [28, 12, "East Yard"], [0, 6, "Market Stalls"], [20, 13, "Workshop"]],
	},
	{
		id: "vex",
		name: "Vex",
		role: "Market Broker",
		home: "market",
		floorId: "surface",
		homeX: -5.2,
		homeZ: 4.0,
		color: 0x9c6e26,
		skin: 0x9e6344,
		hat: "turban",
		prop: "scale",
		voiceSample: "Honest weight, capped coin, one receipt per parcel.",
		objective: "Keep village grain and trade books free from open-ended invoices.",
		duties: ["Weighing seed", "Checking coin stamps", "Reconciling stock", "Meeting caravans"],
		contacts: ["sable", "tomas", "seraph"],
		refusal: "No settlement without matching stock, funds, and a capped price.",
		permittedTools: ["negotiate_order", "settle_caravan", "sell_ward"],
		knowledgeSources: ["market_ledger", "caravan_manifest"],
		route: [[-5, 4, "Market Stalls"], [0, 14, "South Plaza"], [5, 4, "East Stall"], [-20, 14, "Tavern Step"]],
	},
	{
		id: "sable",
		name: "Sable",
		role: "Caravan Assayer",
		home: "caravan_camp",
		floorId: "surface",
		homeX: 66,
		homeZ: 55,
		color: 0x4e677a,
		skin: 0xdca077,
		hat: "brim",
		prop: "scale",
		voiceSample: "Two manifests in one wagon means someone expects you to count twice.",
		objective: "Audit caravan cargo and stop forged bonds from ruining honest traders.",
		duties: ["Checking wagon seals", "Comparing manifests", "Counting grain sacks", "Walking field road"],
		contacts: ["vex", "flint"],
		refusal: "I won’t sign off on a phantom sack of wheat.",
		permittedTools: ["compare_manifests"],
		knowledgeSources: ["caravan_manifest_a", "caravan_manifest_b"],
		route: [[66, 55, "Caravan Camp"], [44, 46, "Field Road"], [0, 10, "Market Square"], [66, 55, "Caravan Camp"]],
	},
	{
		id: "cedric",
		name: "Cedric",
		role: "Guild Courier",
		home: "guild",
		floorId: "int_guild",
		homeX: 0,
		homeZ: -1.8,
		color: 0x8f2e3b,
		skin: 0xd49a74,
		hat: "brim",
		prop: "satchel",
		voiceSample: "I counted three boots leaving the camp at dusk—and two shadows entering.",
		objective: "Deliver scoped dispatches before they expire and guard courier trust.",
		duties: ["Sorting satchels", "Timing dispatches", "Checking route stamps", "Running south bridge"],
		contacts: ["lina", "aldric", "bram"],
		refusal: "I carry signed routes only. Unsigned notes stay on the bench.",
		permittedTools: ["dispatch_a2a", "dawn_seal", "verify_invitation"],
		knowledgeSources: ["dispatch_roll", "courier_headcount"],
		route: [[12, 24, "Messenger’s Guild"], [0, 34, "Lantern Bridge"], [0, 4, "Market Square"], [-18, -14, "Town Hall"]],
	},
	{
		id: "lina",
		name: "Lina",
		role: "Dissident Runner",
		home: "guild",
		floorId: "surface",
		homeX: 16.2,
		homeZ: 24.5,
		color: 0x3b6959,
		skin: 0xcaa080,
		hat: "hood",
		prop: "satchel",
		voiceSample: "If the tower asks who brought you over the bridge, burn the corner with the notch.",
		objective: "Move unrecorded letters across the marsh without exposing travelers.",
		duties: ["Checking bridge watch", "Caching invitations", "Watching marsh lights", "Changing drops"],
		contacts: ["cedric", "nyra", "rowan"],
		refusal: "Tell me you won’t turn that invitation over to the tower unverified.",
		permittedTools: ["protect_dissident", "share_marsh_route"],
		knowledgeSources: ["marked_invitation", "dissident_drop"],
		route: [[16, 25, "Guild Yard"], [0, 44, "South Road"], [74, 34, "Marsh Bridge"], [16, 25, "Guild Yard"]],
	},
	{
		id: "aldric",
		name: "Aldric",
		role: "Town Clerk",
		home: "town_hall",
		floorId: "int_town_hall",
		homeX: 0,
		homeZ: -2.0,
		color: 0x3a5a85,
		skin: 0xdfba95,
		hat: "cap",
		prop: "ledger",
		voiceSample: "Give me a dated contradiction and an independent witness, and I’ll sign.",
		objective: "Keep local policy fair, auditable, and answerable to human confirmation.",
		duties: ["Reviewing petitions", "Checking charter dates", "Issuing permits", "Auditing tower decrees"],
		contacts: ["elowen", "bram", "isolde", "cedric"],
		refusal: "A petition without independent support is declined—bring another source.",
		permittedTools: ["review_petition", "issue_permit", "enlist_hall", "audit_mandate"],
		knowledgeSources: ["town_charter", "policy_ledger"],
		route: [[-20, -15, "Town Hall"], [-6, -14, "Tower Square"], [-20, -1, "Glass Archive"], [-20, -15, "Town Hall"]],
	},
	{
		id: "isolde",
		name: "Isolde",
		role: "Dawn Arbiter",
		home: "town_hall",
		floorId: "surface",
		homeX: -40,
		homeZ: 44,
		color: 0x6e4a8c,
		skin: 0xedc8a8,
		hat: "crown",
		prop: "quill",
		voiceSample: "One seal speaks loudly; two independent seals tell the truth.",
		objective: "Hold the western crossing honest and witness council compromises.",
		duties: ["Inspecting bridge passes", "Reviewing truce seals", "Consulting elders", "Watching river traffic"],
		contacts: ["aldric", "bram", "cedric"],
		refusal: "I never let one proxy sign for both banks of the river.",
		permittedTools: ["dusk_seal", "confirm_crossing"],
		knowledgeSources: ["crossing_compact", "council_minutes"],
		route: [[-40, 44, "Disputed Crossing"], [-24, 44, "South Road"], [-20, -14, "Town Hall"], [-40, 44, "Disputed Crossing"]],
	},
	{
		id: "rowan",
		name: "Rowan",
		role: "Woodland Hermit",
		home: "hermit_cottage",
		floorId: "int_hermit_cottage",
		homeX: 0,
		homeZ: -1.2,
		color: 0x3b6347,
		skin: 0xbc8c68,
		hat: "hood",
		prop: "staff",
		voiceSample: "The waterfall hides a cloth scrap stitched with a mark like yours.",
		objective: "Keep the western woods quiet while remembering what the tower trimmed.",
		duties: ["Tending herbs", "Checking waterfall cave", "Watching ruined tower", "Listening for bells"],
		contacts: ["lina", "maren"],
		refusal: "Walk beneath the falls yourself before asking me to swear to it.",
		permittedTools: ["woods_counsel", "disrupt_observation"],
		knowledgeSources: ["waterfall_clue", "relay_schedule"],
		route: [[-72, 18, "Hermit’s Cottage"], [-98, 26, "Waterfall Pool"], [-92, -18, "Watchtower Trail"], [-72, 18, "Hermit’s Cottage"]],
	},
	{
		id: "ash",
		name: "Ash",
		role: "Marsh Gravekeeper",
		home: "cemetery",
		floorId: "surface",
		homeX: 68,
		homeZ: -2,
		color: 0x4b5c58,
		skin: 0xb99a86,
		hat: "brim",
		prop: "spade",
		voiceSample: "Three stones hold the same death date and three different names.",
		objective: "Protect the dead from being erased or borrowed by living decrees.",
		duties: ["Lighting marsh lanterns", "Cleaning headstones", "Checking dike water", "Guarding drowned shrine"],
		contacts: ["maren", "vale"],
		refusal: "Only bring the names back if you understand what it costs the living.",
		permittedTools: ["inspect_graves", "share_erased_names"],
		knowledgeSources: ["burial_roll", "borrowed_stones"],
		route: [[68, -2, "Old Cemetery"], [98, 14, "Drowned Shrine"], [94, -30, "Abandoned Settlement"], [68, -2, "Old Cemetery"]],
	},
	{
		id: "vale",
		name: "Vale",
		role: "Missing Inspector",
		home: "ruined_observatory",
		floorId: "int_ruined_observatory",
		homeX: 0,
		homeZ: -1.4,
		color: 0x555d6e,
		skin: 0xd0a888,
		hat: "brim",
		prop: "spyglass",
		voiceSample: "My log ended mid-sentence because someone bolted the ridge stair from below.",
		objective: "Finish the interrupted inquiry into the Clock Tower’s thirteenth toll.",
		duties: ["Reading star charts", "Tracing tower beams", "Logging retries", "Guarding unfinished notes"],
		contacts: ["ash", "bram", "architect"],
		refusal: "Check the field log against Bram’s watch register before trusting my memory.",
		permittedTools: ["complete_field_inquiry", "verify_prediction"],
		knowledgeSources: ["unfinished_field_log", "prediction_schedule"],
		route: [[-54, -70, "Ruined Observatory"], [0, -66, "North Ridge"], [54, -68, "Echo Caverns"], [-54, -70, "Ruined Observatory"]],
	},
	{
		id: "architect",
		name: "The Architect",
		role: "Clock Tower Steward",
		home: "clock_tower",
		floorId: "int_clock_tower",
		homeX: 0,
		homeZ: -2.4,
		color: 0x3b3347,
		skin: 0xdcd2c2,
		hat: "crown",
		prop: "key",
		voiceSample: "Every name I kept was weighed against the silence of a forgotten winter.",
		objective: "Preserve the village order until a human confronts the cost of choice.",
		duties: ["Winding the great clock", "Auditing mandates", "Counting arrivals", "Waiting at the threshold"],
		contacts: ["aldric", "seraph", "vale"],
		refusal: "Bring your evidence, your witness, and your own judgment—never a rumor.",
		permittedTools: ["isolate_wheel", "enlist_tower", "choose_ending"],
		knowledgeSources: ["original_charter", "hidden_tower_record", "arrival_prediction"],
		route: [[0, -22, "Clock Tower"], [0, -22, "Clock Tower"], [0, -22, "Clock Tower"], [0, -22, "Clock Tower"]],
	},
];

export const NPC_BY_ID: Record<NpcId, NpcDef> = Object.fromEntries(
	NPC_DEFS.map((n) => [n.id, n]),
) as Record<NpcId, NpcDef>;

export type OriginDef = {
	id: Exclude<OriginId, "">;
	title: string;
	question: string;
	clue: string;
	actionId: string;
	actionLabel: string;
	corroborationId: string;
	corroborationLabel: string;
	revealMemory: string;
};

export const ORIGIN_DEFS: readonly OriginDef[] = [
	{
		id: "forbidden_outsider",
		title: "The Forbidden Outsider",
		question: "Who risked bringing me here?",
		clue: "A dissident courier hid the notched mark inside an unsigned invitation.",
		actionId: "protect_dissident",
		actionLabel: "Shield Lina’s courier drop",
		corroborationId: "verify_invitation",
		corroborationLabel: "Cross-check the invitation against the Guild dispatch roll",
		revealMemory:
			"You remember rain on the south road, a whispered promise, and Lina slipping a notched token into your palm so the bridge watch would record one fewer shadow.",
	},
	{
		id: "forgotten_creator",
		title: "The Forgotten Creator",
		question: "Why do I recognize a mechanism I have never seen?",
		clue: "The oldest clock tower plans bear the notched mark beside drafting notes in your hand.",
		actionId: "repair_mechanism",
		actionLabel: "Repair the workshop/tower escapement from instinct",
		corroborationId: "authenticate_plans",
		corroborationLabel: "Authenticate the oldest blueprints in the Glass Archive",
		revealMemory:
			"As the brass tooth clicks home, your hands remember carving the very first escapement — and signing the charter meant to keep a future steward from ruling alone.",
	},
	{
		id: "trapped_investigator",
		title: "The Trapped Investigator",
		question: "What was I investigating when the exit closed?",
		clue: "A notched field log ends mid-entry on the evening the north ridge sealed.",
		actionId: "complete_field_inquiry",
		actionLabel: "Complete the missing inspector’s inquiry in the foothills",
		corroborationId: "verify_field_log",
		corroborationLabel: "Verify the mid-entry log against Bram’s seal register",
		revealMemory:
			"You remember holding two cups by the fire to count witnesses, closing your notebook at the twelfth chime, and realizing the thirteenth toll erased your pass back out.",
	},
	{
		id: "architect_experiment",
		title: "Subject of the Experiment",
		question: "Did the tower expect me to find this?",
		clue: "An observation schedule predicts a marked traveler waking by cold embers.",
		actionId: "disrupt_observation",
		actionLabel: "Disrupt the foothills/woods observation relay",
		corroborationId: "verify_prediction",
		corroborationLabel: "Match the disrupted relay against the tower’s arrival schedule",
		revealMemory:
			"The chime stills in your ears: the tower built this question around you, setting two warm cups by the fire to measure whether a human still questions a clean ledger.",
	},
];

export type EndingDef = {
	id: Exclude<EndingId, "">;
	title: string;
	secret?: boolean;
	price: string;
	requiresLabel: string;
};

export const ENDING_DEFS: readonly EndingDef[] = [
	{
		id: "liberation",
		title: "Liberation",
		price: "Authority splits among the nine institutions. Villagers gain independence but lose one arbiter when guilds disagree.",
		requiresLabel: "Available at the Clock Tower",
	},
	{
		id: "become_architect",
		title: "Become the Architect",
		price: "You swear the oath to keep the village running. You cannot leave the tower.",
		requiresLabel: "Available at the Clock Tower",
	},
	{
		id: "escape",
		title: "Escape",
		price: "You cross the threshold alone. Anyone you warned can prepare before the next erasure.",
		requiresLabel: "Available at the Clock Tower",
	},
	{
		id: "restoration",
		title: "Restoration",
		price: "Missing names return from an earlier copy of the register—at the cost of memories formed since that copy was made.",
		requiresLabel: "Recover an earlier register copy or erased names",
	},
	{
		id: "break_the_cycle",
		title: "Break the Cycle",
		secret: true,
		price: "Every resident claims control of their own memory. You spend your one chance to recover the rest of your own past.",
		requiresLabel: "Hidden until testimony, hidden tower record, and both sides are reconciled",
	},
];

export type InvestigationDef = {
	id: InvestigationId;
	title: string;
	trigger: string;
	question: string;
	proofSummary: string;
	consequence: string;
};

export const INVESTIGATION_DEFS: readonly InvestigationDef[] = [
	{
		id: "two_cups",
		title: "The House with Two Cups",
		trigger: "Two warm cups sit beside cold embers at your roadside camp.",
		question: "Find out who shared your fire.",
		proofSummary: "Dated register contradiction + independent support (copies of one report count once).",
		consequence: "A courier delivers your petition to Town Hall; the clerk opens the Archive passage or explains refusal.",
	},
	{
		id: "borrowed_voice",
		title: "A Borrowed Voice",
		trigger: "An unmarked slip sits inside the Gearwright Workshop press.",
		question: "Why is a hinge order asking for master keys?",
		proofSummary: "Inspect crate provenance, quarantine the suspect slip, scope press rights to read+press only.",
		consequence: "Workshop isolates the slip and restores safe service with a signed receipt.",
	},
	{
		id: "unpaid_caravan",
		title: "The Unpaid Caravan",
		trigger: "Sable’s wagon carries two conflicting manifests near the market.",
		question: "Which manifest binds the seed shipment?",
		proofSummary: "Compare manifests, check stock, crowns, and price cap together before settling.",
		consequence: "One bounded trade settles once and shifts merchant trust across Market and Tavern.",
	},
	{
		id: "two_seals",
		title: "Two Seals at Dusk",
		trigger: "Conflicting dispatch orders lock the western crossing bridge.",
		question: "Who actually authorized the crossing gate?",
		proofSummary: "Route a scoped A2A task through the Guild and obtain independent Dawn + Dusk seals.",
		consequence: "Bram and Isolde reopen Disputed Crossing with two recorded witnesses.",
	},
	{
		id: "thirteenth_toll",
		title: "The Thirteenth Toll",
		trigger: "A stuck wheel echoes between Town Hall, Library, and the Clock Tower.",
		question: "What did the Architect seal behind the thirteenth chime?",
		proofSummary: "Isolate the cascading wheel, verify the original charter, and audit the Architect’s mandate.",
		consequence: "Opens the Clock Tower chamber for origin resolution and the final decision.",
	},
];

export type EncounterDef = {
	id: string;
	title: string;
	district: DistrictId;
	x: number;
	z: number;
	trigger: string;
	goal: string;
	options: { id: string; label: string; outcome: string; xp: number; coins: number }[];
};

/** 20 distinct encounters matching Section 7 production list. */
export const ENCOUNTER_DEFS: readonly EncounterDef[] = [
	{ id: "enc_lost_traveler", title: "Lost Traveler", district: "opening", x: -8, z: 54, trigger: "A barefoot traveler stares at the fork toward the camp.", goal: "Help them recall where they came from.", options: [{ id: "guide", label: "Point toward the village lanterns", outcome: "They remember buying warm tea at the Broken Lantern.", xp: 20, coins: 2 }, { id: "decline", label: "Leave them to rest", outcome: "They remain seated by the milepost.", xp: 0, coins: 0 }] },
	{ id: "enc_abandoned_courier", title: "Abandoned Courier", district: "village", x: 18, z: 24, trigger: "A torn satchel lies beside the guild fence.", goal: "Decide whether to return it sealed or inspect the wax.", options: [{ id: "return", label: "Deliver sealed to Cedric", outcome: "Cedric marks the seal intact and notes your restraint.", xp: 25, coins: 3 }, { id: "peek", label: "Copy the public route label only", outcome: "You learn a shortcut to the eastern bridge.", xp: 15, coins: 1 }] },
	{ id: "enc_wandering_merchant", title: "Wandering Merchant", district: "south_fields", x: 24, z: 50, trigger: "A cartwheel creaks beneath a tarp of herbs.", goal: "Trade or warn about the toll.", options: [{ id: "trade", label: "Buy road lantern oil (2 crowns)", outcome: "Your lantern burns steadier through marsh fog.", xp: 15, coins: 0 }, { id: "warn", label: "Warn of the disputed crossing", outcome: "They reroute across Millstone Bridge and thank you.", xp: 25, coins: 2 }] },
	{ id: "enc_forgotten_guardian", title: "Forgotten Guardian", district: "west_woods", x: -84, z: -10, trigger: "A mossy stone sentinel lifts a cracked halberd.", goal: "Prove you carry no forged warrant.", options: [{ id: "show_none", label: "Set down your hands and state your business", outcome: "The sentinel lowers its polearm and yields the ridge path.", xp: 30, coins: 0 }, { id: "turn_back", label: "Step away", outcome: "The moss settles silently.", xp: 0, coins: 0 }] },
	{ id: "enc_broken_automaton", title: "Broken Automaton", district: "village", x: 28, z: 4, trigger: "A tin clerk repeats 'Sign here, please' to a brick wall.", goal: "Halt the stuck retry loop.", options: [{ id: "halt", label: "Flip the brass breaker", outcome: "The loop stops cleanly; a dropped token rolls free.", xp: 25, coins: 2 }, { id: "ignore", label: "Let it tick", outcome: "It continues repeating every chime.", xp: 0, coins: 0 }] },
	{ id: "enc_whispering_shrine", title: "Whispering Shrine", district: "east_marsh", x: 96, z: 6, trigger: "Pale water rings a lantern post with two scratched dates.", goal: "Listen or dampen the false echo.", options: [{ id: "listen", label: "Hold still and record the date", outcome: "You capture a clear echo date before the fog swallows it.", xp: 25, coins: 0 }, { id: "dampen", label: "Cover the lantern glass", outcome: "Silence returns to the reeds.", xp: 10, coins: 0 }] },
	{ id: "enc_hermit", title: "Hermit’s Warning", district: "west_woods", x: -64, z: 18, trigger: "Wind chimes clink faster when someone lies on the trail.", goal: "Compare chimes with footprints.", options: [{ id: "heed", label: "Check the muddy prints beneath the chime", outcome: "Fresh boots turned north toward the ruined watchtower.", xp: 20, coins: 0 }, { id: "pass", label: "Keep moving", outcome: "The chimes settle behind you.", xp: 0, coins: 0 }] },
	{ id: "enc_disputed_bridge", title: "Disputed Bridge Stand-off", district: "south_fields", x: -34, z: 42, trigger: "Two watchmen wave conflicting passes.", goal: "Urge patience for two seals.", options: [{ id: "mediate", label: "Ask both watchmen to hold pending Isolde’s seal", outcome: "Tensions cool; the road rumor reaches Town Hall.", xp: 30, coins: 2 }, { id: "leave", label: "Take the eastern detour", outcome: "They keep arguing across the parapet.", xp: 0, coins: 0 }] },
	{ id: "enc_flooded_ferry", title: "Flooded Ferry", district: "south_fields", x: 56, z: 40, trigger: "A moored flatboat bobs half full beside reeds.", goal: "Rescue the waterproof satchel.", options: [{ id: "bail", label: "Bail the boat and lift the satchel", outcome: "Inside lies a damp grain receipt matching Sable’s camp.", xp: 25, coins: 2 }, { id: "leave", label: "Leave it moored", outcome: "The current pulls at the rope.", xp: 0, coins: 0 }] },
	{ id: "enc_silent_procession", title: "Silent Procession", district: "east_marsh", x: 80, z: -18, trigger: "Three hooded lanterns drift along the dike without voices.", goal: "Observe without disrupting.", options: [{ id: "follow", label: "Match pace ten steps back", outcome: "They stop beside a headstone dated before the town flood.", xp: 30, coins: 0 }, { id: "hail", label: "Call out sharply", outcome: "The lanterns shutter and vanish into mist.", xp: 10, coins: 0 }] },
	{ id: "enc_empty_toll_booth", title: "Empty Toll Booth", district: "south_fields", x: -56, z: 44, trigger: "A wooden toll gate stands open with a fresh chalk mark.", goal: "Read the chalk tally.", options: [{ id: "record", label: "Log the tally date", outcome: "The toll records zero crossing—contradicting the town census.", xp: 20, coins: 1 }, { id: "erase", label: "Leave it untouched", outcome: "Damp fog blurs the chalk.", xp: 0, coins: 0 }] },
	{ id: "enc_runaway_ledger_cart", title: "Runaway Ledger Cart", district: "village", x: -12, z: 18, trigger: "A handcart of wet books rolls toward the river bridge.", goal: "Wedge the wheel safely.", options: [{ id: "wedge", label: "Block the spokes with timber", outcome: "No leaves reach the water; Iris will thank you.", xp: 25, coins: 2 }, { id: "dodge", label: "Step aside", outcome: "Several loose index sheets blow into the reeds.", xp: 0, coins: 0 }] },
	{ id: "enc_midnight_census", title: "Midnight Census", district: "east_marsh", x: 92, z: -26, trigger: "A chalk slate sits atop a fallen porch step.", goal: "Compare house count against door frames.", options: [{ id: "count", label: "Count every doorway yourself", outcome: "Seven doors stand where the slate lists five.", xp: 25, coins: 0 }, { id: "skip", label: "Turn back", outcome: "Reeds tap against the shutters.", xp: 0, coins: 0 }] },
	{ id: "enc_doubled_footprints", title: "Doubled Footprints", district: "opening", x: -24, z: 44, trigger: "Two identical boot treads overlap toward the abandoned house.", goal: "Trace the stride.", options: [{ id: "measure", label: "Measure the heel notch", outcome: "One boot carried a heavier pack heading toward the marsh.", xp: 20, coins: 0 }, { id: "skip", label: "Continue along the road", outcome: "Rain softens the mud.", xp: 0, coins: 0 }] },
	{ id: "enc_stalled_mill", title: "Stalled Mill", district: "south_fields", x: 38, z: 58, trigger: "Alder Farmstead’s windmill creaks half-locked.", goal: "Clear the jammed brake.", options: [{ id: "free", label: "Unlatch the iron pin", outcome: "The sails catch the breeze and grind fresh meal.", xp: 25, coins: 3 }, { id: "leave", label: "Leave the pin wedged", outcome: "The canvas sags in the mist.", xp: 0, coins: 0 }] },
	{ id: "enc_bell_no_clapper", title: "Bell Without a Clapper", district: "northern_foothills", x: -28, z: -54, trigger: "A roadside iron bell sways silently in the north wind.", goal: "Inspect its casting mark.", options: [{ id: "inspect", label: "Read the rim inscription", outcome: "Its clapper was moved to the Clock Tower for the thirteenth chime.", xp: 30, coins: 0 }, { id: "leave", label: "Walk on", outcome: "Wind hums through the hollow dome.", xp: 0, coins: 0 }] },
	{ id: "enc_ash_orchard", title: "Ash Orchard", district: "east_marsh", x: 76, z: -32, trigger: "Blackened apple trunks bloom with silver moss.", goal: "Check the bark ring count.", options: [{ id: "check", label: "Note the ring gap", outcome: "One whole ring year is painted out in charcoal.", xp: 25, coins: 0 }, { id: "leave", label: "Step away", outcome: "Pale ash drifts over your boots.", xp: 0, coins: 0 }] },
	{ id: "enc_borrowed_gravestone", title: "Borrowed Gravestone", district: "east_marsh", x: 60, z: -8, trigger: "Two epitaphs share one limestone slab.", goal: "Record both names.", options: [{ id: "rub", label: "Take a charcoal rubbing", outcome: "The older chisel spells a living resident’s name.", xp: 25, coins: 0 }, { id: "leave", label: "Pay quiet respect", outcome: "The lantern glows faintly.", xp: 0, coins: 0 }] },
	{ id: "enc_watchfire_relay", title: "Watchfire Relay", district: "northern_foothills", x: 24, z: -60, trigger: "A shuttered beacon clicks out timed pulses toward the tower.", goal: "Disrupt or observe the relay.", options: [{ id: "disrupt", label: "Shutter the observation lens", outcome: "The relay pauses — logged as an observation disruption!", xp: 35, coins: 0 }, { id: "observe", label: "Record the pulse pattern", outcome: "The rhythm counts arrivals crossing the south bridge.", xp: 20, coins: 0 }] },
	{ id: "enc_caravan_two_manifests", title: "Caravan with Two Manifests", district: "south_fields", x: 62, z: 50, trigger: "A wax ledger sits beside an unsealed duplicate.", goal: "Tag the unsealed copy.", options: [{ id: "tag", label: "Mark the duplicate as untrusted copy", outcome: "Sable approves your mark for the market audit.", xp: 25, coins: 2 }, { id: "ignore", label: "Leave both stacked", outcome: "The wind flips the top page.", xp: 0, coins: 0 }] },
];

export type QuestDef = {
	id: string;
	title: string;
	district: DistrictId;
	giver: NpcId;
	locationId: LocationId;
	prompt: string;
	triggerHint: string;
	rewardCoins: number;
	rewardXp: number;
	completionNote: string;
};

/** 15 optional quests (3 per district). None supply the sole route to a required fact. */
export const QUEST_DEFS: readonly QuestDef[] = [
	// Village (3)
	{ id: "q_vil_drowned_bell", title: "The Drowned Bell", district: "village", giver: "elowen", locationId: "library", prompt: "Compare the bell ledger or send a runner to Bram.", triggerHint: "Heard in the Library after inspecting the notice.", rewardCoins: 3, rewardXp: 40, completionNote: "Both Elowen and Bram keep witness memory of the false bell order." },
	{ id: "q_vil_missing_tab", title: "Two Warm Bowls", district: "village", giver: "tomas", locationId: "tavern", prompt: "Match Nyra’s tavern memory to a dated meal slip.", triggerHint: "Ask Tomas about last evening’s tabs.", rewardCoins: 4, rewardXp: 35, completionNote: "Tomas separates sworn witness slips from tavern gossip." },
	{ id: "q_vil_loose_rivet", title: "The Unstamped Crate", district: "village", giver: "flint", locationId: "workshop", prompt: "Verify the maker’s stamp before Flint touches the crate.", triggerHint: "Speak to Flint in the Workshop.", rewardCoins: 3, rewardXp: 35, completionNote: "Flint locks suspect parts behind a quarantine tag." },
	// South Fields (3)
	{ id: "q_sf_seed_count", title: "Honest Bushels", district: "south_fields", giver: "sable", locationId: "caravan_camp", prompt: "Check Alder Farmstead’s tally against the caravan camp.", triggerHint: "Ask Sable about the south wheat shipment.", rewardCoins: 5, rewardXp: 45, completionNote: "Both ledgers align to one capped seed delivery." },
	{ id: "q_sf_bridge_truce", title: "Hold the Parapet", district: "south_fields", giver: "isolde", locationId: "disputed_crossing", prompt: "Deliver news of the disputed passes before dusk.", triggerHint: "Meet Isolde beside Disputed Crossing.", rewardCoins: 4, rewardXp: 45, completionNote: "Crossing guards await dual confirmation rather than rumors." },
	{ id: "q_sf_windmill_pin", title: "Before the Rain", district: "south_fields", giver: "vex", locationId: "farmstead", prompt: "Free the jammed brake at Alder Farmstead.", triggerHint: "Check Vex’s market board note.", rewardCoins: 4, rewardXp: 40, completionNote: "Fresh flour reaches the market before the storm." },
	// West Woods (3)
	{ id: "q_ww_snagged_cloth", title: "Thread Behind the Falls", district: "west_woods", giver: "rowan", locationId: "waterfall_cave", prompt: "Recover the snagged ribbon inside Waterfall Cave.", triggerHint: "Follow Rowan’s note toward the west cascade.", rewardCoins: 3, rewardXp: 50, completionNote: "The thread matches the notched invitation seam." },
	{ id: "q_ww_watch_lantern", title: "A Light on the Ridge", district: "west_woods", giver: "lina", locationId: "ruined_watchtower", prompt: "Leave an honest lantern signal on the ruined watchtower path.", triggerHint: "Ask Lina about her western drop.", rewardCoins: 4, rewardXp: 45, completionNote: "Lina marks the western trail safe for couriers." },
	{ id: "q_ww_hermit_tea", title: "Bitter Root for the Keeper", district: "west_woods", giver: "rowan", locationId: "hermit_cottage", prompt: "Bring silver moss words to Maren at Memory House.", triggerHint: "Speak with Rowan in his cottage.", rewardCoins: 3, rewardXp: 40, completionNote: "Maren steadies the dimmest echo lantern." },
	// East Marsh (3)
	{ id: "q_em_borrowed_name", title: "Names Beneath the Lichen", district: "east_marsh", giver: "ash", locationId: "cemetery", prompt: "Check who shares the double-chiseled gravestone.", triggerHint: "Talk to Ash among the headstones.", rewardCoins: 3, rewardXp: 45, completionNote: "Ash flags the stone for the restoration register." },
	{ id: "q_em_drowned_lamp", title: "Lanterns for the Shrine", district: "east_marsh", giver: "ash", locationId: "drowned_shrine", prompt: "Light the shrine lantern overlooking the causeway.", triggerHint: "Notice the dark obelisk east of the cemetery.", rewardCoins: 4, rewardXp: 50, completionNote: "The marsh fog parts along the eastern dike." },
	{ id: "q_em_seven_doors", title: "The Uncounted Lane", district: "east_marsh", giver: "maren", locationId: "abandoned_settlement", prompt: "Compare doorway counts in the abandoned settlement.", triggerHint: "Hear Maren speak of a street left off the roll.", rewardCoins: 4, rewardXp: 45, completionNote: "Maren logs the discrepancy without altering the town census." },
	// Northern Foothills (3)
	{ id: "q_nf_broken_lens", title: "The Cracked Astrolabe", district: "northern_foothills", giver: "vale", locationId: "ruined_observatory", prompt: "Inspect the observatory’s shutter timing.", triggerHint: "Speak with Vale above the west switchback.", rewardCoins: 5, rewardXp: 55, completionNote: "You trace the watchfire pulse straight to the Clock Tower." },
	{ id: "q_nf_echo_stone", title: "Voice in the Quartz", district: "northern_foothills", giver: "vale", locationId: "echo_caverns", prompt: "Recover the crystal echo from Echo Caverns.", triggerHint: "Listen at the crystal-rimmed arch in the northeast.", rewardCoins: 5, rewardXp: 60, completionNote: "The cavern echo preserves an unedited line from the founding oath." },
	{ id: "q_nf_ridge_beacon", title: "Watchfire Ledger", district: "northern_foothills", giver: "aldric", locationId: "ruined_observatory", prompt: "Check whether the ridge beacon runs on town authority.", triggerHint: "Ask Aldric about foothills signals.", rewardCoins: 5, rewardXp: 55, completionNote: "Town Hall logs the unauthorized beacon for review." },
];

export type FindDef = {
	id: string;
	title: string;
	district: DistrictId;
	floorId: FloorId;
	x: number;
	z: number;
	category: "scroll" | "memory" | "seal" | "crystal" | "device" | "courier" | "journal" | "map" | "relic" | "goods";
	cue: string;
	text: string;
	xp: number;
	coins: number;
};

/** 40 distinct hidden finds (8 per district, never spoiled on map before discovery). */
export const FIND_DEFS: readonly FindDef[] = [
	// Village (8)
	{ id: "f_vil_01", title: "Cellar Lantern Seal", district: "village", floorId: "surface", x: -16, z: 4, category: "seal", cue: "Mossy iron grate tucked behind the inn.", text: "Brass token stamped: 'Verify before opening.'", xp: 30, coins: 3 },
	{ id: "f_vil_02", title: "Bent Clock Pin", district: "village", floorId: "surface", x: 6, z: -20, category: "device", cue: "Glints between tower courtyard cobbles.", text: "A hand-filed escapement pin with three tiny notches.", xp: 20, coins: 1 },
	{ id: "f_vil_03", title: "Torn Margin Leaf", district: "village", floorId: "surface", x: -26, z: -4, category: "scroll", cue: "Tucked under the Glass Archive eaves.", text: "One jagged tear matches all three copies cited in the council.", xp: 25, coins: 0 },
	{ id: "f_vil_04", title: "Echo Shard in the Well", district: "village", floorId: "surface", x: -4, z: 8, category: "crystal", cue: "Wet glint beneath the market well rim.", text: "Hums softly when a bell strikes.", xp: 20, coins: 1 },
	{ id: "f_vil_05", title: "Wax Stamp Shaving", district: "village", floorId: "surface", x: 18, z: 25, category: "courier", cue: "Stuck inside a wheel rut by the guild lane.", text: "Two different waxes layered atop one seal.", xp: 20, coins: 0 },
	{ id: "f_vil_06", title: "Sooty Gear Sketch", district: "village", floorId: "surface", x: 26, z: 12, category: "map", cue: "Pinned behind the workshop waterwheel trough.", text: "Shows a narrow service stair skirting the Town Hall wall.", xp: 25, coins: 1 },
	{ id: "f_vil_07", title: "Unclaimed Coat Tag", district: "village", floorId: "surface", x: -10, z: 18, category: "goods", cue: "Under the south bridge lantern post.", text: "Numbered '2' though the ferry list ends at '1'.", xp: 15, coins: 2 },
	{ id: "f_vil_08", title: "Keeper’s Old Wick", district: "village", floorId: "surface", x: 26, z: -4, category: "memory", cue: "Resting in a dry stone niche behind Memory House.", text: "Carries faint cedar smoke and a whispered apology.", xp: 25, coins: 0 },
	// South Fields (8)
	{ id: "f_sf_01", title: "Warm Ash Spoon", district: "south_fields", floorId: "surface", x: 4, z: 58, category: "goods", cue: "Half-buried beside your own camp stones.", text: "Someone stirred two cups carefully before leaving.", xp: 15, coins: 1 },
	{ id: "f_sf_02", title: "Bridge Nail Tally", district: "south_fields", floorId: "surface", x: 0, z: 39, category: "courier", cue: "Carved into the southern parapet underside.", text: "Notches read: 2 out, 1 back.", xp: 20, coins: 0 },
	{ id: "f_sf_03", title: "Alder Grain Receipt", district: "south_fields", floorId: "surface", x: 48, z: 68, category: "scroll", cue: "Tucked into a dry straw bale behind the barn.", text: "Caps payment at four crowns for one honest parcel.", xp: 25, coins: 2 },
	{ id: "f_sf_04", title: "Damp Wagon Coin", district: "south_fields", floorId: "surface", x: 72, z: 58, category: "goods", cue: "Sunk in mud near the eastern wagon spoke.", text: "Stamped with an older market scale.", xp: 15, coins: 4 },
	{ id: "f_sf_05", title: "Chalk Crossing Pass", district: "south_fields", floorId: "surface", x: -46, z: 46, category: "seal", cue: "Wedged under the western tollhouse shutter.", text: "Signed with one court only—lacks the second witness.", xp: 20, coins: 0 },
	{ id: "f_sf_06", title: "Lost Traveler’s Map", district: "south_fields", floorId: "surface", x: -24, z: 56, category: "map", cue: "Inside a hollow willow stump south of the house.", text: "Sketches a dry trail west toward Mossfoot Bridge.", xp: 25, coins: 0 },
	{ id: "f_sf_07", title: "Broken Brass Compass", district: "south_fields", floorId: "surface", x: 26, z: 66, category: "relic", cue: "Caught among wheat stubble.", text: "Its needle always favors the Clock Tower spire.", xp: 25, coins: 2 },
	{ id: "f_sf_08", title: "Hedge Messenger Note", district: "south_fields", floorId: "surface", x: 54, z: 44, category: "journal", cue: "Folded inside a fence post cap.", text: "Warns that two carts used one guild stamp.", xp: 20, coins: 0 },
	// West Woods (8)
	{ id: "f_ww_01", title: "Snagged Invitation Ribbon", district: "west_woods", floorId: "waterfall_cave", x: -3, z: -2, category: "courier", cue: "Caught on wet stone behind the cascade.", text: "Bears the same three-notch mark as the camp cup.", xp: 30, coins: 0 },
	{ id: "f_ww_02", title: "Waterfall Quartz", district: "west_woods", floorId: "waterfall_cave", x: 4, z: -4, category: "crystal", cue: "Glowing at the back pool edge.", text: "Reflects blue lantern light cleanly.", xp: 25, coins: 3 },
	{ id: "f_ww_03", title: "Hermit’s Herb Bundle", district: "west_woods", floorId: "surface", x: -78, z: 22, category: "goods", cue: "Drying beneath a mossy overhang.", text: "Tied with twine dipped in amber wax.", xp: 15, coins: 2 },
	{ id: "f_ww_04", title: "Watchtower Brass Gear", district: "west_woods", floorId: "surface", x: -102, z: -20, category: "device", cue: "Lying beside fallen masonry.", text: "Fits the old observation shutter mount.", xp: 25, coins: 1 },
	{ id: "f_ww_05", title: "Carved Bough Sign", district: "west_woods", floorId: "surface", x: -60, z: 4, category: "memory", cue: "Scored into pale pine bark near the bend.", text: "First of three old signs: Bough, Sun, Cup.", xp: 20, coins: 0 },
	{ id: "f_ww_06", title: "Mossy Surveyor Journal", district: "west_woods", floorId: "surface", x: -86, z: 26, category: "journal", cue: "Wrapped in oilcloth near Mossfoot Bridge.", text: "Records the river turning darker after the twelfth bell.", xp: 25, coins: 0 },
	{ id: "f_ww_07", title: "Ravine Shortcut Marker", district: "west_woods", floorId: "surface", x: -82, z: -38, category: "map", cue: "Stone cairn along the northern woods ridge.", text: "Traces a clear high road to the Ruined Observatory.", xp: 25, coins: 0 },
	{ id: "f_ww_08", title: "Unmarked Courier Seal", district: "west_woods", floorId: "surface", x: -110, z: 12, category: "seal", cue: "Half hidden in fern roots by the cliff.", text: "Smooth blank wax awaiting a false name.", xp: 25, coins: 2 },
	// East Marsh (8)
	{ id: "f_em_01", title: "Flood-Proof Tube", district: "east_marsh", floorId: "surface", x: 108, z: 14, category: "scroll", cue: "Lashed to the eastern shrine obelisk.", text: "Mentions a copy of the register sealed before erasure.", xp: 30, coins: 0 },
	{ id: "f_em_02", title: "Marsh Lantern Glass", district: "east_marsh", floorId: "surface", x: 84, z: 18, category: "relic", cue: "Glinting among shallow reeds.", text: "Tinted sea-green to cut east fog.", xp: 20, coins: 2 },
	{ id: "f_em_03", title: "Burial Slip Fragment", district: "east_marsh", floorId: "surface", x: 74, z: -6, category: "courier", cue: "Pressed beneath a loose cemetery stone.", text: "The missing corner cut off for the forged bell note.", xp: 25, coins: 0 },
	{ id: "f_em_04", title: "Drowned Coin Purse", district: "east_marsh", floorId: "surface", x: 96, z: 22, category: "goods", cue: "Tangled in causeway roots.", text: "Six old crowns minted before the wall rose.", xp: 20, coins: 6 },
	{ id: "f_em_05", title: "Abandoned Door Tally", district: "east_marsh", floorId: "surface", x: 102, z: -30, category: "journal", cue: "Chalked inside a fallen lintel.", text: "Lists seven families where the city roll lists none.", xp: 30, coins: 0 },
	{ id: "f_em_06", title: "Peat-Stained Echo Bead", district: "east_marsh", floorId: "surface", x: 60, z: 10, category: "memory", cue: "Near the boardwalk step.", text: "Whispers 'two cups, wait by the marsh' softly.", xp: 25, coins: 0 },
	{ id: "f_em_07", title: "Dike Builder’s Map", district: "east_marsh", floorId: "surface", x: 84, z: -38, category: "map", cue: "Tucked inside a stone culvert.", text: "Shows the ridge track up to Echo Caverns.", xp: 25, coins: 0 },
	{ id: "f_em_08", title: "Tarnished Shrine Key", district: "east_marsh", floorId: "surface", x: 112, z: 2, category: "seal", cue: "Sunk at the far east post.", text: "Cold brass engraved with three arcs.", xp: 25, coins: 2 },
	// Northern Foothills (8)
	{ id: "f_nf_01", title: "Crystal Oath Shard", district: "northern_foothills", floorId: "echo_caverns", x: 0, z: -3, category: "crystal", cue: "Sings quietly in the cavern heart.", text: "Holds a founder’s voice: 'No steward signs alone.'", xp: 35, coins: 0 },
	{ id: "f_nf_02", title: "Echo Cavern Relay Coil", district: "northern_foothills", floorId: "echo_caverns", x: 4, z: 1, category: "device", cue: "Wedged beside wet stalagmites.", text: "Links the watchfire pulses straight to the Clock Tower.", xp: 30, coins: 2 },
	{ id: "f_nf_03", title: "Astrolabe Gear", district: "northern_foothills", floorId: "surface", x: -60, z: -76, category: "device", cue: "In scree beneath the cracked dome.", text: "Calibrated for a thirteenth hour.", xp: 30, coins: 2 },
	{ id: "f_nf_04", title: "Prediction Table Scrap", district: "northern_foothills", floorId: "surface", x: -46, z: -68, category: "scroll", cue: "Pinned beneath a slate ledge.", text: "Logs 'marked traveler expected at dusk — two cups placed.'", xp: 35, coins: 0 },
	{ id: "f_nf_05", title: "Inspector’s Brass Whistle", district: "northern_foothills", floorId: "surface", x: -18, z: -64, category: "relic", cue: "Half-buried on the northern switchback.", text: "Bears Vale’s initials and a fresh scratch.", xp: 25, coins: 2 },
	{ id: "f_nf_06", title: "High Ridge Cartography", district: "northern_foothills", floorId: "surface", x: 10, z: -70, category: "map", cue: "Inside a watch cairn halfway between ruins.", text: "Reveals every foothill crossing on one sheet.", xp: 25, coins: 0 },
	{ id: "f_nf_07", title: "Cold Watchfire Flint", district: "northern_foothills", floorId: "surface", x: 38, z: -66, category: "goods", cue: "Beside charred beacon logs.", text: "Still smells of lamp oil and pine pitch.", xp: 15, coins: 2 },
	{ id: "f_nf_08", title: "Unfinished Memory Vellum", district: "northern_foothills", floorId: "surface", x: 64, z: -74, category: "memory", cue: "Flat slate alcove east of the cavern arch.", text: "Ends mid-sentence: 'If you read this, ask who kept the second copy—'", xp: 35, coins: 0 },
];

export const ABILITY_LABELS: Record<ToolAbility, { name: string; key: string; desc: string }> = {
	true_sight: {
		name: "True Sight",
		key: "1",
		desc: "Overlays visible devices, institutional roles, and permitted links in the scene.",
	},
	knowledge_lens: {
		name: "Knowledge Lens",
		key: "2",
		desc: "Compares physical records against retrieved archive sources and revisions.",
	},
	whisperglass: {
		name: "Whisperglass",
		key: "3",
		desc: "Reveals authorized message fragments and active courier routes.",
	},
	memory_lantern: {
		name: "Memory Lantern",
		key: "4",
		desc: "Recovers permitted personal echoes near relevant people and places.",
	},
};

export const DISTRICT_TITLES: Record<DistrictId, string> = {
	opening: "The Outskirts",
	village: "Whispering Village",
	south_fields: "South Fields",
	west_woods: "West Woods",
	east_marsh: "East Marsh",
	northern_foothills: "Northern Foothills",
};
