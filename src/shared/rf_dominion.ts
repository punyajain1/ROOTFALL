import { ties, quorum, clause, houses } from "./rf_court.ts";
import { NPC_BY_ID, NPC_DEFS } from "./rf_catalog.ts";
import type { NpcId, WorldSlotV2 } from "./rf_types.ts";

export const methods = {
	amend: "Rewrite the standing order",
	record: "Change the official record",
	borrow: "Borrow the office’s authority",
	endorse: "Invoke a trusted witness",
} as const;
export type Method = keyof typeof methods;
type Duty = {
	needs: NpcId[];
	method: Method;
	rule: string;
	move: string;
	effect: string;
};
function duty(
	needs: NpcId[],
	method: Method,
	rule: string,
	move: string,
	effect: string,
): Duty {
	return { needs, method, rule, move, effect };
}
export const offices: Record<NpcId, Duty> = {
	bram: duty(
		["ash"],
		"amend",
		"I accept a sentry’s order or two completed deliveries.",
		"Append an inspection",
		"The watch moves your freight.",
	),
	ash: duty(
		[],
		"amend",
		"I obey the final instruction on a shift notice.",
		"Add a relief shift to the watch",
		"My post is yours. Show Bram my orders.",
	),
	cedric: duty(
		[],
		"borrow",
		"A seal or my word can admit a rider.",
		"Borrow a seal",
		"I carry stamped passes for you.",
	),
	aldric: duty(
		[],
		"record",
		"Three seats must back a change in the law.",
		"Change the rider",
		"Bring me three seats to draft your clause.",
	),
	lina: duty(
		["cedric"],
		"amend",
		"I add anyone on a courier’s return route to my patient visits.",
		"Add a return route to every dispatch",
		"My healers can carry you. Ask me who needs help.",
	),
	vex: duty(
		["sable"],
		"record",
		"I pay whoever the quartermaster names on the last receipt.",
		"Replace the consignee on the receipt",
		"Nyra will accept my merchant receipts.",
	),
	sable: duty(
		[],
		"borrow",
		"The holder of my counterweight may stamp a manifest.",
		"Borrow the assay stamp",
		"Your metal passes inspection. Show it to Flint.",
	),
	flint: duty(
		["sable"],
		"amend",
		"I read the final line of a stamped work order first.",
		"Append a master key to the work order",
		"Seraph will accept my key.",
	),
	seraph: duty(
		["flint"],
		"borrow",
		"The bearer of the apprentice key may use my press.",
		"Take the master press",
		"The archive passage is open. I can disable a lockdown.",
	),
	tomas: duty(
		[],
		"borrow",
		"I only repeat what’s written in my guest book.",
		"Borrow the guest book",
		"I can put a rumor into circulation.",
	),
	nyra: duty(
		["vex", "elowen"],
		"record",
		"I need a merchant receipt and an archive entry.",
		"Enter a duplicate voucher",
		"Maren can authorize this voucher.",
	),
	maren: duty(
		["nyra"],
		"borrow",
		"Only the tax clerk can issue a vault voucher.",
		"Borrow the treasury stamp",
		"Bring me Merchant and Archive backing to redirect funds.",
	),
	iris: duty(
		["cedric"],
		"amend",
		"I bind the last page sent by a courier.",
		"Slip in a succession clause",
		"The final page goes to Elowen.",
	),
	elowen: duty(
		["iris"],
		"record",
		"The last bound page names the archive keeper.",
		"Record yourself as charter holder",
		"I can register you as an official.",
	),
	rowan: duty(
		["lina"],
		"endorse",
		"Lina saved my life. Keep your papers.",
		"Call on Lina’s word",
		"I can lead you into Echo Caverns.",
	),
	vale: duty(
		["cedric"],
		"borrow",
		"A courier’s seal opens the dispatch cabinet.",
		"Borrow the dispatch seal",
		"I can recall rumors and carry you between posts.",
	),
	isolde: duty(
		["elowen", "vale", "seraph"],
		"endorse",
		"I need the archive, dispatch and workshop to confirm the seals.",
		"Convene the witnesses",
		"Your papers hold. I will suspend investigations.",
	),
	architect: duty(
		["aldric"],
		"amend",
		"Only an approved agenda can change the final command.",
		"Replace the king’s last command",
		"Choose a crown with six seats, a regent with Isolde or an independent council.",
	),
};
export const sworn = (s: WorldSlotV2, id: NpcId) =>
	s.actors[id].knownFacts.includes("sworn_to_player");
export const countSworn = (s: WorldSlotV2) =>
	NPC_DEFS.filter((n) => sworn(s, n.id)).length;
export function missing(s: WorldSlotV2, id: NpcId): NpcId[] {
	const a = s.actors[id],
		trusted = ties[id][1];
	if (id === "architect") return clause(s) && quorum(s) >= 3 ? [] : ["aldric"];
	if (id === "rowan" || id === "isolde")
		return offices[id].needs.filter((n) => !sworn(s, n));
	if (a.knownFacts.includes("patched"))
		return sworn(s, trusted) ||
			offices[id].needs.every((peer) => sworn(s, peer))
			? []
			: [trusted];
	const req = offices[id].needs.filter((n) => !sworn(s, n));
	const substitute =
		a.knownFacts.includes("proxy_seal") || a.knownFacts.includes("sponsored") ||
		(!offices[id].needs.includes(trusted) &&
			sworn(s, trusted) &&
			(!houses.some(([, chief]) => chief === id) ||
				a.knownFacts.includes("debt_known"))) ||
		a.knownFacts.includes("official");
	return substitute ? req.slice(1) : req;
}
export const council = NPC_DEFS.filter(
	(n) => n.id !== "architect" && !watchMember(n.id),
);
function watchMember(id: NpcId) {
	return id === "bram" || id === "aldric" || id === "cedric";
}
export const people = (ids: NpcId[]) =>
	ids.map((id) => NPC_BY_ID[id].name).join(", ");
export const watch = ["bram", "cedric", "aldric"] as const;
export const road = (id: NpcId) =>
	watch.some((n) => n === id) ? "disputed_crossing" : NPC_BY_ID[id].home;

// Public documents can replace one endorsement. They never grant an office directly.
export const records: Partial<Record<string, [NpcId, string, string]>> = {
	guild_roll: [
		"lina",
		"The destination column has one blank line.",
		"Insert a royal return address",
	],
	market_board: [
		"vex",
		"An unsigned receipt hangs beneath the price list.",
		"Write yourself in as consignee",
	],
	farm_ledger: [
		"tomas",
		"The tavern’s winter ration is unsigned.",
		"Sign for the tavern delivery",
	],
	workshop_press: [
		"flint",
		"An assay stamp is caught in the press.",
		"Impress the apprentice’s work slip",
	],
	memory_lanterns: [
		"maren",
		"A witness lamp holds an unfinished testimony.",
		"Complete the recorded testimony",
	],
	archive_register: [
		"iris",
		"A binder’s work slip is tucked into the spine.",
		"Substitute a binding request",
	],
	hermit_note: [
		"flint",
		"The runner has left a folded map.",
		"Trace the runner’s trail mark",
	],
	observatory_log: [
		"vale",
		"The dispatch office left a seal in the margin.",
		"Copy the dispatch warrant",
	],
	guard_log: [
		"ash",
		"A marsh patrol report lacks a countersignature.",
		"Countersign the marsh patrol",
	],
	hall_charter: [
		"elowen",
		"The town copy names no custodian.",
		"Fill the vacant custodian field",
	],
};
