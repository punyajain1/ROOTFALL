import {
	type Contract,
	commissions as postings,
	foe,
	fee,
	houses,
	ties,
	nameOf,
	loyal,
} from "../shared/rf_court.ts";
import { specialist } from "../shared/rf_specialists.ts";
import type { WorldSlotV2 as World, NpcId } from "../shared/rf_types.ts";

// Opening purse, salary, debt, integrity and appetite for profit.
export const profiles: Record<NpcId, [number, number, number, number, number]> =
	{
		ash: [4, 6, 18, 45, 55],
		bram: [13, 8, 0, 90, 20],
		cedric: [4, 4, 7, 75, 35],
		aldric: [9, 6, 2, 70, 35],
		vex: [35, 8, 0, 25, 95],
		sable: [12, 5, 6, 55, 67],
		elowen: [14, 7, 0, 95, 10],
		iris: [4, 3, 8, 57, 41],
		vale: [13, 6, 4, 68, 42],
		flint: [5, 3, 9, 50, 45],
		seraph: [15, 6, 1, 72, 48],
		nyra: [6, 4, 6, 64, 38],
		maren: [16, 8, 0, 89, 32],
		architect: [24, 9, 0, 100, 10],
		isolde: [11, 7, 0, 100, 5],
		tomas: [19, 4, 2, 40, 75],
		lina: [7, 4, 7, 86, 18],
		rowan: [20, 3, 0, 36, 79],
	};
type Account = { cash: number; debt: number; late: number; favor: number };
type Entry = {
	at: number;
	id: NpcId;
	amount: number;
	title: string;
	witness?: NpcId;
};
export type Economy = {
	harvest?: "honest" | "divert" | "failed";
	wallets: Record<NpcId, Account>;
	log: Entry[];
	flags: string[];
	next: number;
	day: number;
	market: number;
	active?: Contract[];
	taken?: string[];
	reputation?: Record<string, number>;
	tax: number;
	raise: number;
	relief: boolean;
	stock: number;
	price: number;
	goods: number;
	job?: { from: NpcId; to: NpcId };
	case?: { id: NpcId; due: number; witness: NpcId; amount: number };
	demand?: { id: NpcId; due: number; amount: number };
	bid?: { id: NpcId; amount: number; due: number };
};
const ids = Object.keys(profiles) as NpcId[];
const actor = (id: NpcId) =>
	typeof id === "string" && Object.hasOwn(profiles, id);
