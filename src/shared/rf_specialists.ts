import type { NpcDef } from "./rf_catalog.ts";
import type { NpcId } from "./rf_types.ts";
import type { Economy } from "../campaign/ledger.ts";

export type Specialist = Pick<
	NpcDef,
	"color" | "skin" | "hat" | "prop" | "name" | "role" | "route"
> & {
	id: string;
	home: string;
	line: string;
	sponsor: NpcId;
	urgent: (e: Economy, vault: number) => boolean;
	jobs: [Job, Job];
};
type Job = [string, string, number, ...[string, string][]];
export const specialists: Specialist[] = [
	{
		id: "garrick",
		name: "Garrick",
		role: "Bounty Hunter",
		home: "Guard Station",
		sponsor: "bram",
		color: 0x814130,
		skin: 0xb47b53,
		hat: "brim",
		prop: "scroll",
		line: "The watch pays for proof. Bring me a name I can put on a warrant.",
		route: [
			[16, -14, "Reading warrants"],
			[12, -10, "Watching the east road"],
			[22, -13, "Counting prisoners"],
		],
		urgent: (_, vault) => vault < 30,
		jobs: [
			[
				"The bell thief",
				"A smith bought the stolen bell for scrap. Match the foundry mark to the watch list.",
				8,
				["workshop_press", "Lift the foundry mark at the Workshop press"],
				["guard_log", "Identify the thief in the Guard Station register"],
			],
			[
				"A tax collector vanished",
				"The vault is short. Someone rode away with the levy.",
				12,
				["hall_charter", "Copy the collector’s mark at Town Hall"],
				["guild_roll", "Trace the getaway coach at the Messenger’s Guild roll"],
			],
		],
	},
	{
		id: "finn",
		name: "Finn",
		role: "Hunter",
		home: "Hermit’s Cottage",
		sponsor: "rowan",
		color: 0x557340,
		skin: 0xe3ac72,
		hat: "hood",
		prop: "satchel",
		line: "Tracks tell you where a beast went. The wind tells you where to wait.",
		route: [
			[-74, 18, "Checking traps"],
			[-66, 20, "Drying hides"],
			[-71, 22, "Following spoor"],
		],
		urgent: (e) => e.stock < 4,
		jobs: [
			[
				"Winter pelts",
				"Read the trapper’s marks and bring back an undamaged pelt.",
				7,
				["hermit_note", "Read the trap line in Hermit’s Cottage"],
				["finn", "Choose the right trap with Finn"],
			],
			[
				"Wolves in the grain",
				"The granary is nearly empty. Track the wolves before they reach the ewes.",
				12,
				["farm_ledger", "Check the missing sheep at Alder Farmstead"],
				["hermit_note", "Choose a blind on the Hermit’s Cottage map"],
			],
		],
	},
	{
		id: "silas",
		name: "Silas",
		role: "Thieves’ Guild Agent",
		home: "Broken Lantern Tavern",
		sponsor: "vex",
		color: 0x523568,
		skin: 0xc89572,
		hat: "hood",
		prop: "key",
		line: "No names. No witnesses if you can help it. Both jobs draw the watch.",
		route: [
			[-22, 14, "Collecting debts"],
			[-15, 16, "Scouting the lane"],
			[-19, 13, "Fencing goods"],
		],
		urgent: (e) => e.tax === 2 || e.stock < 4,
		jobs: [
			[
				"The brass till",
				"Copy a key and empty the courier till. The watch will notice.",
				12,
				["workshop_press", "Cut a duplicate at the Workshop press"],
				["guild_roll", "Lift the till beside the Messenger’s Guild roll"],
			],
			[
				"Under the flour",
				"Tariffs or hunger make a sack worth stealing. Expect a witness.",
				15,
				["farm_ledger", "Divert a sack at the Alder Farmstead tally"],
				["market_board", "Hide the contraband at the market board"],
			],
		],
	},
	{
		id: "mira",
		name: "Mira",
		role: "Merchant",
		home: "Village Market",
		sponsor: "sable",
		color: 0x167571,
		skin: 0xad674f,
		hat: "turban",
		prop: "scale",
		line: "I pay for goods that arrive on time. My scales can wait for no one.",
		route: [
			[-3, 7, "Opening stalls"],
			[2, 9, "Weighing grain"],
			[-2, 10, "Closing the till"],
		],
		urgent: (e) => e.stock < 4 || e.price >= 6,
		jobs: [
			[
				"A bolt of silk",
				"The guild has my shipment. Bring it back before the stalls close.",
				6,
				["guild_roll", "Collect silk at the Messenger’s Guild roll"],
			],
			[
				"Flour for the poor",
				"The market needs another cart. Feed three households.",
				10,
				["farm_ledger", "Load flour at the Alder Farmstead tally"],
				["market_board", "Distribute it at the Village Market board"],
			],
		],
	},
	{
		id: "alden",
		name: "Alden",
		role: "Farmer",
		home: "Alder Farmstead",
		sponsor: "tomas",
		color: 0xba802e,
		skin: 0xde9963,
		hat: "brim",
		prop: "spade",
		line: "The crows rise before I do. Give me a hand and we both get breakfast.",
		route: [
			[38, 69, "Milking ewes"],
			[46, 70, "Binding sheaves"],
			[43, 68, "Barring the pen"],
		],
		urgent: (e) => e.stock < 5,
		jobs: [
			[
				"Last sheaf",
				"Help bring in the barley before the next rain.",
				6,
				["farm_ledger", "Bundle barley beside the Alder Farmstead tally"],
			],
			[
				"Broken pen",
				"We cannot lose another lamb. Bring a new latch before nightfall.",
				10,
				["workshop_press", "Press a latch at Gearwright Workshop"],
				["farm_ledger", "Secure the pen beside the farm tally"],
			],
		],
	},
	{
		id: "dorian",
		name: "Dorian",
		role: "Mercenary",
		home: "Caravan Camp",
		sponsor: "vale",
		color: 0x374d82,
		skin: 0x935e49,
		hat: "helm",
		prop: "halberd",
		line: "A caravan moves at the pace of its slowest wheel. Keep the road clear.",
		route: [
			[64, 57, "Inspecting wheels"],
			[71, 58, "Drilling escorts"],
			[66, 60, "Standing watch"],
		],
		urgent: (e) => Object.values(e.wallets).some((w) => w.late > 0),
		jobs: [
			[
				"The mill road",
				"Escort the grain wagon between two checkpoints. Stay on foot while guarding it.",
				10,
				["farm_ledger", "Meet the wagon at the farm tally"],
				["market_board", "Escort it on foot to the market board"],
			],
			[
				"No watch tonight",
				"Unpaid guards have deserted. Get the dispatch coach through on foot.",
				14,
				["guild_roll", "Join the coach at the Messenger’s Guild roll"],
				["guard_log", "Escort it on foot to the Guard Station register"],
			],
		],
	},
];
export const specialist = (id: string) => specialists.find((x) => x.id === id);
export function positionAt(person: Specialist, hour: number, economy?: Economy) {
 // A delivery changes where the shift is worked, even after a chunk reload.
 if(economy?.harvest&&person.id==="mira"&&economy.stock>=4)
 return {x:6.7,z:7.8,activity:"Handing out oven loaves"};
 if(economy?.active?.some(a=>a.freight?.stage==="axle")&&person.id==="alden")
 return {x:39,z:68,activity:"Sorting spare rails by the barn"};
 if(economy?.harvest==="divert"&&person.id==="garrick")
 return {x:12,z:-10,activity:"Checking the altered grain seal"};
	if (!Number.isFinite(hour) || hour < 0 || hour >= 24) hour = 0;
	const phase = ((hour + 18) % 24) / 8,
		i = Math.floor(phase);
	const [x, z, activity] = person.route[i],
		[tx, tz] = person.route[(i + 1) % 3];
	// Walk to the next station between shifts. Each leg follows a clear lane.
	const f = Math.min(1, Math.max(0, (phase - i - 0.85) * 20));
	return {
		x: x + (tx - x) * f,
		z: z + (tz - z) * f,
		activity:
			f === 0
				? activity
				: f === 1
					? person.route[(i + 1) % 3][2]
					: "On the road",
	};
}
export function standing(e: Economy, id: string) {
	return e.reputation?.[id] ?? 0;
}
export const ranks = ["Newcomer", "Reliable", "Trusted"];
