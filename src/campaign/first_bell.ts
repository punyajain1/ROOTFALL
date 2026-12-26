import type { WorldSlotV2 as World } from "../shared/rf_types.ts";
import { isWalkable } from "../shared/rf_world_map.ts";
import { economy, record } from "./ledger.ts";
import { retain, eventId } from "./memory.ts";
import { away } from "./minds.ts";

export type Opening = {
	phase: "ready" | "scan" | "pursuit" | "clear" | "caught";
	due: number;
	last: number;
	first?: "grain" | "silver";
	route?: string;
	repaired?: boolean;
};
export function validOpening(o: Opening) {
	return (
		!!o &&
		["ready", "scan", "pursuit", "clear", "caught"].includes(o.phase) &&
		Number.isFinite(o.due) &&
		Number.isFinite(o.last) &&
		(o.first === undefined || o.first === "grain" || o.first === "silver") &&
		(o.route === undefined ||
			["notice", "witness", "rider", "pass", "tag", "escaped", "lured"].includes(
				o.route,
			)) &&
		(o.repaired === undefined || typeof o.repaired === "boolean")
	);
}
export function beginBell(s: World) {
	const t = s.trial,
		o = t?.opening;
	if (!o || !t || o.phase !== "ready") return;
	o.phase = "scan";
	o.due = s.simTime + 60;
	t.report = "Bram spotted you. Get cover before the inspection ends.";
	s.lead = "Get cover · Read the watch notice or ask Cedric to vouch";
}
export function resolveBell(s: World) {
	const t = s.trial,
		o = t?.opening;
	if (!o || !t || o.phase === "caught") return;
	if (o.phase === "ready") {
		const route = ["rider", "witness", "pass"].find((k) => t.tokens.includes(k));
		if (!route) {
			s.lead = "Talk to Cedric · Ask how to get past the watch";
			return;
		}
		o.phase = "clear";
		o.route = route;
		t.report =
			route === "witness"
				? "Cedric vouched for you. His wages are on the line."
				: route === "pass"
					? "The seal cleared your name. Demand passage from Bram."
					: "The watch recognizes you as a dispatch rider.";
	}
	if (o.phase !== "clear") {
		const route =
			o.route ??
			["notice", "rider", "witness", "pass", "lured"].find((k) => t.tokens.includes(k));
		if (route) {
			o.phase = "clear";
			o.route = route;
			t.report =
				route === "notice"
					? "Bram left his post. You’re on inspection duty."
					: route === "witness"
						? "Cedric vouched for you. His wages are on the line."
						: route === "pass"
							? "The seal cleared your name. Demand passage from Bram."
							: route === "lured"
								? "Bram left the bridge to answer your forged order. The inspection never happened."
								: "The watch recognizes you as a dispatch rider.";
		} else if (s.simTime >= o.due && o.phase === "scan") {
			o.phase = "pursuit";
			o.last = s.simTime;
			Object.assign(s.actors.ash, {
				x: -35,
				z: 45,
				activity: "Hunting the unregistered human",
			});
			t.report = "Ash is coming. Grab the brass tag on the crate west of Bram!";
		}
		if (o.phase === "pursuit") {
			const guard = s.actors.ash,
				dx = s.x - guard.x,
				dz = s.z - guard.z;
			if (s.floorId !== "surface" || Math.hypot(s.x + 42, s.z - 40) > 18) {
				o.phase = "clear";
				o.route = "escaped";
				t.report = "You slipped the patrol. Ash is searching where he lost you. You still need a name on the roll.";
				const m = t.minds?.ash;
				if (m) {
					m.seen = { x: guard.x, z: guard.z, at: s.simTime };
					m.alert = 2;
					m.next = s.simTime;
				}
				guard.activity = "Searching for the human";
			} else {
				const pace = Math.min(
					1,
					(1.6 * Math.min(1, Math.max(0, s.simTime - o.last))) /
						Math.max(0.1, Math.hypot(dx, dz)),
				);
				o.last = s.simTime;
				if (
					isWalkable(
						guard.x + dx * pace,
						guard.z + dz * pace,
						"surface",
						s.gatesOpen,
					)
				) {
					guard.x += dx * pace;
					guard.z += dz * pace;
				}
				s.lead = "Run west · Take the brass tag or flee the crossing";
				return;
			}
		}
		if (o.phase === "scan") {
			s.lead = "Get cover · Read the watch notice or ask Cedric to vouch";
			return;
		}
	}
	if (
		t.heat >= 2 ||
		t.next ||
		t.court?.inquiry ||
		t.court?.street?.cell ||
		t.reign
	)
		return;
	if (!o.first)
		s.lead =
			o.route === "pass" && !t.tokens.includes("crossed")
				? "Show Bram your pass · Demand passage"
				: o.route === "escaped"
					? "Return to Cedric for a witness"
					: o.route === "lured" && away(s, "bram")
						? "Bram is away · Cross now, or order the wagons when he returns"
					: "Order Bram · Feed the village or pay Cedric";
	else if (!t.tokens.includes(o.first === "grain" ? "silver" : "grain"))
		s.lead =
			o.first === "grain"
				? "Return to Bram · Send silver for the riders"
				: "Return to Bram · Send grain to the village";
	else if (t.rule === "unclaimed")
		s.lead = "Both wagons crossed · Claim the bridge with Aldric";
	else if (!o.repaired)
		s.lead = "Visit the Village Market board · Settle the first convoy’s debt";
}
export function firstDelivery(s: World) {
	const t = s.trial,
		o = t?.opening;
	if (!t || !o || o.first) return;
	o.first = t.cargo;
	const e = economy(s),
		grain = t.cargo === "grain";
	if (grain) {
		e.stock = Math.min(12, e.stock + 3);
		if (e.stock >= 4) e.price = e.day % 4 === 2 ? 2 : 3;
		e.wallets.cedric.debt += 3;
	} else {
		e.wallets.cedric.favor++;
		e.stock = Math.min(e.stock, 3);
		e.price = 6;
	}
	const line = grain
		? "The ovens are lit. Cedric borrowed three crowns to keep his horse."
		: "Cedric owes you a favor. Bread is scarce. Grain costs six crowns.";
	t.report = line;
	record(s, "cedric", 0, line);
	retain(s, "cedric", {
		at: s.simTime,
		eventId: eventId(s),
		source: "player",
		importance: 3,
		reliable: true,
		confidence: 100,
		text: grain
			? "You fed the village first. I had to borrow for my horse."
			: "You paid us first. My horse is still mine.",
	});
}