const money = (x: number) => Number.isSafeInteger(x) && x >= 0 && x <= 1000000;
export function validEconomy(e: Economy) {
	return (
		!!e &&
		!!e.wallets &&
		(e.reputation === undefined ||
			(!!e.reputation &&
				typeof e.reputation === "object" &&
				!Array.isArray(e.reputation) &&
				Object.entries(e.reputation).every(
					([k, v]) => specialist(k) && money(v) && v <= 2,
				))) &&
		(e.taken === undefined ||
			(Array.isArray(e.taken) &&
				e.taken.length <= Object.keys(postings).length &&
				new Set(e.taken).size === e.taken.length &&
				e.taken.every(
					(k) => typeof k === "string" && Object.hasOwn(postings, k),
				))) &&
		(e.harvest === undefined ||
			["honest", "divert", "failed"].includes(e.harvest)) &&
		(e.active === undefined ||
			(Array.isArray(e.active) &&
				e.active.length <= 2 &&
				e.active.every(
					(a) =>
						a &&
						typeof a.key === "string" &&
						Object.hasOwn(postings, a.key) &&
						(a.freight === undefined ||
							(a.key === "grain" &&
								!a.fast &&
								a.freight &&
								["tally", "axle", "load", "carry", "check", "deliver"].includes(
									a.freight.stage,
								) &&
								(["load", "carry", "check", "deliver"].includes(a.freight.stage)
									? ["repair", "rent", "favor"].includes(a.freight.fix ?? "")
									: a.freight.fix === undefined) &&
								(a.freight.stage === "deliver"
									? a.step === 1 &&
										["honest", "divert", "relief"].includes(
											a.freight.route ?? "",
										)
									: a.step === 0 && a.freight.route === undefined))) &&
						typeof a.fast === "boolean" &&
						(a.battle === undefined ||
							(!!a.battle &&
								!!foe(a.key) &&
								a.step === 1 &&
								money(a.battle.hp) &&
								a.battle.hp <= 7 &&
								money(a.battle.turn) &&
								a.battle.turn <= 200 &&
								[
									a.battle.hitAt,
									a.battle.started,
									a.battle.contact,
									a.battle.lastHit,
								].every(
									(t) =>
										t === undefined ||
										(Number.isFinite(t) && t >= 0 && t <= a.due + 4),
								) &&
								(a.battle.move === undefined
									? a.battle.started === undefined
									: money(a.battle.move) &&
										a.battle.move <= 2 &&
										a.battle.started !== undefined) &&
								(a.battle.contact === undefined || a.battle.move === 0) &&
								money(a.battle.guard) &&
								a.battle.guard >= 1 &&
								a.battle.guard <= 5 &&
								Number.isFinite(a.battle.distance) &&
								a.battle.distance >= 0 &&
								a.battle.distance <= 5)) &&
						(postings[a.key].worker
							? a.bonus ===
								2 * (e.reputation?.[postings[a.key].worker ?? ""] ?? 0)
							: a.bonus === undefined) &&
						Number.isFinite(a.due) &&
						a.due >= 0 &&
						a.due <= e.next + 240 &&
						money(a.step) &&
						a.step < postings[a.key].steps.length,
				) &&
				new Set(e.active.map((a) => a.key)).size === e.active.length)) &&
		Object.keys(e.wallets).length === 18 &&
		ids.every((id) => {
			const a = e.wallets[id];
			return a && [a.cash, a.debt, a.late, a.favor].every(money);
		}) &&
		[e.day, e.market, e.stock, e.goods, e.price].every(money) &&
		e.price >= 1 &&
		e.goods <= 3 &&
		[0, 1, 2].includes(e.tax) &&
		[0, 1, 2].includes(e.raise) &&
		typeof e.relief === "boolean" &&
		Number.isFinite(e.next) &&
		Array.isArray(e.flags) &&
		e.flags.length <= 256 &&
		e.flags.every((f) => typeof f === "string" && /^[a-z_]{1,50}$/.test(f)) &&
		Array.isArray(e.log) &&
		e.log.length <= 20 &&
		e.log.every(
			(l) =>
				l &&
				actor(l.id) &&
				Number.isFinite(l.at) &&
				Number.isSafeInteger(l.amount) &&
				money(Math.abs(l.amount)) &&
				typeof l.title === "string" &&
				l.title.length <= 120 &&
				(l.witness === undefined || actor(l.witness)),
		) &&
		(e.job === undefined ||
			(!!e.job &&
				actor(e.job.from) &&
				actor(e.job.to) &&
				e.job.from !== e.job.to)) &&
		[e.bid, e.case, e.demand].every(
			(b) =>
				b === undefined ||
				(!!b &&
					actor(b.id) &&
					money(b.amount) &&
					b.amount > 0 &&
					Number.isFinite(b.due)),
		) &&
		(!e.case || actor(e.case.witness))
	);
}
export function economy(s: World): Economy {
	const c = s.trial?.court;
	if (!c) throw Error("Court unavailable");
	c.economy ??= {
		wallets: Object.fromEntries(
			ids.map((id) => [
				id,
				{ cash: profiles[id][0], debt: profiles[id][2], late: 0, favor: 0 },
			]),
		) as Record<NpcId, Account>,
		log: [],
		flags: [],
		next: s.simTime + 180,
		day: 0,
		market: 120,
		tax: 1,
		raise: 1,
		relief: false,
		stock: 8,
		price: 3,
		goods: 0,
	};
	return c.economy;
}
export function flag(e: Economy, k: string) {
	if (!e.flags.includes(k)) e.flags.push(k);
}
export function record(
	s: World,
	id: NpcId,
	amount: number,
	title: string,
	risk = false,
) {
	const e = economy(s),
		witness = risk ? ties[id][3] : undefined;
	e.log.unshift({ at: s.simTime, id, amount, title, witness });
	e.log.length = Math.min(20, e.log.length);
	if (witness && e.case) {
		e.case.amount += Math.abs(amount);
		e.case.due = Math.min(e.case.due, s.simTime + 45);
	} else if (witness)
		e.case = {
			id,
			witness,
			amount: Math.max(1, Math.abs(amount)),
			due: s.simTime + 75,
		};
}
// Positive amounts go to the player. Negative amounts go to the named account.
export function transfer(
	s: World,
	id: NpcId,
	amount: number,
	title: string,
	risk = false,
	source: "npc" | "market" | "vault" = "npc",
) {
	const e = economy(s),
		c = s.trial?.court;
	if (!c) throw Error("No court");
	const w = e.wallets[id],
		balance =
			source === "npc" ? w.cash : source === "vault" ? c.funds : e.market;
	if (
		!money(s.coins + amount) ||
		!money(balance - amount) ||
		!Number.isSafeInteger(amount)
	)
		throw Error("Insufficient crowns.");
	s.coins += amount;
	if (source === "npc") w.cash -= amount;
	else if (source === "vault") c.funds -= amount;
	else e.market -= amount;
	record(s, id, amount, title, risk);
}
export function refund(s: World, e: Economy, a: Contract, reason: string) {
	if (a.key === "grain") e.harvest = "failed";
	const id = postings[a.key].worker;
	if (id && e.reputation?.[id]) e.reputation[id]--;
	e.market += fee(a);
	e.active = e.active?.filter((x) => x !== a);
	record(s, postings[a.key].patron, 0, `${reason} · ${postings[a.key].title}`);
}
export function settle(s: World) {
	const c = s.trial?.court;
	if (!c) return;
	const e = economy(s);
	for (const a of e.active ?? [])
		if (a.freight) a.due = s.simTime + 140;
		else if (a.due <= s.simTime) refund(s, e, a, "Expired");
	if (c.street?.cell) return;
	if (e.bid && s.simTime >= e.bid.due) delete e.bid;
	if (e.demand && s.simTime >= e.demand.due) {
		const { id } = e.demand;
		delete e.demand;
		s.actors[id].suspicion = 2;
		flag(e, `reported_${id}`);
		if (c.street) {
			c.street.exposure = Math.min(4, c.street.exposure + 1);
			c.street.cause = `${nameOf(id)} exposed your unpaid hush money.`;
		}
		record(s, id, 0, "Unpaid hush money · reported");
	}
	if (e.case && s.simTime >= e.case.due) {
		const { id, witness, amount } = e.case;
		delete e.case;
		const a = s.actors[id];
		if (
			e.flags.includes(`bought_${id}`) &&
			profiles[id][4] >= 70 &&
			!loyal(s, id) &&
			!e.demand &&
			!e.flags.includes(`demanded_${id}`)
		) {
			e.demand = { id, due: s.simTime + 90, amount: 3 };
			flag(e, `demanded_${id}`);
			record(s, id, 0, "Demands three more crowns for silence");
		} else {
			const betrayed =
				!loyal(s, witness) && (!loyal(s, id) || a.suspicion > 0 || amount >= 8);
			if (betrayed) {
				a.suspicion = 2;
				if (!a.knownFacts.includes("forged_record"))
					a.knownFacts.push("forged_record");
				flag(e, `reported_${id}`);
				if (c.street) {
					c.street.exposure = Math.min(4, c.street.exposure + 1);
					c.street.cause = `${nameOf(witness)} gave Isolde the accounts.`;
				}
			}
			record(
				s,
				id,
				0,
				betrayed
					? `${nameOf(witness)} testified to Isolde`
					: "The witness kept silent",
			);
		}
	}
	if (s.simTime < e.next) return;
	// One payroll on return, no accumulated offline windfalls.
	e.next = s.simTime + 180;
	e.day++;
	if (c.street)
		c.street.flags = c.street.flags.filter((x) => x !== "grain_divert");
	e.taken = [];
	const order = ids.slice(e.day % 18).concat(ids.slice(0, e.day % 18));
	let unpaid = 0;
	for (const id of order) {
		const a = e.wallets[id],
			wage = Math.max(1, Math.floor(profiles[id][1] / 3) + e.raise - 1);
		const paid =
			e.flags.includes("arrears") && !e.flags.includes("withheld")
				? 0
				: Math.min(wage, c.funds);
		a.cash += paid;
		c.funds -= paid;
		a.late = paid < wage ? Math.min(20, a.late + 1) : Math.max(0, a.late - 1);
		if (paid < wage) unpaid++;
		const spend = Math.min(a.cash, e.price);
		a.cash -= spend;
		e.market += spend;
		if (a.debt && a.cash > 2) {
			a.cash--;
			a.debt--;
			e.wallets[vexCreditor(id)].cash++;
		}
	}
	if (e.flags.includes("arrears")) flag(e, "withheld");
	if (e.tax === 2 && !loyal(s, "vex"))
		s.actors.vex.suspicion = Math.min(2, s.actors.vex.suspicion + 1);
	if (e.day % 4 === 3) {
		for (const id of ["tomas", "vex", "sable"] as const) {
			const bonus = Math.min(e.market, 3);
			e.market -= bonus;
			e.wallets[id].cash += bonus;
		}
		record(s, "tomas", 0, "Festival · extra trade for inn and merchants");
	}
	const tax = Math.min(60 - c.funds, e.market, e.tax * 14);
	e.market -= tax;
	c.funds += tax;
	if (e.relief && c.funds >= 4) {
		c.funds -= 4;
		e.market += 4;
		e.stock += 4;
	}
	e.stock = Math.min(12, Math.max(0, e.stock + [2, -5, 3, -2][e.day % 4]));
	e.price = e.stock < 4 ? 6 : e.day % 4 === 2 ? 2 : 3;
	record(
		s,
		"maren",
		0,
		`Payroll · ${unpaid} short · ${tax} tax · ${e.stock < 4 ? "grain shortage" : e.day % 4 === 2 ? "harvest" : "market open"}`,
	);
	for (const [house, leader, operator] of houses) {
		if (c.street?.law === "toll" && (leader === "vex" || leader === "bram"))
			continue;
		if (!loyal(s, leader) || !loyal(s, operator) || !e.market) continue;
		const amount = Math.min(e.market, leader === "vex" ? 2 : 1);
		transfer(s, leader, amount, `${house} commission`, false, "market");
	}
}
export function vexCreditor(id: NpcId): NpcId {
	return id === "vex" ? "maren" : "vex";
}
