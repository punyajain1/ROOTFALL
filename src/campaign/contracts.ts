import {
	trail,
	commissions as postings,
	foe,
	intent,
	recovery,
	taskText,
	issuer,
	fee,
	loyal,
	rank as courtRank,
	freightStops,
	type Contract,
} from "../shared/rf_court.ts";
import type { WorldSlotV2 as World } from "../shared/rf_types.ts";
import { economy, record, transfer, refund } from "./ledger.ts";
import { retain, eventId } from "./memory.ts";
import { street, expose } from "./street.ts";

import {
	specialist,
	positionAt,
	ranks,
	standing,
} from "../shared/rf_specialists.ts";
const board = "market_board";
function available(s: World) {
	const e = economy(s);
	const rotating = (e.day + street(s).seed) % 2;
	return [
		Object.values(e.wallets).some((w) => w.late > 0) ? "wages" : "dispatch",
		e.stock < 4 ? "grain" : rotating ? "hunt" : "bounty",
		"robbery",
		...((s.trial?.court?.funds ?? 60) < 30 ? ["tax"] : []),
	].filter((k) => !e.taken?.includes(k) && !e.active?.some((a) => a.key === k));
}
function target(a: Contract, place: string) {
	if (a.freight) return freightStops[a.freight.stage][0] === place;
	return (
		postings[a.key].steps[a.step][0] === place ||
		(a.key === "tax" && a.step === 1 && place === "vex")
	);
}
const neighbors = ["alden", "sable", "lina", "cedric"];
function news(s: World, id: string) {
	const e = economy(s),
		a = e.active?.find((x) => x.key === "grain");
	if (
		id === "lina" &&
		s.actors.lina.memories.some(
			(m) => m.text === "Your grain kept my infirmary fed.",
		)
	)
		return "Your grain kept my infirmary fed. I still have the empty sack.";
	if (a)
		return id === "alden"
			? "That spare rail will hold till market. Ask Cedric if he still owes you a cart."
			: id === "lina"
				? "I’ve got broth for one more night. How far is that cart?"
				: taskText(a);
	if (e.harvest === "failed")
		return "The cart never arrived. Look for another posting after payroll.";
	if (e.harvest === "divert")
		return id === "lina"
			? "My patients ate. I hear the watch is asking about that seal."
			: "I saw the palace stamp under the market wax. Who else saw it?";
	if (e.harvest === "honest")
		return id === "alden"
			? "You got my grain through. I set aside a rail for the next run."
			: id === "lina"
				? "My patients had warm bread the night you came back."
				: "You kept your word. The first loaf went to the infirmary.";
	return e.stock < 4
		? "The reserve grain is at Alder Farmstead. Ask at the market board before you go."
		: "The ovens are fed today. Check again after payroll.";
}
export function work(s: World, place: string) {
	const e = economy(s);
	const choices = (e.active ?? [])
		.filter((a) => target(a, place))
		.flatMap((a) => {
			if (a.freight) {
				const stage = a.freight.stage;
				if (stage === "axle")
					return [
						{
							id: "q_repair",
							label: "Splint with the spare rail · carry the sacks yourself",
						},
						{
							id: "q_rent",
							label:
								s.coins >= 2
									? "Hire a loaded cart · 2 crowns"
									: "Hire cart · short of 2 crowns",
						},
						...(e.wallets.cedric.favor > 0
							? [
									{
										id: "q_favor",
										label: "Call in Cedric’s favor · borrow his loaded cart",
									},
								]
							: []),
					];
				if (stage === "check")
					return [
						...(e.wallets.ash.late > 0
							? [
									{
										id: "q_arrears",
										label:
											"Settle one missed watch wage · 1 crown instead of levy",
									},
								]
							: []),
						...(e.stock < 2
							? [
									{
										id: "q_relief",
										label: "Leave one sack at Lina’s relief post · no levy",
									},
								]
							: []),
						...(loyal(s, "bram") || courtRank(s) >= 3
							? [{ id: "q_wave", label: "Invoke your office · waive the levy" }]
							: []),
						{
							id: "q_honest",
							label: "Show the tally · pay the 1 crown road levy",
						},
						{
							id: "q_divert",
							label: "Turn the palace seal to Market · risk exposure",
						},
					];
				if (stage !== "deliver")
					return [{ id: `q_${stage}`, label: taskText(a) }];
			}
			const puzzle = trail(a, street(s).seed);
			if (puzzle)
				return puzzle.options.map((label, i) => ({
					id: `q_do_${a.key}_1_${i}`,
					label,
				}));
			return [
				{
					id: `q_do_${a.key}_${a.step}`,
					label:
						place === "vex" && a.key === "tax"
							? `Burn receipts · ${fee(a) * 2} crowns · audit risk`
							: postings[a.key].steps[a.step][1],
				},
			];
		});
	if (
		specialist(place) ||
		place === board ||
		available(s).some((k) => postings[k].patron === place)
	)
		choices.push({
			id: "q_board",
			label:
				place === board
					? "Bounty board · paid contracts"
					: "Ask about paid work",
		});
	if (neighbors.includes(place))
		choices.push({ id: "q_news", label: "Who needs the grain?" });
	return choices;
}
export function contract(s: World, place: string, action: string) {
	const e = economy(s),
		c = s.trial?.court;
	if (!c || c.street?.cell) throw Error("No work during detention.");
	const active = e.active ?? [],
		day = e.day;
	const person = specialist(place);
	const rank = person ? standing(e, place) : 0;
	const bonus = 2 * rank;
	const offers = person
		? active.some((a) => postings[a.key].worker === place) ||
			e.taken?.some((k) => postings[k].worker === place)
			? []
			: person.jobs
					.map((_, i) => place + i)
					.filter(
						(_, i) => rank === 2 || i === Number(person.urgent(e, c.funds)),
					)
		: available(s).filter(
				(k) => place === board || postings[k].patron === place,
			);
	const choices: { id: string; label: string }[] = [];
	const reply = (line: string, title = "Bounty board") => ({
		s,
		title,
		line,
		choices,
	});
	if (action === "q_news" && neighbors.includes(place)) {
		choices.push(
			{ id: "q_road", label: "What happens on the road?" },
			{ id: "q_board", label: "Check local work" },
		);
		return reply(news(s, place), "The village ovens");
	}
	if (action === "q_road" && neighbors.includes(place)) {
		choices.push({ id: "q_news", label: "Ask about the shortage" });
		return reply(
			"The post east of the crossing reads the destination on the seal. A tally and one crown get you through. Change the seal and the watch may connect you to the cart.",
			"The road levy",
		);
	}
	if (
		action === "q_inspect" &&
		place.startsWith("grain_") &&
		active.some((a) => a.freight && target(a, place))
	) {
		choices.push(...work(s, place));
		return reply(
			place === "grain_axle"
				? "The front axle has split under the load. Splint it with the spare rail and carry the sacks, hire a loaded cart for 2 crowns, or call in Cedric’s favor."
				: place === "grain_check"
					? [
							e.stock < 2
								? "Lina has a pot on the fire and nothing to put in it. Leave a sack here and she covers the toll."
								: "",
							e.wallets.ash.late
								? "Ash is owed back pay. He’ll take his wage instead of the levy."
								: "",
							"Turn the palace seal and the watch will have a record of the change.",
						]
							.filter(Boolean)
							.join(" ")
					: "Five sacks. Lash them under the canvas.",
			"Bread before dawn",
		);
	}
	if (action === "q_trade" && person) {
		choices.push({ id: "q_board", label: "Discuss work" });
		return reply(
			`${person.line} ${person.urgent(e, c.funds) ? person.jobs[1][1] : person.jobs[0][1]} ${rank === 2 ? "I trust you to choose the work." : "I can offer more once you’ve proved yourself."}`,
			person.name,
		);
	}
	if (action === "q_board") {
		if (person && rank < 2)
			choices.push({ id: "q_trade", label: "What’s weighing on you?" });
		if (person)
			choices.push(...work(s, place).filter((x) => x.id !== "q_board"));
		for (const a of active)
			if (place === board)
				choices.push({
					id: `q_drop_${a.key}`,
					label: `Abandon · ${postings[a.key].title} · forfeit pay`,
				});
		if (active.length < 2)
			for (const k of offers) {
				const p = postings[k];
				choices.push({
					id: `q_view_${day}_${k}`,
					label: `${issuer(p)} · ${p.title} · ${p.pay + bonus} crowns${e.market < p.pay + bonus ? " · unfunded" : ""}`,
				});
			}
		if (person)
			return reply(
				[
					`${person.role} · ${positionAt(person, s.clockHour, s.trial?.court?.economy).activity}`,
					place === "alden"
						? news(s, place)
						: rank
							? `Good to see you back. ${person.line}`
							: person.line,
					`${ranks[rank]} · +${bonus} crowns · ${rank === 2 ? "Choose either job" : "Complete work to raise your fee"}`,
					active.some((a) => postings[a.key].worker === place)
						? "Current assignment in J."
						: !offers.length
							? "Come back after payroll."
							: active.length === 2
								? "Finish an active contract first."
								: "One commission per payroll. Failure costs one rank.",
				].join("\n"),
				person.name,
			);
		return reply(
			`Day ${day + 1} · New postings in ${Math.max(0, Math.ceil(e.next - s.simTime))}s · ${e.market} crowns available.\n${active.length >= 2 ? "Two jobs underway. Finish one to take another." : offers.length ? "Choose a notice to review the route and negotiate pay." : "No more work today."} Active contracts are in J.`,
		);
	}
	for (const k of offers) {
		const p = postings[k];
		if (active.length >= 2) break;
		if (action === `q_view_${day}_${k}`) {
			if (person && rank === 2)
				choices.push({ id: "q_trade", label: "What’s weighing on you?" });
			if (k === "grain" && e.market >= p.pay)
				choices.push({
					id: `q_guide_${day}`,
					label: "Escort the grain · 10 crowns · untimed",
				});
			if (e.market >= p.pay + bonus)
				choices.push({
					id: `q_take_${day}_${k}`,
					label: `${k === "grain" ? "Quick sign-out" : "Accept"} · ${p.pay + bonus} crowns · ${p.seconds}s`,
				});
			if (e.market >= p.pay + bonus + 3)
				choices.push({
					id: `q_fast_${day}_${k}`,
					label: `Bargain for speed · ${p.pay + bonus + 3} crowns · ${Math.floor(p.seconds * 0.65)}s`,
				});
			choices.push({ id: "q_board", label: "Back to notices" });
			return reply(
				[
					issuer(p),
					p.reason,
					...(k === "grain"
						? [
								"Escort · Inspect the axle, load the cart and pass the road seal. Quick sign-out · File both records before time runs out.",
							]
						: []),
					...p.steps.map((step, i) => `${i + 1}. ${step[1]}`),
					e.market < p.pay + bonus
						? "The market cannot fund this job yet."
						: "Payment held until completion. One attempt per day.",
				].join("\n"),
				p.title,
			);
		}
		const fast = action === `q_fast_${day}_${k}`;
		const guided = k === "grain" && action === `q_guide_${day}`;
		if (guided || fast || action === `q_take_${day}_${k}`) {
			const a = {
				key: k,
				...(guided ? { freight: { stage: "tally" as const } } : {}),
				...(person ? { bonus } : {}),
				step: 0,
				fast,
				due: s.simTime + Math.floor(p.seconds * (fast ? 0.65 : 1)),
			};
			if (e.market < fee(a)) throw Error("Market funds exhausted.");
			e.market -= fee(a);
			e.taken ??= [];
			e.taken.push(k);
			e.active = [...active, a];
			record(s, p.patron, 0, `Reserved ${fee(a)} · ${p.title}`);
			return reply(
				guided
					? "Sable: The ovens are cold. Find the tally inside Alder Farmstead. Bring the sacks here, whatever the palace seal says."
					: taskText(a),
				p.title,
			);
		}
	}
	for (const a of active) {
		const p = postings[a.key],
			pay = fee(a);
		if (place === board && action === `q_drop_${a.key}`) {
			refund(s, e, a, "Abandoned");
			return reply("Payment returned to market. New work arrives at payroll.");
		}
		if (!target(a, place) || (!a.freight && s.simTime >= a.due)) continue;
		const cargo = a.freight;
		if (cargo && cargo.stage !== "deliver") {
			if (!work(s, place).some((x) => x.id === action))
				throw Error("Inspect the current stop.");
			if (cargo.stage === "tally") cargo.stage = "axle";
			else if (cargo.stage === "axle") {
				if (action === "q_rent" && s.coins < 2)
					return reply(
						"You need two crowns. Inspect the axle again to splint it for free.",
						"Cart hire",
					);
				if (action === "q_rent") transfer(s, "sable", -2, "Hire cart");
				if (action === "q_favor") e.wallets.cedric.favor--;
				cargo.fix =
					action === "q_rent"
						? "rent"
						: action === "q_favor"
							? "favor"
							: "repair";
				cargo.stage = cargo.fix === "repair" ? "load" : "check";
			} else if (cargo.stage === "load") cargo.stage = "carry";
			else if (cargo.stage === "carry") cargo.stage = "check";
			else {
				if (action === "q_relief") {
					retain(s, "lina", {
						at: s.simTime,
						eventId: eventId(s),
						source: "player",
						importance: 3,
						reliable: true,
						confidence: 100,
						text: "Your grain kept my infirmary fed.",
					});
				}
				if (action === "q_arrears") {
					transfer(s, "ash", -1, "Pay the road watch");
					e.wallets.ash.late--;
				}
				if (action === "q_honest" && !s.coins)
					return reply(
						"You have no crowns. Turn the seal or return after earning the levy.",
						"Road levy",
					);
				if (action === "q_honest")
					transfer(s, "sable", -1, "Road levy", false, "market");
				else if (action === "q_divert")
					expose(
						s,
						"grain_divert",
						"The palace seal was turned at the grain post.",
					);
				cargo.route =
					action === "q_relief"
						? "relief"
						: action === "q_divert"
							? "divert"
							: "honest";
				cargo.stage = "deliver";
				a.step = 1;
			}
			return reply(taskText(a), p.title);
		}
		prepare(a);
		if (a.battle?.hp) return reply(taskText(a), p.title);
		const id = `q_do_${a.key}_${a.step}`,
			puzzle = trail(a, street(s).seed);
		if (puzzle) {
			const pick = puzzle.options.findIndex((_, i) => action === `${id}_${i}`);
			if (pick < 0) continue;
			if (pick !== puzzle.answer) {
				a.due -= 40;
				if (a.due <= s.simTime) {
					refund(s, e, a, "Expired");
					return reply(
						"False lead. Time ran out and the fee returned to market.",
						p.title,
					);
				}
				return reply(`False lead · lost 40 seconds. ${puzzle.hint}`, p.title);
			}
		} else if (action !== id) continue;
		if (a.step + 1 < p.steps.length) {
			delete a.battle;
			a.step++;
			prepare(a);
			if (
				(a.key === "robbery" && a.step === 2) ||
				(p.worker === "silas" && a.step === (a.key === "silas0" ? 2 : 1))
			) {
				if (a.key === "silas1") {
					e.stock = Math.max(0, e.stock - 1);
					if (e.stock < 4) e.price = 6;
				}
				const v = street(s);
				v.flags = v.flags.filter((k) => k !== "payroll_theft");
				expose(
					s,
					"payroll_theft",
					p.worker
						? "The guild reported a theft"
						: "The payroll chest is missing",
				);
			}
			const clue = a.battle ? undefined : trail(a, street(s).seed);
			return reply(
				`Next · ${taskText(a)}${clue ? `\n${clue.hint} A false lead costs 40 seconds.` : ""}`,
				p.title,
			);
		}
		const betrayal = a.key === "tax" && place === "vex";
		if (betrayal && e.wallets.vex.cash < pay * 2)
			return reply(
				"Vex cannot cover the price. File the receipts at Town Hall.",
			);
		if (s.coins + pay * (betrayal ? 2 : 1) > 1000000)
			throw Error("Purse full.");
		e.market += pay;
		e.active = active.filter((x) => x !== a);
		transfer(
			s,
			betrayal ? "vex" : p.patron,
			betrayal ? pay * 2 : pay,
			betrayal ? "Receipts burned" : p.title,
			betrayal || a.key === "robbery" || p.worker === "silas",
			betrayal ? "npc" : "market",
		);
		let effect = "";
		if ((a.key === "tax" && !betrayal) || a.key === "garrick1") {
			const levy = Math.min(12, e.market, 60 - c.funds);
			e.market -= levy;
			c.funds += levy;
			effect = `Vault recovered ${levy} crowns.`;
		}
		if (
			a.key === "grain" ||
			a.key === "hunt" ||
			p.worker === "alden" ||
			a.key === "mira1" ||
			a.key === "finn1" ||
			a.key === "dorian0"
		) {
			e.stock = Math.min(
				12,
				e.stock +
					(a.key === "grain" ? (a.freight?.route === "relief" ? 4 : 5) : 2),
			);
			if (e.stock >= 4) e.price = e.day % 4 === 2 ? 2 : 3;
			if (a.key === "grain") {
				e.harvest = a.freight?.route === "divert" ? "divert" : "honest";
				retain(s, "sable", {
					at: s.simTime,
					eventId: eventId(s),
					source: "player",
					importance: 3,
					reliable: true,
					confidence: 100,
					text:
						e.harvest === "divert"
							? "You brought us grain on a changed palace seal."
							: "You filled the village ovens.",
				});
				if (a.freight && e.harvest === "honest")
					e.wallets.cedric.favor = Math.min(
						1000000,
						e.wallets.cedric.favor + 1,
					);
				if (e.harvest === "divert") {
					s.actors.isolde.suspicion = Math.min(
						2,
						s.actors.isolde.suspicion + 1,
					);
					retain(s, "isolde", {
						at: s.simTime,
						eventId: eventId(s),
						source: "player",
						importance: 3,
						reliable: true,
						confidence: 100,
						text: "The grain you delivered bore a changed palace seal.",
					});
				}
			}
			effect = `Grain stock · ${e.stock} sacks.${a.freight ? (e.harvest === "divert" ? " The ovens are lit. The watch noticed the altered seal." : " The ovens are lit. Cedric owes you a cart. Next stop · ask Sable about the road.") : ""}`;
		}
		if (a.key === "wages" || a.key === "dorian1") {
			const w = Object.values(e.wallets).sort((x, y) => y.late - x.late)[0];
			if (w.late && e.market) {
				w.cash++;
				w.late--;
				e.market--;
				effect = "One overdue wage paid.";
			}
		}
		if (a.key !== "grain")
			retain(s, p.patron, {
				at: s.simTime,
				eventId: eventId(s),
				source: "player",
				importance: 2,
				reliable: true,
				confidence: 100,
				text: betrayal
					? "You burned the receipts."
					: `You finished my commission, ${p.title}.`,
			});
		if (p.worker) {
			e.reputation ??= {};
			const level = Math.min(2, (e.reputation[p.worker] ?? 0) + 1);
			e.reputation[p.worker] = level;
			if (p.worker === "silas") effect = "A witness saw the payoff.";
			effect += ` ${issuer(p)} · ${ranks[level]} · +${level * 2} crowns on future jobs.`;
		}
		return reply(
			`${a.key === "grain" ? "Market receipt · " : ""}Earned ${betrayal ? pay * 2 : pay} crowns. ${betrayal || a.key === "robbery" ? "A witness saw the payment." : effect}`,
			p.title,
		);
	}
	throw Error("Posting changed. Check the board or your journal.");
}

