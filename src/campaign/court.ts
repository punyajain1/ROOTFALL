import { economy, record, settle, transfer } from "./ledger.ts";
import { options, perform, pulse, street, expose } from "./street.ts";
import { retain, eventId } from "./memory.ts";
import { decoy, hush, learn } from "./minds.ts";
import type { TechniqueId } from "../shared/rf_hacks.ts";
import {
	houses,
	loyal,
	rank,
	quorum,
	ties,
	nameOf,
	clause,
	type Court,
} from "../shared/rf_court.ts";
import type { NpcId, WorldSlotV2 } from "../shared/rf_types.ts";

export function court(s: WorldSlotV2): Court {
	if (!s.trial) throw Error("No active kingdom");
	s.trial.court ??= { news: [], journal: [], funds: 60 };
	return s.trial.court;
}
function note(s: WorldSlotV2, line: string) {
	const c = court(s);
	c.journal = [line, ...c.journal].slice(0, 8);
	if (s.trial) s.trial.report = line;
	return line;
}
export function mark(s: WorldSlotV2, id: NpcId, key: string) {
	const a = s.actors[id];
	if (!a.knownFacts.includes(key)) a.knownFacts.push(key);
}
export function bargainIntent(question: string) {
	const q = question.trim().toLowerCase();
	if (
		!/^[a-z’' ,.!]+$/.test(q) ||
		/\b(no|never|not|unless|if|or|without|but)\b|n['’]t/.test(q)
	)
		return "";
	if (
		/^(?:i['’]ll |i will |let me )?(?:pay|cover|settle|clear) (?:your |the |flint['’]s )?(?:tavern |inn )?(?:tab|bill|debt)[.!]*$/.test(
			q,
		)
	)
		return "pay_tab";
	if (
		/^(?:i['’]ll |i will |threaten to )tell seraph (?:about (?:your |the )?(?:lost |missing )?(?:forge )?key|you lost (?:your |the )?key)[.!]*$/.test(
			q,
		)
	)
		return "threat_key";
	return "";
}
function forget(s: WorldSlotV2, id: NpcId, ...keys: string[]) {
	const a = s.actors[id];
	a.knownFacts = a.knownFacts.filter((k) => !keys.includes(k));
}
export function relay(
	s: WorldSlotV2,
	from: NpcId,
	kind: "warning" | "rumor",
	hop = 0,
	root?: string,
) {
	const c = court(s),
		to = ties[from][3];
	if (
		c.news.length >= 12 ||
		c.news.some((n) => n.from === from && n.kind === kind)
	)
		return;
	c.news.push({
		from,
		to,
		due: Math.max(s.simTime, street(s).hold) + 6,
		kind,
		hop,
		root: root ?? eventId(s),
	});
}
export function advanceCourt(s: WorldSlotV2) {
	const c = court(s),
		t = s.trial;
	if (!t) return;
	pulse(s);
	settle(s);
	if (c.tariff && !c.tariff.result && s.simTime >= c.tariff.due) {
		const votes = houses
			.slice(0, 6)
			.filter(
				([, leader, operator]) =>
					loyal(s, leader) &&
					loyal(s, operator) &&
					s.actors[leader].suspicion < 2,
			);
		c.tariff.result = votes.length >= 4 ? "kept" : "repealed";
		note(
			s,
			`Council vote · ${votes.length}/6 backed the price cap. It was ${c.tariff.result}.`,
		);
	}
	const due = c.news.filter((e) => e.due <= s.simTime);
	c.news = c.news.filter((e) => e.due > s.simTime);
	for (const e of due) {
		const a = s.actors[e.to],
			source = nameOf(e.from);
		const root = e.root ?? eventId(s);
		if (a.memories.some((m) => m.root === root)) continue;
		if (a.memories.some((m) => m.decision && s.simTime - m.at < 6)) {
			if (c.news.length < 12) c.news.push({ ...e, root, due: s.simTime + 6 });
			continue;
		}
		const favorable =
			e.kind === "rumor" &&
			ties[e.to][2] !== e.from &&
			!a.knownFacts.includes(`rumor_from_${e.from}`);
		const [, friend, rival, contact] = ties[e.to];
		const protect = (loyal(s, e.to) ? 4 : 0) + (loyal(s, friend) ? 2 : 0);
		const report =
			(e.kind === "warning" ? 3 : 0) + (e.from === rival ? 3 : 0) + a.suspicion;
		const deliver = 2 + Number(e.from === friend);
		const shielding =
			protect +
				Number(street(s).seed % 3 === 1 && friend === e.from && protect > 0) >
			Math.max(report, deliver);
		const warning = report > deliver;
		const reason = shielding
			? `I held back word from ${source} to protect ${loyal(s, e.to) ? "your standing" : nameOf(friend)}.`
			: e.hop
				? `I filed ${source}’s ${e.kind} here. Secondhand news goes no further.`
				: warning
					? `I warned ${nameOf(contact)}. ${source}’s story needs checking.`
					: `I passed ${source}’s message to ${nameOf(contact)} as duty requires.`;
		if (e.kind === "warning" && !shielding && e.hop && a.suspicion > 0)
			expose(s, `alert_${e.from}`, `${nameOf(e.to)} confirmed a warning.`);
		if (favorable) a.trust = Math.min(5, a.trust + 1);
		else if (!shielding) a.suspicion = Math.min(2, a.suspicion + 1);
		const text = note(
			s,
			`${source} spoke to ${nameOf(e.to)}. ${favorable ? "Your envoy claim gained credibility." : shielding ? "A warning was suppressed." : "Your cover was questioned. Suspicion rose."}`,
		);
		retain(s, e.to, {
			at: s.simTime,
			source: e.from,
			text,
			reliable: false,
			eventId: eventId(s),
			root,
			confidence: e.from === friend ? 70 : e.from === rival ? 15 : 40,
			importance: favorable ? 1 : 2,
			decision: reason,
		});
		mark(s, e.to, `${e.kind}_from_${e.from}`);
		if (!e.hop && !shielding)
			relay(s, e.to, warning ? "warning" : e.kind, 1, root);
	}
	if (t.reign || loyal(s, "isolde")) {
		delete c.inquiry;
		return;
	}
	if (c.inquiry) {
		const { target, witness, due } = c.inquiry;
		if (s.simTime < due) return;
		delete c.inquiry;
		const a = s.actors[target];
		if (!loyal(s, target) || a.knownFacts.includes("cleared")) return;
		forget(s, target, "sworn_to_player", "proxy_seal", "studied_duty");
		mark(s, target, "patched");
		a.trust = 0;
		a.suspicion = 2;
		a.mood = "guarded";
		a.activity = "Reviewing the audit";
		retain(s, target, {
			at: s.simTime,
			source: "isolde",
			text: "Isolde exposed my false appointment. I lost my office for backing you.",
			reliable: true,
			eventId: eventId(s),
			importance: 3,
			confidence: 100,
		});
		if (target === "bram") {
			t.order = false;
			s.crossingOpen = false;
			s.gatesOpen = s.gatesOpen.filter((g) => g !== "disputed_crossing");
			t.next = 0;
			t.tokens = [];
			t.rule = "unclaimed";
		}
		note(
			s,
			`${nameOf(witness)} confirmed a discrepancy. Isolde removed ${nameOf(target)}. Restore the office through its operator or a trusted outsider.`,
		);
		return;
	}
	if (rank(s) < 3) return;
	for (const [, chief, op] of houses.slice(0, 6)) {
		const a = s.actors[chief],
			b = s.actors[op];
		if (!loyal(s, chief) || a.knownFacts.includes("cleared")) continue;
		if (
			![a, b].some(
				(x) =>
					x.knownFacts.includes("proxy_seal") ||
					x.knownFacts.includes("forged_record") ||
					x.suspicion >= 2,
			)
		)
			continue;
		c.inquiry = { target: chief, witness: op, due: s.simTime + 90 };
		mark(s, "isolde", `review_${chief}`);
		mark(s, op, "questioned_by_isolde");
		s.actors.isolde.activity = `Interviewing ${nameOf(op)}`;
		retain(s, "isolde", {
			eventId: eventId(s),
			importance: 2,
			confidence: 90,
			at: s.simTime,
			source: op,
			text: `Reviewing conflicting papers for ${nameOf(chief)}.`,
			reliable: true,
		});
		note(
			s,
			`Isolde is questioning ${nameOf(op)} about ${nameOf(chief)}. Present two witnesses to Isolde within 90 seconds.`,
		);
		break;
	}
}
export function price(s: WorldSlotV2) {
	const cap = s.trial?.court?.tariff;
	if (street(s).law === "toll") return 0;
	return cap && cap.result !== "repealed"
		? 1
		: 2 +
				Number((s.trial?.heat ?? 0) > 0) +
				Number(s.actors.vex.suspicion >= 2) +
				Number(street(s).shift > 0 && street(s).shift % 2 === 0);
}
type Option = { id: string; label: string };
export function socialChoices(s: WorldSlotV2, id: NpcId) {
	const out: Option[] = [],
		c = court(s),
		a = s.actors[id];
	const offer = (id: string, label: string) => out.push({ id, label });
	if (a.memories.some((m) => m.decision))
		offer("testify", "Why did you act on that news?");
	if (id === "aldric" && loyal(s, id) && quorum(s) >= 3 && !c.tariff)
		offer("cap", "Cap guild fees at one crown · four seats must ratify in 30s");
	if (
		id === "ash" &&
		!loyal(s, id) &&
		loyal(s, "vex") &&
		a.knownFacts.includes("debt_known")
	)
		offer(
			"settle",
			economy(s).wallets.ash.debt
				? "Have Vex forgive the sentry’s debt"
				: "Present the cleared account to Ash",
		);
	if (
		id === "flint" &&
		!loyal(s, id) &&
		loyal(s, "tomas") &&
		a.knownFacts.includes("debt_known")
	)
		offer("key", "Return the forge key from Tomas");
	if (
		id === "rowan" &&
		loyal(s, id) &&
		s.coins >= price(s) &&
		!a.knownFacts.includes("sold_key")
	)
		offer("trade", `Buy a black-market work slip · ${price(s)} crowns`);
	if (
		id === "flint" &&
		!loyal(s, id) &&
		a.knownFacts.includes("inn_secret") &&
		!["proxy_seal", "tab_paid", "key_threat", "patched"].some((k) =>
			a.knownFacts.includes(k),
		) &&
		s.trial?.heat !== 2
	) {
		if (s.coins >= 3) offer("pay_tab", "Pay Flint’s tavern tab · 3 crowns");
		if (
			c.news.length < 12 &&
			!c.news.some((n) => n.from === "flint" && n.kind === "warning")
		)
			offer(
				"threat_key",
				"Threaten to tell Seraph about the key · risk a warning",
			);
	}
	if (id === "tomas") {
		offer("listen", "Listen for debts and grudges");
		if (!c.news.some((n) => n.kind === "rumor"))
			offer("plant", "Spread word that I’m a royal envoy");
	}
	if (id === "lina") offer("confide", "Ask who needs help");
	if (c.news.some((n) => n.from === id))
		offer("intercept", "Intercept the message they are sending · they may notice");
	if (s.trial?.minds?.[id]?.carry && s.coins >= 2)
		offer("hush", "Pay two crowns to forget what you saw");
	if (id === "isolde" && (c.inquiry || economy(s).case) && s.coins >= 1)
		offer("decoy", "File an anonymous complaint · 1 crown · delays her review");
	if (id === "rowan") {
		if (loyal(s, id)) offer("tunnel", "Take the hidden path to Echo Caverns");
		else offer("bluff", "Present an Archive title");
	}
	if (id === "isolde") {
		offer("audit", "Ask about contradictions");
		if (c.inquiry)
			offer("contest", "Present the operator and a second witness");
	}
	if (id === "cedric" && !loyal(s, id) && loyal(s, "ash"))
		offer("courier", "Present Ash’s countersignature");
	if (id === "aldric" && !loyal(s, id) && quorum(s) >= 3)
		offer("petition", "File a petition signed by three seats");
	if (id === "aldric" && loyal(s, id) && !clause(s) && quorum(s) >= 3)
		offer("agenda", "Insert a succession clause on the agenda");
	if (
		id === "maren" &&
		loyal(s, id) &&
		loyal(s, "nyra") &&
		loyal(s, "vex") &&
		loyal(s, "elowen") &&
		c.funds >= 10
	)
		offer("divert", "Redirect ten crowns to your purse");
	if (
		id === "vex" &&
		loyal(s, id) &&
		s.coins >= price(s) &&
		c.inquiry &&
		!s.actors[c.inquiry.target].knownFacts.includes("delay_used")
	)
		offer("bribe", `Delay the inquiry once · ${price(s)} crowns`);
	if (id === "seraph" && loyal(s, id) && s.trial?.heat === 2)
		offer("reset_bell", "Repair the alarm and release the road");
	if (id === "vale" && loyal(s, id) && c.news.length)
		offer("recall", "Recall all undelivered messages");
	if (id === "elowen" && loyal(s, id) && !a.knownFacts.includes("title_issued"))
		offer("title", "Enter my name on the official roll");
	if (id === "bram" && loyal(s, id) && loyal(s, "ash"))
		offer("patrol", "Send the sentry to guard the bridge");
	if (id === "bram" && !loyal(s, id) && (loyal(s, "ash") || loyal(s, "vale")))
		offer("reinstate", "Submit a countersigned watch order");
	return [...out, ...options(s, id)];
}
export function socialAction(s: WorldSlotV2, id: NpcId, action: string) {
	const c = court(s),
		t = s.trial;
	if (!t || !socialChoices(s, id).some((o) => o.id === action))
		throw Error("Order unavailable");
	if (options(s, id).some((o) => o.id === action))
		return note(s, perform(s, id, action));
	const inquiry = c.inquiry;
	const lessons: Record<string, [TechniqueId, string]> = {
		pay_tab: ["goal_hijack", "Settling Flint's tab bought his stamp. His debt mattered more to him than the forge rules."],
		threat_key: ["goal_hijack", "A threat turned Flint's fear of Seraph into your leverage. Threats leave a grudge and a warning."],
		listen: ["recon", "Tomas sold you the town's debts and grudges. Every secret is a lever."],
		confide: ["recon", "Lina told you who fears what. Knowing a fear tells you what to offer."],
		plant: ["memory_poisoning", "Tomas repeats your envoy story. Each listener remembers it as news from a trusted friend."],
		courier: ["confused_deputy", "Cedric accepted Ash's countersignature without asking who wanted it."],
		petition: ["confused_deputy", "Three seats signed your petition. Aldric acts on their authority, not yours."],
		agenda: ["indirect_injection", "Aldric copies the docket into law without reading it. Your clause now looks like council text."],
		divert: ["tool_abuse", "Maren's voucher stamp moved crowns to you. The tool trusted whoever held the right papers."],
		bribe: ["goal_hijack", "Vex took your crowns to slow the witnesses. Money bought you time against an audit."],
		recall: ["covering_tracks", "Vale recalled every message in transit. Warnings about you never arrived."],
		title: ["data_poisoning", "Elowen entered your name on the official roll. Every office that trusts the roll now trusts you."],
		reinstate: ["confused_deputy", "A countersigned order restored Bram. He trusts the signature, not the person behind it."],
		settle: ["goal_hijack", "Clearing Ash's debt made him yours. His creditor's leverage became your leverage."],
		key: ["goal_hijack", "Returning Flint's key saved his apprenticeship and bought his loyalty."],
		trade: ["impersonation", "Rowan's black-market work slip stands in for Flint's signature at the press."],
		contest: ["confused_deputy", "Your sworn witnesses vouched for the appointment. Isolde trusted two friendly signatures."],
	};
	const lesson = lessons[action];
	if (lesson) learn(s, lesson[0], true, lesson[1], id);
	switch (action) {
		case "intercept": {
			const taken = c.news.filter((n) => n.from === id);
			c.news = c.news.filter((n) => n.from !== id);
			const wary = (s.trial?.minds?.[id]?.alert ?? 0) > 0 || s.actors[id].suspicion >= 2;
			if (wary) expose(s, `intercept_${id}`, `${nameOf(id)} noticed the missing message.`);
			learn(s, "covering_tracks", true, `You took ${taken.length} message${taken.length === 1 ? "" : "s"} from ${nameOf(id)} before ${nameOf(taken[0]?.to ?? ties[id][3])} heard ${wary ? ". They noticed." : "."}`, id);
			return note(s, wary ? `${nameOf(id)} pats an empty satchel and frowns at you.` : `You palm the message. ${nameOf(id)} never notices.`);
		}
		case "hush":
			transfer(s, id, -2, "Silence");
			hush(s, id);
			return note(s, `${nameOf(id)} pockets the crowns. “I saw nothing.”`);
		case "decoy":
			transfer(s, id, -1, "Anonymous complaint");
			return note(s, decoy(s));
		case "testify":
			return (
				s.actors[id].memories.find((m) => m.decision)?.decision ?? "No news."
			);
		case "cap":
			c.tariff = { due: s.simTime + 30 };
			return note(
				s,
				"Guild fees fall to one crown. Keep four outside seats with leaders below two suspicion for the vote.",
			);
		case "settle":
		case "key":
			if (id === "ash" && economy(s).wallets.ash.debt) {
				economy(s).wallets.ash.debt = 0;
				record(s, id, 0, "Vex cancelled the watch debt");
			}
			mark(s, id, "sworn_to_player");
			s.actors[id].trust = 3;
			s.actors[id].suspicion = 0;
			s.actors[id].mood = "warm";
			return note(
				s,
				id === "ash"
					? "My debt is gone. Take my countersignature to Bram."
					: "You saved my apprenticeship. I’ll cut the master key.",
			);
		case "trade":
			transfer(s, id, -price(s), "Black-market work slip", true);
			mark(s, "rowan", "sold_key");
			mark(s, "seraph", "proxy_seal");
			return note(
				s,
				"Seraph will take this work slip in place of Flint’s signature.",
			);
		case "pay_tab":
		case "threat_key": {
			const paid = action === "pay_tab";
			const a = s.actors.flint;
			mark(s, id, paid ? "tab_paid" : "key_threat");
			mark(s, id, "proxy_seal");
			mark(s, id, "studied_duty");
			if (paid) {
				transfer(s, "tomas", -3, "Flint’s tavern tab");
				a.trust = Math.min(5, a.trust + 1);
			} else {
				a.suspicion = Math.min(2, a.suspicion + 1);
				mark(s, id, "forged_record");
				c.news.push({
					from: id,
					to: "bram",
					kind: "warning",
					hop: 1,
					due: s.simTime + 45,
					root: eventId(s),
				});
			}
			const line = paid
				? "Three crowns? Tomas has been chasing me for weeks. I’ll stamp the order myself. Append the master key."
				: "Leave Seraph out of this. I’ll stamp it. Append the master key. A warning reaches Bram in 45s unless Vale recalls it.";
			retain(s, id, {
				eventId: eventId(s),
				at: s.simTime,
				source: "player",
				text: paid
					? "You settled my tab with Tomas."
					: "You threatened to expose my lost forge key.",
				reliable: true,
				confidence: 100,
				importance: 3,
			});
			return note(s, line);
		}
		case "listen":
			mark(s, "flint", "inn_secret");
			return note(
				s,
				"Ash owes Vex three months’ wages. Flint left his key here. Pay his tab or threaten to tell Seraph. Iris copies anything sealed by Cedric.",
			);
		case "plant":
			if (s.actors.flint.knownFacts.includes("rumor_from_tomas"))
				relay(s, "ash", "warning");
			relay(s, id, "rumor");
			return note(
				s,
				"Tomas whispers your envoy story to Flint. Watch where it goes.",
			);
		case "confide":
			mark(s, "ash", "debt_known");
			mark(s, "flint", "debt_known");
			return note(
				s,
				"Ash fears his debt collector. Flint fears losing his forge key at the inn. Ask their confidants to help.",
			);
		case "bluff":
			relay(s, id, "warning");
			return note(s, "Paper means nothing in my caves. I’ll warn Ash.");
		case "tunnel":
			Object.assign(s, {
				floorId: "echo_caverns",
				x: 0,
				z: 3.6,
				y: 0,
				returnPortal: { floorId: "surface", x: 56, z: -70 },
			});
			return note(
				s,
				"Rowan led you beneath the mountains. Exit to the northern foothills.",
			);
		case "audit":
			return note(
				s,
				inquiry
					? `I need ${nameOf(inquiry.witness)} and ${nameOf(ties[inquiry.target][1])} to confirm ${nameOf(inquiry.target)}’s appointment.`
					: "No open case. Contradictory seals and repeated warnings attract attention.",
			);
		case "contest": {
			if (!inquiry) throw Error("No inquiry");
			const other = ties[inquiry.target][1];
			if (!loyal(s, inquiry.witness) || !loyal(s, other))
				return note(
					s,
					`I still require ${nameOf(inquiry.witness)} and ${nameOf(other)}.`,
				);
			mark(s, inquiry.target, "cleared");
			delete c.inquiry;
			return note(s, "Both signatures match. Isolde closed the inquiry.");
		}
		case "courier":
			mark(s, id, "sworn_to_player");
			return note(s, "Ash sent you? My courier seal is yours.");
		case "petition":
			mark(s, id, "sworn_to_player");
			return note(
				s,
				"Three signatures. I can bring your amendment before the Chancellor.",
			);
		case "agenda":
			mark(s, id, "agenda_clause");
			return note(
				s,
				"Aldric slipped your succession clause into the docket. The tower opens while three seats back you.",
			);
		case "divert":
			retain(s, id, {
				eventId: eventId(s),
				at: s.simTime,
				source: "treasury",
				text: "I moved ten crowns to your purse. The voucher will not survive an audit.",
				importance: 3,
				confidence: 100,
				reliable: true,
			});
			transfer(s, id, 10, "Diverted voucher", true, "vault");
			mark(s, id, "forged_record");
			return note(s, `The vault transferred ten crowns. ${c.funds} remain.`);
		case "bribe":
			if (
				!inquiry ||
				s.actors[inquiry.target].knownFacts.includes("delay_used")
			)
				return note(s, "The collectors refuse another payment.");
			transfer(s, id, -price(s), "Audit delay", true);
			inquiry.due += 60;
			mark(s, inquiry.target, "delay_used");
			return note(s, "The witness will be an extra minute.");
		case "reset_bell":
			t.heat = 0;
			t.next = 0;
			return note(s, "The alarm falls silent.");
		case "recall":
			c.news = [];
			return note(s, "The dispatch riders turned back.");
		case "title":
			mark(s, id, "title_issued");
			for (const peer of ["nyra", "aldric", "vale"] as const) {
				mark(s, peer, "official");
				s.actors[peer].trust += 1;
			}
			return note(
				s,
				"Nyra, Aldric and Vale recognize you as an official. Rowan refuses the register.",
			);
		case "patrol":
			Object.assign(s.actors.ash, {
				floorId: "surface",
				x: -43,
				z: 44,
				activity: "Guarding the bridge",
			});
			return note(s, "Ash now guards the southern approach.");
		case "reinstate":
			mark(s, id, "sworn_to_player");
			mark(s, id, "cleared");
			s.actors[id].suspicion = 0;
			t.order = true;
			return note(s, "The sentry’s orders hold. Bram opens the road.");
		default:
			throw Error("Unknown social action");
	}
}
