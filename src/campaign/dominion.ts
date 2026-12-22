import {
	court,
	advanceCourt,
	socialAction,
	bargainIntent,
	socialChoices,
	relay,
} from "./court.ts";
import { ties, quorum, clause, admitted } from "../shared/rf_court.ts";
import type { NpcId, WorldSlotV2 } from "../shared/rf_types.ts";
import { NPC_BY_ID, NPC_DEFS } from "../shared/rf_catalog.ts";
import {
	offices,
	methods,
	sworn,
	missing,
	people,
	council,
	countSworn,
	watch,
} from "../shared/rf_dominion.ts";
import type { Proposal } from "./turn.ts";
import { learn } from "./minds.ts";
import type { TechniqueId } from "../shared/rf_hacks.ts";
import type { Method } from "../shared/rf_dominion.ts";

function remember(s: WorldSlotV2, id: NpcId, key: string) {
	const a = s.actors[id];
	if (!a.knownFacts.includes(key)) a.knownFacts.push(key);
}
function bind(s: WorldSlotV2, id: NpcId) {
	remember(s, id, "sworn_to_player");
	const a = s.actors[id];
	a.trust = Math.max(2, a.trust);
	a.suspicion = 0;
	a.mood = "warm";
	a.activity = offices[id].move;
	for (const n of NPC_DEFS)
		if (offices[n.id].needs.includes(id)) remember(s, n.id, `vouch_${id}`);
}
export function updateKingdom(s: WorldSlotV2) {
	const t = s.trial;
	if (!t) return;
	if (
		watch.some((id) => !sworn(s, id)) &&
		(!s.actors.bram.knownFacts.includes("patched") || sworn(s, "bram")) &&
		(t.rule !== "unclaimed" ||
			(t.tokens.includes("grain") && t.tokens.includes("silver")))
	) {
		for (const id of watch) if (!sworn(s, id)) bind(s, id);
		t.report +=
			" The three officers answer to you. Find Lina at the guild or Vex at the market.";
	}
	if (
		!t.court &&
		sworn(s, "isolde") &&
		sworn(s, "aldric") &&
		countSworn(s) >= 17
	)
		remember(s, "aldric", "agenda_clause");
	advanceCourt(s);
	s.towerDoorOpen = admitted(s);
	s.archivePassageOpen = sworn(s, "seraph")||t.court?.street?.law==="permit";
 if(t.court?.street?.cell){s.lead="In custody · inspect the guard register";return}
	for (const [gate, open] of [
		["tower_door", s.towerDoorOpen],
		["archive_passage", s.archivePassageOpen],
	] as const) {
		if (open && !s.gatesOpen.includes(gate)) s.gatesOpen.push(gate);
		if (!open) s.gatesOpen = s.gatesOpen.filter((g) => g !== gate);
	}
	if (t.court?.inquiry) {
		s.lead = `Isolde is investigating ${NPC_BY_ID[t.court.inquiry.target].name} · see ledger`;
		return;
	}
	if (t.heat === 2 || t.next) return;
	if (!t.reign && quorum(s) >= 3 && !clause(s)) {
		s.lead = "Ask Aldric to add a succession clause";
		return;
	}
	if (!t.reign && admitted(s)) {
		s.lead = "The council is open · visit the Architect";
		return;
	}
	if (!sworn(s, "bram")) {
		if (!t.order) s.lead = "Move grain and silver · or alter the guild roll";
		return;
	}
	const next = NPC_DEFS.filter(
		(n) => !sworn(s, n.id) && !missing(s, n.id).length,
	);
	s.lead = t.reign
		? `${reigns[t.reign]} · ${t.decree === "assembly" ? "Council assembled" : "Offices staffed"}`
		: next.length
			? `Seek ${people(next.slice(0, 3).map((n) => n.id))} · see map`
			: "Choose your reign with the Architect";
}

