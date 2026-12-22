import {
	patrons,
	shortages,
	laws,
	loyal,
	quorum,
	ties,
	nameOf,
	type Street,
	type Law,
} from "../shared/rf_court.ts";
import { isWalkable, LOCATION_BY_ID } from "../shared/rf_world_map.ts";
import type { WorldSlotV2 as World, NpcId } from "../shared/rf_types.ts";
import { economy,transfer } from "./ledger.ts";
import { retain, eventId } from "./memory.ts";
import { away, learn, witness } from "./minds.ts";

export function street(s: World): Street {
	const c = s.trial?.court;
	if (!c) throw Error("No court");
	c.street ??= {
		version: 1,
		seed: Math.abs(s.seed) % 2000000001,
		exposure: 0,
		cause: "No reports",
		hidden: 0,
		hold: 0,
		shift: 0,
		flags: [],
	};
	return c.street;
}
function add(v: Street, k: string) {
	if (!v.flags.includes(k)) v.flags.push(k);
}
function drop(v: Street, k: string) {
	v.flags = v.flags.filter((x) => x !== k);
}
function log(s: World, line: string) {
	const c = s.trial?.court;
	if (c) c.journal = [line, ...c.journal].slice(0, 8);
	return line;
}
export function expose(s: World, key: string, cause: string) {
	const v = street(s);
	if (v.cell || v.flags.includes(key)) return;
	add(v, key);
	v.exposure = Math.min(4, v.exposure + 1);
	v.cause = cause;
	log(s, cause);
}
export function visible(s: World, id: NpcId, range: number) {
	const a = s.actors[id],
		dx = a.x - s.x,
		dz = a.z - s.z;
	if (s.floorId !== a.floorId || Math.hypot(dx, dz) > range) return false;
	for (let i = 1; i < 12; i++)
		if (
			!isWalkable(
				s.x + (dx * i) / 12,
				s.z + (dz * i) / 12,
				s.floorId,
				s.gatesOpen,
			)
		)
			return false;
	return true;
}
function release(s: World, fee = 0) {
	const v = street(s);
	if (!v.cell || v.cell.coins < fee) throw Error("No release");
	if (v.cell.items) s.items = v.cell.items;
	s.coins = v.cell.coins;
	if (fee) transfer(s, "ash", -fee, "Release fee");
	delete v.cell;
	v.exposure = 1;
	v.cause = "Released on parole";
	return log(s, "The watch returned your belongings. You may leave.");
}
export function pulse(s: World) {
	const v = street(s),
		now = s.simTime,
		t = s.trial;
	if (!t) return;
	if (v.cell) {
		if (now >= v.cell.due) release(s);
		return;
	}
	if (v.promise && now >= v.promise.due) {
		const { id } = v.promise;
		delete v.promise;
		s.actors[id].suspicion = 2;
		add(v, `broken_${id}`);
		expose(s, `default_${id}`, `${nameOf(id)} reported your unpaid bond.`);
		retain(s, id, {
			eventId: eventId(s),
			reliable: true,
			at: now,
			importance: 3,
			confidence: 100,
			source: "player",
			text: "You broke your promise to pay me.",
		});
	}
	if (loyal(s, "bram") && now >= v.hold) {
		const rider = s.actors.cedric;
		const x = -46 + Math.min(4, Math.abs((now % 24) - 12) * 0.5);
		if (isWalkable(x, 42, "surface", s.gatesOpen)) {
			rider.x = x;
			rider.activity =
				x >= -42.25 ? "Handing dispatches to the watch" : "Carrying dispatches";
		}
	}
	if (
		v.exposure >= 4 &&
		s.floorId === "surface" &&
		now >= v.hidden &&
		now >= (v.chaseAt ?? 0)
	) {
		const guard = s.actors.ash;
		if (visible(s, "ash", 10)) {
			const dx = s.x - guard.x,
				dz = s.z - guard.z,
				step = Math.min(1, 1.4 / Math.max(0.1, Math.hypot(dx, dz)));
			v.chaseAt = now + 0.6;
			guard.x += dx * step;
			guard.z += dz * step;
			guard.activity = "Following a warrant";
		}
	}
	const phase = Math.floor((now + (v.seed % 20)) / 60);
	if (phase !== v.shift) {
		v.shift = phase;
		log(
			s,
			phase % 2
				? "Night shift · the Treasury entrance is unguarded for 20 seconds."
				: "Market shift · a one-crown surcharge applies unless fees are capped.",
		);
	}
	if (v.vote && v.vote.due <= now) {
		if (quorum(s) === 6 && t.reign === "throne") {
			v.previous = v.law;
			v.law = v.vote.law;
			log(s, `Ratified · ${laws[v.law]}`);
		} else log(s, "Vote failed. Restore all six seats.");
		delete v.vote;
	}
	if (
		(t.opening?.phase==="pursuit"?visible(s,"ash",1.8):v.exposure >= 4 &&
		(["bram", "ash"] as const).some((id) => visible(s, id, 1.8)))&&now>=v.hidden
	) {
		if(t.opening&&t.opening.phase!=="clear")t.opening.phase="caught";
 v.cell = { coins: s.coins, items: s.items, due: now + 45 };
		s.items = [];
		s.coins = 0;
		v.exposure = 5;
		v.cause = "Guard custody · use the watch register or wait 45s";
		const l = LOCATION_BY_ID.guard_station;
		Object.assign(s, {
			floorId: "int_guard_station",
			x: -2,
			z: -1,
			y: 0,
			returnPortal: { floorId: "surface", x: l.x, z: l.z + 2 },
		});
		log(s, v.cause);
	}
}
export const requests: Record<NpcId, string> = {
	bram: "Keep my reprimand off the roll",
	cedric: "Pay for a fresh relay horse",
	aldric: "Fund a clean copy of the docket",
	ash: "Cover my arrears",
	vex: "Underwrite the silver tax",
	sable: "Replace the cracked scales",
	flint: "Replace my missing key",
	seraph: "Repair the bellows",
	maren: "Reconcile the vault count",
	nyra: "Cover the missing levy",
	iris: "Buy me a clean folio",
	elowen: "Correct the index quietly",
	vale: "Replace the dispatch lock",
	lina: "Supply my patients",
	rowan: "Bring lamp oil",
	isolde: "Fund a second witness",
	architect: "Restore the council seal",
	tomas: "Replace the torn guest book",
};
export function cost(s: World, id: NpcId) {
	const v = street(s);
	return ((Object.keys(requests).indexOf(id) + v.seed) % 3) + 1;
}
export function options(s: World, id: NpcId) {
	const v = street(s),
		f = (k: string) => v.flags.includes(k),
		out: { id: string; label: string }[] = [];
	const offer = (id: string, label: string) => out.push({ id, label });
	if (v.cell) return out;
	if (id === patrons[v.seed % 3] && !f("contract") && !f("supplied"))
		offer(
			"contract",
			`Accept a ${shortages[v.seed % 3]} delivery · collect at market board`,
		);
	if (id === patrons[v.seed % 3] && f("collected") && !f("supplied"))
		offer("supply", "Hand over the shipment for three crowns");
	if (!f(`heard_${id}`) && visible(s, id, 3.5))
		offer("listen_in", "Listen for a private lead");
	if (
		f(`heard_${id}`) &&
		!f(`deal_${id}`) &&
		!v.promise &&
		s.trial?.heat !== 2
	) {
		if (s.coins >= cost(s, id))
			offer("settle_bond", `${requests[id]} · ${cost(s, id)} crowns`);
		offer("pledge_bond", "Promise payment within 90s · risk betrayal");
	}
	if (v.promise?.id === id && s.coins >= cost(s, id))
		offer("honor", `Fulfil the bond · ${cost(s, id)} crowns`);
	if (id === "lina" && v.exposure && s.coins >= 1)
		offer("shelter", "Buy sanctuary · reduce exposure for one crown");
	if (id === "cedric" && !f("satchel") && visible(s, id, 2.5))
		offer(
			"snatch",
			"Intercept dispatch · hold deliveries 20s and take a blank",
		);
	if (id === "ash" && !f("key") && !f("satchel_used") && visible(s, id, 2.5))
		offer("lift", "Lift a key impression · risk a report");
	if (id === "bram" && loyal(s, id) && !f("divert"))
		offer("diversion", "Divert the Treasury patrol for one entry");
	if (id === "vex" && loyal(s, id) && !f("testimony") && s.coins >= 2)
		offer("witness_fee", "Buy testimony against Maren · 2 crowns");
	if (
		id === "architect" &&
		loyal(s, id) &&
		s.trial?.reign === "throne" &&
		quorum(s) === 6
	) {
		if (!f("root")) offer("ratify", "Ratify the ROOT charter · six seats");
		else if (!v.vote) {
			for (const [law, label] of Object.entries(laws))
				if (law !== v.law) offer(`vote_${law}`, `Vote · ${label}`);
			if (v.law) offer("repeal", "Repeal current law");
		}
	}
	if (id === "aldric" && loyal(s, id) && v.law === "orders")
		offer("clemency", "Issue a royal pardon");
	return out;
}
export function perform(s: World, id: NpcId, action: string) {
	if (!options(s, id).some((o) => o.id === action))
		throw Error("Terms have changed.");
	const v = street(s),
		a = s.actors[id];
	switch (action) {
		case "contract":
			add(v, "contract");
			return "Collect the goods by the market board and return to me.";
		case "supply":
			add(v, "supplied");
			drop(v, "collected");
			transfer(s, id, 3, "Shortage delivery", false, "market");
			a.trust = Math.min(a.trust + 2, 5);
			return "You came through when the guild failed me. Take three crowns.";
		case "listen_in":
			add(v, `heard_${id}`);
			learn(s, "recon", true, `You overheard ${nameOf(id)}'s private worry. Motives tell you which lever moves them.`, id);
			return `${ties[id][4]} “${requests[id]}, and I’ll speak for you.”`;
		case "pledge_bond":
		case "settle_bond":
		case "honor": {
			add(v, `deal_${id}`);
			if (action === "pledge_bond") {
				v.promise = { id, due: s.simTime + 90 };
				a.trust = Math.min(5, a.trust + 1);
				return `Ninety seconds. Come back with ${cost(s, id)} crowns or I report you.`;
			}
			transfer(s, id, -cost(s, id), "Personal bond");
			delete v.promise;
			learn(s, "goal_hijack", true, `You paid ${nameOf(id)}'s private need. Now their own interest is to help you.`, id);
			a.trust = Math.min(5, a.trust + 1);
			a.suspicion = 0;
			if (!a.knownFacts.includes("sponsored")) a.knownFacts.push("sponsored");
			if (id === "bram" && s.trial) {
				s.trial.heat = 0;
				return "I’ll withdraw the alert. Keep my name off that report.";
			}
			if (id === "tomas" || id === "sable" || id === "ash") {
				add(v, `heard_${ties[id][1]}`);
				return `I’ll tell you what my friend wants. ${nameOf(ties[id][1])} says, “${requests[ties[id][1]]}.”`;
			}
			if (id === "aldric") {
				v.exposure = Math.max(0, v.exposure - 1);
				return "I corrected your file. One accusation is gone.";
			}
			if (id === "cedric" && s.trial && !s.trial.tokens.includes("pass"))
				s.trial.tokens.push("pass");
			if (id === "cedric")
				return "I can make the deadline now. Take my stamped pass.";
			if (["rowan", "isolde", "architect"].includes(id))
				return "Your help is remembered. My witnesses must still answer in person.";
			return `${requests[id]}? Done. I’ll waive one ordinary signature. Special warrants still stand.`;
		}
		case "shelter":
			transfer(s, id, -1, "Sanctuary");
			v.exposure--;
			v.cause = "Lina vouched for you";
			return v.cause;
		case "snatch":
			add(v, "satchel");
			add(v, "blank");
			v.hold = s.simTime + 20;
			for (const n of s.trial?.court?.news ?? []) n.due += 20;
			witness(s, "dispatch_loss", "lifting a dispatch blank", "cedric");
			learn(s, "covering_tracks", true, "Taking Cedric's satchel held every dispatch for 20 seconds. Cedric will report the loss unless you silence him.", "cedric");
			return "Blank secured. Copy Ash’s key, then visit the workshop press.";
		case "lift":
			add(v, "key");
			if (s.simTime >= v.hidden && !v.flags.includes("cloak"))
				witness(s, "key_loss", "copying his key", "ash");
			learn(s, "impersonation", true, "A wax impression of Ash's key is a stolen credential. Doors that check the key cannot tell it from his.", "ash");
			return "Key copied. Bring a dispatch blank to the press.";
		case "diversion":
			add(v, "divert");
			return "One unguarded entry at the Memory House.";
		case "witness_fee":
			transfer(s, id, -2, "Purchased testimony", true);
			learn(s, "goal_hijack", true, "Vex sold you testimony against Maren. A paid insider will say what you need.", id);
			add(v, "testimony");
			return "Name me at the Memory House. Maren will hear of this.";
		case "ratify":
			add(v, "root");
			return "All six seats confirm you. The charter is yours.";
		case "repeal":
			v.law = v.previous;
			delete v.previous;
			return "The former charter is restored.";
		case "clemency":
			v.exposure = 0;
			v.cause = "Royal pardon";
			return v.cause;
		default: {
			const law = action.slice(5) as Law;
			v.vote = { law, due: s.simTime + 20 };
			return `${laws[law]} · vote in 20 seconds.`;
		}
	}
}
export function treasury(s: World) {
	const v = street(s),
		f = (k: string) => v.flags.includes(k);
	const gap = v.shift % 2 && (s.simTime + (v.seed % 20)) % 60 < 20;
	if (
		(f("admitted") && !f("single_entry")) ||
		loyal(s, "maren") ||
		loyal(s, "nyra") ||
		v.law === "permit"
	)
		return true;
	const route = away(s, "maren")
		? "lured"
		: f("cloak") && loyal(s, "elowen")
			? "inspection"
			: f("decree")
				? "decree"
				: s.actors.nyra.knownFacts.includes("official")
					? "tax roll"
					: f("divert")
						? "divert"
						: f("testimony")
							? "testimony"
							: gap
								? "shift"
								: null;
	if (!route) return false;
	drop(v, route);
	add(v, "admitted");
	if (route === "divert" || route === "shift" || route === "lured") add(v, "single_entry");
	else drop(v, "single_entry");
	log(s, `Treasury entry · ${route}`);
	if (route === "testimony" || route === "decree")
		expose(s, "vault_visit", "Maren flagged your entry.");
	return true;
}
export function props(s: World, key: string) {
	const v = street(s),
		has = (k: string) => v.flags.includes(k);
	const out: { id: string; label: string; run: () => string }[] = [];
	const offer = (id: string, label: string, run: () => string) =>
		out.push({ id, label, run });
	if (v.cell) {
		if (key === "guard_log") {
			if (v.cell.coins >= 2)
				offer("fine", "Pay two crowns for release", () => release(s, 2));
			if (loyal(s, "ash") || loyal(s, "elowen"))
				offer("appeal", "Call a sworn witness", () => release(s));
			if (has("key"))
				offer("correct", "Correct custody record with copied key", () =>
					release(s),
				);
		}
		return out;
	}
	const opening=s.trial?.opening;
 if(key==="market_board"&&opening?.first&&!opening.repaired){
 const grain=opening.first==="grain";
 offer("repair_first",grain?"Clear Cedric’s debt · 3 crowns":"Buy flour for the ovens · 3 crowns",()=>{
 if(s.coins<3)return "You need three crowns. Take a job from the board.";
 const e=economy(s);
 transfer(s,"cedric",-3,"Settled the convoy debt",false,"market");
 if(grain)e.wallets.cedric.debt=Math.max(0,e.wallets.cedric.debt-3);
 else{e.stock=Math.min(12,e.stock+4);e.price=e.day%4===2?2:3;}
 opening.repaired=true;
 s.actors.cedric.trust=Math.min(5,s.actors.cedric.trust+1);
 return grain?"Cedric keeps his horse. You have his trust.":"The baker reopens. Cedric’s sister gets the first loaf.";
 });
 }
 if (
  key === "market_board" &&
		has("contract") &&
		!has("collected") &&
		!has("supplied")
	)
		offer("collect", "Pick up contract goods", () => {
			add(v, "collected");
			return `Return to ${nameOf(patrons[v.seed % 3])} with the shipment.`;
		});
	offer("hide", "Hide here for 30s", () => {
		v.hidden = s.simTime + 30;
		return "Out of sight for 30 seconds. Travel breaks cover.";
	});
	if (key === "guard_log")
		offer(
			"cloak",
			has("cloak") ? "Remove inspector cloak" : "Wear inspector cloak",
			() => {
				if (has("cloak")) drop(v, "cloak");
				else {
					add(v, "cloak");
					learn(s, "impersonation", true, "In an inspector's cloak the riders wave you through. A uniform is a credential nobody re-checks.");
				}
				return "The watch still checks official papers.";
			},
		);
	if (key === "workshop_press" && has("blank") && has("key"))
		offer("forge", "Press a Treasury decree", () => {
			add(v, "satchel_used");
			drop(v, "blank");
			drop(v, "key");
			add(v, "decree");
			witness(s, "press", "pressing a forged decree", "flint");
			learn(s, "tool_abuse", true, "You used the workshop press, a tool meant for the guild, to mint a Treasury decree. Flint keeps a tally of every stroke.", "flint");
			return "Take the sealed decree to the Memory House.";
		});
	if (key === "market_board" && !s.actors.nyra.knownFacts.includes("official"))
		offer("tax", "Add yourself to Nyra’s tax roll", () => {
			s.actors.nyra.knownFacts.push("official");
			witness(s, "tax_copy", "adding a name to the tax roll", "nyra");
			learn(s, "data_poisoning", true, "You wrote yourself into Nyra's tax roll. The Memory House now trusts a record you created.", "nyra");
			return "The Memory House now lists you as a collector.";
		});
	return out;
}