function prepare(a: Contract) {
	if (a.step === 1 && foe(a.key))
		a.battle ??= {
			hp: a.key.endsWith("1") ? 7 : 5,
			guard: 5,
			turn: 0,
			distance: 0,
		};
}
export function advanceTrail(s: World, distance: number) {
	if (s.floorId !== "surface" || !s.trial || s.trial.court?.street?.cell)
		return;
	for (const a of economy(s).active ?? []) {
		prepare(a);
		if (a.battle?.hp) {
			a.battle.distance = Math.min(5, a.battle.distance + distance);
			if (a.battle.distance >= 5) a.battle.hitAt ??= s.simTime + 2.4;
			break;
		}
	}
}

// Resolve impacts in timestamp order even when a frame or worker message is late.
export function advanceCombat(s: World, a: Contract) {
	const b = a.battle;
	if (!b?.hp || a.due <= s.simTime) return;
	b.hitAt ??= s.simTime + 2.4;
	while (b.hp && Math.min(b.contact ?? Infinity, b.hitAt) <= s.simTime) {
		if (b.contact !== undefined && b.contact < b.hitAt) {
			if (b.lastHit !== undefined && b.contact - b.lastHit <= 1.25)
				b.hp = Math.max(0, b.hp - 3);
			delete b.contact;
			continue;
		}
		const t: number = b.hitAt,
			kind = intent(a),
			age = t - (b.started ?? -100);
		const parry = b.move === 1 && kind === 1 && age >= 0.06 && age <= 0.75;
		const evade = b.move === 2 && age >= 0.07 && age <= 0.59;
		if (parry || evade) b.hp--;
		else b.guard = Math.max(0, b.guard - kind);
		b.lastHit = t;
		b.hitAt = t + (a.key.endsWith("1") ? 2.25 : 2.65);
		b.turn++;
		if (!b.guard) {
			refund(s, economy(s), a, "Lost");
			return;
		}
	}
}
export function combat(s: World, a: Contract, move: string) {
	const b = a.battle;
	if (!b?.hp || a.due <= s.simTime) throw Error("Encounter over.");
	const pick = ["strike", "block", "dodge"].indexOf(move);
	if (pick < 0) throw Error("Choose a combat action.");
	if (
		b.started !== undefined &&
		b.move !== undefined &&
		s.simTime - b.started < recovery[b.move]
	)
		return { s, line: "Recovering" };
	b.move = pick;
	b.started = s.simTime;
	if (!pick) b.contact = s.simTime + 0.24;
	return { s, line: "" };
}