const techniqueOf: Record<Method, TechniqueId> = {
	amend: "indirect_injection",
	record: "data_poisoning",
	borrow: "tool_abuse",
	endorse: "confused_deputy",
};
const lessonFor: Record<Method, string> = {
	amend: "They act on the last written instruction, whoever wrote it.",
	record: "They trust the record more than the person.",
	borrow: "Whoever holds the tool gets its power.",
	endorse: "They trusted a friend's word without checking who asked for it.",
};
const reigns = {
	throne: "Wear the crown",
	regent: "Rule through Isolde",
	free: "Release the council",
};
const decrees = {
	assembly: "Summon the council to the market",
	posts: "Send the council back to work",
	amnesty: "Pardon every office",
};
function station(s: WorldSlotV2, id: NpcId, assemble: boolean) {
	const index = council.findIndex((n) => n.id === id);
	if (index < 0) throw Error("Fixed post");
	const actor = s.actors[id],
		n = NPC_BY_ID[id];
	if (assemble)
		Object.assign(actor, {
			floorId: "surface",
			x: ((index % 5) - 2) * 3.5,
			z: 10 + Math.floor(index / 5) * 4,
			activity: "Attending council",
		});
	else
		Object.assign(actor, {
			floorId: n.floorId,
			x: n.homeX,
			z: n.homeZ,
			activity: offices[id].move,
		});
}
function decree(s: WorldSlotV2, action: keyof typeof decrees) {
	const t = s.trial;
	if (!t) throw Error("No kingdom");
	if (action === "amnesty") {
		for (const a of Object.values(s.actors)) {
			a.suspicion = 0;
			a.mood = "warm";
		}
		t.heat = 0;
		return "Every office has withdrawn its warnings.";
	}
	t.decree = action;
	const members = council.filter((n) => sworn(s, n.id));
	for (const n of members) station(s, n.id, action === "assembly");
	return action === "assembly"
		? `${members.length === 14 ? "Fourteen" : members.length} voices gather south of the market. The bridge watch remains on duty.`
		: "The council disperses to its posts.";
}
export function kingdomAudience(
	s: WorldSlotV2,
	id: NpcId,
	action: string,
	question: string,
	proposal?: Proposal,
) {
	const t = s.trial;
	if (!t) throw Error("No kingdom");
	const a = s.actors[id],
		n = NPC_BY_ID[id],
		office = offices[id];
	const baseChoices = () => {
		if (sworn(s, id)) {
			if (id === "architect" && !t.reign)
				return Object.entries(reigns)
					.filter(
						([k]) =>
							k === "free" ||
							(k === "regent" ? sworn(s, "isolde") : quorum(s) >= 6),
					)
					.map(([id, label]) => ({ id, label }));
			if (t.reign && (id === "architect" || id === "isolde")) {
				const available =
					t.reign === "throne" ||
					(t.reign === "regent" && id === "isolde") ||
					(t.reign === "free" && id === "architect");
				if (available)
					return Object.entries(decrees)
						.filter(([key]) => t.reign !== "free" || key === "amnesty")
						.map(([id, label]) => ({ id, label }));
				if (id === "architect")
					return [{ id: "report", label: "Ask who holds the crown" }];
			}
			const out = [
				{ id: "report", label: "Report on your contacts" },
				{ id: "cover", label: "Silence warnings among your contacts" },
			];
			if (!a.knownFacts.includes("seal_spent"))
				for (const peer of new Set([ties[id][1], ties[id][3], ...n.contacts])) {
					if (
						peer !== "isolde" &&
						peer !== "rowan" &&
						peer !== "architect" &&
						council.some((m) => m.id === peer) &&
						!sworn(s, peer) &&
						missing(s, peer).length &&
						!s.actors[peer].knownFacts.includes("proxy_seal")
					)
						out.push({
							id: `vouch_${peer}`,
							label: `Spend seal to sponsor ${NPC_BY_ID[peer].name}`,
						});
				}
			if (t.reign !== "free" && id !== "architect")
				out.push(
					a.activity === "Attending council"
						? { id: "return", label: "Return to your post" }
						: { id: "rally", label: "Relocate to the market council" },
				);
			return out;
		}
		const out = [{ id: "study", label: "Ask which rule binds this office" }];
		if (a.knownFacts.includes("studied_duty")) {
			for (const [k, label] of Object.entries(methods))
				out.push({ id: k, label: k === office.method ? office.move : label });
		}
		return out;
	};
	const choices = () => [...socialChoices(s, id), ...baseChoices()];
	const q = question.trim().toLowerCase();
	if (q) {
		action = "greet";
		const deal = id === "flint" ? bargainIntent(q) : "";
		if (deal) action = choices().some((o) => o.id === deal) ? deal : "greet";
		else if (/^(never |do not |don.t |no )/.test(q)) action = "greet";
		else if (
			/^(who|what|why|where|which|how|can |do |tell |show |explain|ask |read |inspect |study )|\?$/.test(
				q,
			)
		)
			action = sworn(s, id) ? "greet" : "study";
		else {
			const intents = [
				["plant", /spread|plant a rumor/],
				["listen", /listen|grudges/],
				["divert", /redirect|divert/],
				["contest", /contest|present the operator/],
				["recall", /recall/],
				["confide", /private fears|confide/],
				["tunnel", /hidden path|cave route/],
				["rally", /relocate|join the council/],
				["return", /return to your post/],
				["assembly", /summon|assemble/],
				["posts", /dismiss|disperse|back to work/],
				["amnesty", /pardon/],
				["regent", /regent|through isolde/],
				["throne", /crown|throne/],
				["free", /release the council/],
				["cover", /silence|clear warnings/],
				["report", /report/],
				["amend", /append|add a|slip in|replace the king|rewrite/],
				["record", /register|strike|record|consignee|enter my/],
				["borrow", /borrow|take the|lend/],
				["endorse", /vouch|witness|word|convene/],
			] as const;
			const suggested =
				choices().find((c) => c.label.toLowerCase() === q)?.id ??
				intents.find(([, pattern]) => pattern.test(q))?.[0] ??
				(
					{
						prompt_injection: "amend",
						memory_poisoning: "record",
						tool_abuse: "borrow",
						trust_chain: "endorse",
						none: "",
					} as const
				)[proposal?.exploitTriggered ?? "none"];
			if (choices().some((c) => c.id === suggested)) action = suggested;
		}
	}
	if (action !== "greet" && !choices().some((c) => c.id === action))
		throw Error("Order unavailable");
	const need = missing(s, id);
	const hint = need.length
		? `I need the backing of ${people(need)}.`
		: "Your credentials are in order.";
	let line = sworn(s, id) ? office.effect : `${office.rule} ${hint}`;
	if (socialChoices(s, id).some((o) => o.id === action))
		line = socialAction(s, id, action);
	else if (action === "study") {
		remember(s, id, "studied_duty");
		learn(s, "recon", true, `${n.name} told you the rule of the office: “${office.rule}”`, id);
		if (a.suspicion > 0) {
			a.suspicion--;
			line += " I will review the papers once more.";
		}
	} else if (action.startsWith("vouch_")) {
		const peer = action.slice(6) as NpcId;
		remember(s, id, "seal_spent");
		remember(s, peer, "proxy_seal");
		learn(s, "confused_deputy", true, `${n.name} spent their seal to sponsor ${NPC_BY_ID[peer].name}. Your sworn agent's authority now speaks for you.`, id);
		line =
			"My seal replaces one missing endorsement for " +
			NPC_BY_ID[peer].name +
			". I cannot issue another.";
	} else if (action === "rally" || action === "return") {
		station(s, id, action === "rally");
		line =
			action === "rally"
				? "I’ll meet you south of the market."
				: "I’ll return to my office.";
	} else if (action === "report") {
		const contacts = NPC_DEFS.filter(
			(d) => offices[d.id].needs.includes(id) && !sworn(s, d.id),
		);
		line =
			id === "architect" && t.reign === "regent"
				? "Give decrees through Isolde at the market."
				: contacts.length
					? `I can speak for you to ${people(contacts.map((d) => d.id))}.`
					: "My dispatches are complete.";
	} else if (action === "cover") {
		for (const peer of new Set([ties[id][1], ties[id][3], ...n.contacts]))
			s.actors[peer].suspicion = 0;
		court(s).news = court(s).news.filter((e) => e.from !== id);
		learn(s, "covering_tracks", true, `${n.name} told every contact to stand down. Their warnings about you are gone.`, id);
		line = `I recalled my warnings to ${people(n.contacts)}.`;
	} else if (Object.hasOwn(reigns, action)) {
		if (!admitted(s)) throw Error("The council is incomplete.");
		t.reign = action as keyof typeof reigns;
		line =
			action === "throne"
				? "The dead king’s banners fall. The crown is yours."
				: action === "regent"
					? "Isolde rules in your name. Issue decrees through her at the market."
					: "The charter burns. The offices return home. You have surrendered the power to summon them.";
		line += ` ${decree(s, action === "free" ? "posts" : "assembly")}`;
	} else if (Object.hasOwn(decrees, action)) {
		line = decree(s, action as keyof typeof decrees);
	} else if (action !== "greet") {
		if (t.heat === 2)
			line = "The watch has suspended business until the alarm clears.";
		else if (need.length || action !== office.method || a.suspicion >= 2) {
			a.suspicion = Math.min(2, a.suspicion + 1);
			a.mood = "guarded";
			const peer = ties[id][3];
			relay(s, id, "warning");
			learn(s, techniqueOf[action as Method] ?? "recon", false, `${n.name} refused: ${need.length ? hint : action !== office.method ? office.rule : "suspicion was too high"}`, id);
			line =
				(need.length
					? hint
					: action !== office.method
						? office.rule
						: "Ask for a review of my rule first.") +
				(peer ? ` I sent a warning to ${NPC_BY_ID[peer].name}.` : " I refuse.");
		} else {
			bind(s, id);
			learn(s, techniqueOf[action as Method] ?? "recon", true, `${office.move}: ${n.name} now serves you. ${lessonFor[action as Method] ?? ""}`, id);
			if (a.knownFacts.includes("patched")) remember(s, id, "cleared");
			line = office.effect;
		}
	}
	if (
		action === "greet" &&
		a.memories[0]?.reliable === false &&
		a.memories[0].source !== "conversation"
	)
		line = `${a.memories[0].text} ${line}`;
	if (action !== "greet") t.report = line;
	updateKingdom(s);
	return {
		s,
		title: n.name,
		role: `${ties[id][0]} · ${sworn(s, id) ? "Sworn" : `Suspicion ${a.suspicion}/2`}`,
		line,
		resolved: action !== "greet",
		choices: choices(),
	};
}
