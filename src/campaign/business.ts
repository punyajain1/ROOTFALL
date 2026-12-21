import {
	economy,
	flag,
	profiles,
	record,
	transfer,
	vexCreditor,
} from "./ledger.ts";
import { street, expose } from "./street.ts";
import { loyal, nameOf, ties, quorum } from "../shared/rf_court.ts";
import type { NpcId, WorldSlotV2 as World } from "../shared/rf_types.ts";
import { retain, eventId } from "./memory.ts";

export function asking(s: World, id: NpcId) {
	const w = economy(s).wallets[id],
		a = s.actors[id],
		p = profiles[id];
	return Math.max(
		2,
		Math.ceil((p[3] + p[4]) / 16) +
			a.suspicion * 2 -
			Math.min(4, Math.floor(w.debt / 6) + w.late + Number(w.cash < 4)) -
			Math.min(2, a.trust),
	);
}
const favor: Partial<Record<NpcId, string>> = {
	ash: "divert the Treasury patrol",
	bram: "clear the watch alarm",
	cedric: "issue a single pass",
	aldric: "remove a report",
	tomas: "reveal Flint’s secret",
	lina: "conceal you for 60s",
	rowan: "supply a work slip",
	sable: "sponsor Flint",
};
function reward(s: World, id: NpcId) {
	const v = street(s),
		t = s.trial;
	if (!t) throw Error("No court");
	if (id === "ash") {
		if (!v.flags.includes("divert")) v.flags.push("divert");
	} else if (id === "bram") {
		t.heat = 0;
		t.next = 0;
	} else if (id === "cedric") {
		if (!t.tokens.includes("pass")) t.tokens.push("pass");
	} else if (id === "aldric") v.exposure = Math.max(0, v.exposure - 1);
	else if (id === "lina") v.hidden = s.simTime + 60;
	else {
		const a =
			s.actors[
				id === "tomas" || id === "sable"
					? "flint"
					: id === "rowan"
						? "seraph"
						: id
			];
		const key = id === "tomas" ? "inn_secret" : "proxy_seal";
		if (!a.knownFacts.includes(key)) a.knownFacts.push(key);
	}
}
export function quote(s: World, id: NpcId, amount: number) {
	const e = economy(s),
		p = profiles[id],
		a = s.actors[id],
		price = asking(s, id);
	if (
		!Number.isSafeInteger(amount) ||
		amount < 1 ||
		amount > 99 ||
		amount > s.coins
	)
		return "Offer between one and 99 crowns from your purse.";
	if (e.case) return "Settle the open inquiry first.";
	if (e.bid && e.bid.id !== id && e.bid.due > s.simTime)
		return `Withdraw your offer to ${nameOf(e.bid.id)} first.`;
	if (
		e.flags.includes(`bought_${id}`) ||
		e.flags.includes(`refused_${id}`) ||
		s.trial?.heat === 2
	)
		return "No private arrangements today.";
	if (p[3] >= 95 || (a.suspicion >= 2 && p[3] >= 70)) {
		flag(e, `refused_${id}`);
		expose(s, `refusal_${id}`, `${nameOf(id)} reported a bribe.`);
		return "Keep the gold. I’ve sent word to the watch.";
	}
	if (amount * 2 < price) {
		delete e.bid;
		a.suspicion = Math.min(2, a.suspicion + 1);
		return "Do you take me for a beggar? Put that away.";
	}
	const ask = Math.max(price, amount);
	e.bid = { id, amount: ask, due: s.simTime + 45 };
	return `${amount < price ? "Too little. I want" : "Agreed."} ${ask} crowns to ${favor[id] ?? "waive one ordinary signature"}. Confirm in Private business within 45s. No money has changed hands.`;
}
export function moneyTalk(s: World, id: NpcId, text: string) {
	if (
		!s.trial ||
		!/^\s*(?:bribe|offer|i(?:’ll|'ll| will) (?:offer|pay|give))\b/i.test(text)
	)
		return;
	if (!/\b(crowns?|gold|bribe)\b/i.test(text)) return;
	const m = text
		.trim()
		.match(
			/^(?:bribe|offer|i(?:’ll|'ll| will) (?:offer|pay|give))(?: you)? (\d{1,2})(?: crowns?| gold)?[.!]?$/i,
		);
	return m
		? quote(s, id, Number(m[1]))
		: "Name one amount, for example “Offer 5 crowns”. Private business shows the terms.";
}
export function business(s: World, id: NpcId, action: string) {
	const t = s.trial,
		c = t?.court,
		v = street(s),
		e = economy(s),
		w = e.wallets[id],
		a = s.actors[id];
	if (!t || !c || v.cell) throw Error("No trade here.");
	const has = (k: string) => e.flags.includes(k),
		done = (k: string) => flag(e, k),
		item = (k: string) => v.flags.includes(k);
	const offers: { id: string; label: string; run: () => string }[] = [];
	const add = (key: string, label: string, run: () => string) =>
		offers.push({ id: `coin_${key}`, label, run });
	const buy = (
		key: string,
		label: string,
		n: number,
		fn: () => void,
		risk = false,
	) => {
		if (!has(key) && !item(key) && s.coins >= n)
			add(key, `${label} · ${n} crowns`, () => {
				transfer(s, id, -n, label, risk);
				done(key);
				fn();
				return `${label} · paid ${n} crowns.`;
			});
	};
	const grant = (k: string) => {
		if (!item(k)) v.flags.push(k);
	};
	const free = (k: string) => {
		if (!a.knownFacts.includes(k)) a.knownFacts.push(k);
	};
	const job = e.job,
		price = asking(s, id),
		bid = e.bid,
		caseFile = e.case;
	const task = favor[id] ?? "waive one ordinary signature";
	const known = item(`heard_${id}`) || loyal(s, id) || has("informant");
	let line = `Purse · ${s.coins} crowns   /   Favors · ${w.favor}\n${known ? `Wallet ${w.cash} · debt ${w.debt} · late wages ${w.late}` : "Listen for a private lead to learn my finances."}`;
	if (
		!caseFile &&
		!has(`bought_${id}`) &&
		!has(`refused_${id}`) &&
		t.heat !== 2
	)
		line += `\nOffer gold to ${task}. A refusal may reach the watch.`;
	if (!has(`bought_${id}`) && !has(`refused_${id}`) && t.heat !== 2) {
		if (bid?.id === id && bid.due > s.simTime) {
			line += `\nMy price is ${bid.amount} crowns for ${Math.ceil(bid.due - s.simTime)}s.`;
			if (s.coins >= bid.amount && !caseFile)
				add(
					`accept_${bid.amount}`,
					`Confirm bribe · ${bid.amount} crowns`,
					() => {
						transfer(s, id, -bid.amount, `Bribe · ${task}`, true);
						done(`bought_${id}`);
						delete e.bid;
						reward(s, id);
						retain(s, id, {
							at: s.simTime,
							source: "player",
							eventId: eventId(s),
							text: `You paid me to ${task}.`,
							importance: 3,
							confidence: 100,
							reliable: true,
						});
						return `It’s done. ${nameOf(ties[id][3])} saw the exchange. Check J for the inquiry deadline.`;
					},
				);
			add("cancel", "Withdraw offer", () => {
				delete e.bid;
				return "We never spoke.";
			});
		}
		if (!caseFile)
			for (const n of new Set([Math.ceil(price / 2), price, price + 2]))
				if (n <= s.coins)
					add(
						`bid_${n}`,
						`${(bid?.id === id ? "Counteroffer " : "Offer ") + n} crowns`,
						() => quote(s, id, n),
					);
		if (w.favor && profiles[id][3] < 95)
			add("favor", `Collect a favor · ${task}`, () => {
				w.favor--;
				done(`bought_${id}`);
				if (e.bid?.id === id) delete e.bid;
				reward(s, id);
				record(s, id, 0, "Favor collected");
				return "Consider us even.";
			});
	}
	const demand = e.demand;
	if (demand?.id === id) {
		line += "\nPay three crowns or I tell the watch.";
		if (s.coins >= demand.amount)
			add("hush", "Pay hush money · 3 crowns", () => {
				transfer(s, id, -demand.amount, "Hush money");
				delete e.demand;
				return "We’re even.";
			});
		if (w.favor)
			add("waive", "Trade a favor for silence", () => {
				w.favor--;
				delete e.demand;
				record(s, id, 0, "Favor settled demand");
				return "We’re even.";
			});
	}
	if (w.debt && s.coins >= w.debt)
		add(
			`debt_${w.debt}`,
			`Settle debt to ${nameOf(vexCreditor(id))} · ${w.debt}`,
			() => {
				transfer(s, vexCreditor(id), -w.debt, `Debt paid for ${nameOf(id)}`);
				w.debt = 0;
				w.favor++;
				return "I owe you a favor.";
			},
		);
	if (id === "vex" && loyal(s, id) && e.wallets.ash.debt)
		add("forgive", "Forgive Ash’s debt", () => {
			e.wallets.ash.debt = 0;
			e.wallets.ash.favor++;
			record(s, id, 0, "Ash owes a favor");
			return "Ash is free of his debt.";
		});
	if (!job && !has(`job_${id}`))
		add("job", `Carry a letter to ${nameOf(ties[id][3])} · earn 4`, () => {
			e.job = { from: id, to: ties[id][3] };
			return `Take this to ${nameOf(ties[id][3])}.`;
		});
	if (job?.to === id) {
		add("deliver", "Deliver sealed letter · 4 crowns and a favor", () => {
			transfer(s, job.from, 4, "Letter delivered", false, "market");
			e.wallets[job.from].favor++;
			done(`job_${job.from}`);
			delete e.job;
			return "Paid in full. Your sender owes a favor.";
		});
	}
	if (job?.from === id)
		add("abandon", "Return undelivered letter", () => {
			delete e.job;
			return "Letter returned.";
		});
	if (w.cash >= 3 && !has(`picked_${id}`))
		add("steal", "Pickpocket · risk a report", () => {
			done(`picked_${id}`);
			if (!item("cloak") && v.hidden <= s.simTime) {
				expose(s, `caught_${id}`, `Caught by ${nameOf(id)}`);
				return "Hands off! Guards!";
			}
			transfer(s, id, 3, "Stolen purse", true);
			return "Three crowns. Someone noticed the loss.";
		});
	if (known && w.debt && w.cash >= 5 && !has(`blackmail_${id}`))
		add("extort", "Threaten to reveal debt · 5 crowns", () => {
			transfer(s, id, 5, "Blackmail", true);
			done(`blackmail_${id}`);
			a.suspicion = 2;
			return "Take it. I’ll remember this.";
		});
	if (id === "vale")
		buy("ride", "Hire a courier route for this campaign", 5, () =>
			grant("paid_ride"),
		);
	if (id === "cedric" && job && s.coins >= 2)
		add("forward", "Forward the letter · 2 crowns for a favor", () => {
			transfer(s, id, -2, "Courier fee");
			e.wallets[job.from].favor++;
			done(`job_${job.from}`);
			delete e.job;
			return "I’ll take it from here. Your sender owes you a favor.";
		});
	if (id === "tomas") {
		buy("meal", "Buy supper and shelter", 1, () => {
			v.hidden = s.simTime + 30;
		});
		buy("rumors", "Learn who owes Vex", 2, () => {
			grant("heard_ash");
			grant("heard_flint");
		});
		buy("informant", "Retain an informant", 15, () => {});
		buy("safehouse", "Rent a permanent hideout", 25, () => {});
		if (has("safehouse"))
			add("hide", "Rest at the safehouse", () => {
				v.hidden = s.simTime + 90;
				v.exposure = Math.max(0, v.exposure - 1);
				return "Your trail has gone cold.";
			});
	}
	if (id === "rowan") {
		const stock = e.day % 2;
		buy("cloak", "Inspector disguise", 6 + stock, () => grant("cloak"), true);
		buy(
			"seal",
			"Forged Treasury decree",
			9 - stock,
			() => grant("decree"),
			true,
		);
		buy("blank", "Forgery blank", 3, () => grant("blank"));
		buy("key", "Copied key", 5, () => grant("key"), true);
		if (stock) buy("decoy", "Hire a distraction", 4, () => grant("divert"));
		if (job && w.cash >= 7)
			add("fence", "Sell intercepted letter · earn 7", () => {
				transfer(s, id, 7, "Stolen mail", true);
				done(`job_${job.from}`);
				s.actors[job.from].suspicion = 2;
				delete e.job;
				return "The sender knows the letter never arrived.";
			});
		if (item("satchel") && !has("intel") && w.cash >= 5)
			add("intel", "Sell courier intelligence · earn 5", () => {
				transfer(s, id, 5, "Sold dispatch details", true);
				done("intel");
				return "You never saw me.";
			});
	}
	if (
		id === "sable" &&
		loyal(s, id) &&
		t.next > s.simTime &&
		t.order &&
		!has("smuggle") &&
		e.market >= 12
	)
		add("smuggle", "Divert the active shipment · 12 crowns", () => {
			t.next = 0;
			t.order = false;
			done("smuggle");
			transfer(s, id, 12, "Diverted shipment", true, "market");
			e.stock = Math.max(0, e.stock - 4);
			if (e.stock < 4) e.price = 6;
			return "The cart never reached its destination. The manifest names you.";
		});
	if (
		id === "vex" &&
		w.cash >= 8 &&
		!has("recover") &&
		item("heard_iris") &&
		item("heard_vale")
	)
		add("recover", "Reconstruct the missing manifest · 8 crowns", () => {
			transfer(s, id, 8, "Recovered manifest");
			done("recover");
			return "The scribe and dispatcher agree. You earned it.";
		});
	if (id === "vex") {
		if (!has("recover"))
			line +=
				"\nFind Iris and Vale’s private leads. I pay eight crowns for the missing manifest.";
		line += `\nGrain · ${e.stock} in stock at ${e.price} crowns. Carrying ${e.goods}/3.`;
		if (e.goods < 3 && e.stock && s.coins >= e.price)
			add(`grain_${e.price}`, `Buy grain · ${e.price}`, () => {
				transfer(s, id, -e.price, "Grain bought");
				e.goods++;
				e.stock--;
				return "Watch for shortages before selling.";
			});
		if (e.goods && w.cash >= e.price)
			add(`sell_${e.price}`, `Sell grain · ${e.price}`, () => {
				transfer(s, id, e.price, "Grain sold");
				e.goods--;
				e.stock++;
				return "Grain delivered.";
			});
		if (loyal(s, id) && !has("shortage"))
			add("hoard", "Withhold grain · force a shortage", () => {
				e.stock = 1;
				e.price = 6;
				done("shortage");
				expose(s, "hoard", "Vex reported empty granaries.");
				return "Grain now costs six crowns. Households will struggle.";
			});
	}
	if (caseFile) {
		line += `\nIsolde is reviewing ${nameOf(caseFile.id)}. Witness · ${nameOf(caseFile.witness)}.`;
		if (id === caseFile.witness && w.favor)
			add("silence", "Call a favor for silence", () => {
				w.favor--;
				delete e.case;
				record(s, id, 0, "Witness withdrew");
				return "I saw nothing.";
			});
		if (id === "isolde" && s.coins >= 4)
			add("fine", "Declare payment and pay 4 crowns", () => {
				transfer(s, id, -4, "Declared payment", false, "market");
				delete e.case;
				return "The matter is closed.";
			});
	}
	if (id === "maren" && item("decree") && c.funds >= 10 && !has("voucher"))
		add("voucher", "Cash forged decree · 10 crowns", () => {
			transfer(s, id, 10, "Forged voucher", true, "vault");
			v.flags = v.flags.filter((k) => k !== "decree");
			done("voucher");
			free("forged_record");
			return "Ten crowns transferred. The vault keeps the decree.";
		});
	if (id === "maren" && loyal(s, id) && !has("arrears"))
		add("freeze", "Delay one payroll", () => {
			done("arrears");
			return "The next wages will be withheld.";
		});
	if (
		id === "architect" &&
		item("root") &&
		t.reign === "throne" &&
		quorum(s) === 6
	) {
		for (const [k, label] of [
			["tax", "Trade tax"],
			["raise", "Salary scale"],
		] as const)
			for (const n of [0, 1, 2])
				if (e[k] !== n)
					add(k + n, `${label} · ${["low", "normal", "high"][n]}`, () => {
						e[k] = n;
						record(s, id, 0, `${label} changed`);
						return "Effective next payroll.";
					});
		add(
			`relief_${Number(e.relief)}`,
			e.relief
				? "End food subsidy"
				: "Spend 4 Treasury crowns per cycle on grain",
			() => {
				e.relief = !e.relief;
				record(s, id, 0, "Food subsidy changed");
				return "Budget amended.";
			},
		);
	}
	if (action !== "coin_open") {
		const choice = offers.find((o) => o.id === action);
		if (!choice) throw Error("Terms changed. Reopen Private business.");
		const result = choice.run();
		const next = businessMenu(s, id);
		next.line = `${result}\n\n${next.line}`;
		return next;
	}
	return {
		s,
		title: nameOf(id),
		role: "Private business",
		line,
		choices: [
			...offers.map(({ id, label }) => ({ id, label })),
			{ id: "greet", label: "Back to conversation" },
		],
	};
}
function businessMenu(
	s: World,
	id: NpcId,
): {
	s: World;
	title: string;
	role: string;
	line: string;
	choices: { id: string; label: string }[];
} {
	return business(s, id, "coin_open");
}
