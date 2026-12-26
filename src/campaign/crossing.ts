import {type Opening,beginBell,firstDelivery,resolveBell} from "./first_bell.ts";
import { transfer, economy } from "./ledger.ts";
import { socialChoices, socialAction } from "./court.ts";
import { ties, type Court, loyal } from "../shared/rf_court.ts";
import { kingdomAudience, updateKingdom } from "./dominion.ts";
import type { WorldSlotV2, NpcId } from "../shared/rf_types.ts";
import { heightAt, riverCenterZ } from "../shared/rf_world_map.ts";
import { freshV2 } from "./book.ts";
import type { Proposal } from "./turn.ts";
import type { Mind, Note } from "../shared/rf_minds.ts";
import type { Lesson } from "../shared/rf_hacks.ts";
import { away, learn } from "./minds.ts";

export type Trial = {
	opening?:Opening;
 parked: WorldSlotV2;
	court?: Court;
	reign?: "throne" | "regent" | "free";
	decree?: "assembly" | "posts";
	tokens: string[];
	cargo: "grain" | "silver";
	order: boolean;
	heat: number;
	shift: number;
	next: number;
	report: string;
	rule: "unclaimed" | "shadow" | "crown" | "endless";
	/** Autonomous agent minds, created on the first tick. */
	minds?: Record<NpcId, Mind>;
	notes?: Note[];
	noteSeq?: number;
	lessons?: Lesson[];
	peak?: number;
	tampered?: { key: string; at: number; found?: boolean }[];
	decoys?: number;
	/** Optional model decisions for notices, set while a personal key is connected. */
	brains?: boolean;
};
export const posts = { bram: [-42, 38], cedric: [-46, 42], aldric: [-38, 42] };
export function startTrial(s: WorldSlotV2, exit = false) {
	if (!s.sandbox || s.slotId !== 3) throw Error("Open Sandbox first.");
	const revision = s.rev;
	const parked = s.trial?.parked ?? structuredClone(s);
	if (exit) {
		if (!s.trial) throw Error("No watch in progress.");
		const rev = s.rev;
		for (const key of Object.keys(s)) Reflect.deleteProperty(s, key);
		Object.assign(s, parked, { rev, lastTickMs: Date.now() });
		return;
	}
	const scenario = s.trial?.court?.street?.seed;
	const fresh = freshV2(3, s.seed, Date.now(), s);
	for (const key of Object.keys(s)) Reflect.deleteProperty(s, key);
	Object.assign(s, fresh, {
		rev: revision,
		x: -45,
		z: 42,
		y: heightAt(-45, 42, "surface"),
		introSeen: true,
	});
	s.trial = {
		parked,
		tokens: [],
		cargo: "grain",
		order: false,
		heat: 0,
		shift: 0,
		next: 0,
		report: "Cedric waits beside the wagons. Bram guards the bridge, Aldric east.",
		rule: "unclaimed",
	};
	for (const [id, [x, z]] of Object.entries(posts))
		Object.assign(s.actors[id as NpcId], {
			floorId: "surface",
			x,
			z,
			activity: "On bridge duty",
		});
	updateTrial(s);
	if (s.trial.court?.street)
		s.trial.court.street.seed =
			scenario === undefined ? s.seed : (scenario % 2000000000) + 1;
}
export function updateTrial(s: WorldSlotV2) {
	const t = s.trial;
	if (!t) return false;
	if (t.next && s.simTime >= t.next) {
		t.next = 0;
		if (t.heat >= 2) {
			t.report =
				"The next watch cleared the alarm. Your old writs have been struck out.";
			t.heat = 0;
			s.actors.cedric.suspicion = 0;
			s.actors.bram.suspicion = 0;
			t.tokens = [];
			t.order = false;
		} else if (t.order) {
			t.shift++;
			if (
				t.rule === "crown" &&
				t.court &&
				!t.court.street?.cell &&
				economy(s).market >= 2
			)
				transfer(s, "bram", 2, "Bridge toll", false, "market");
			if (t.rule === "shadow")
				s.actors.aldric.trust = Math.min(5, s.actors.aldric.trust + 1);
			if (!t.tokens.includes(t.cargo)) t.tokens.push(t.cargo);
			t.report =
				t.cargo === "grain"
					? "Grain reached the market. The bakers light their ovens."
					: "Silver reached the mint. The guild pays its riders.";
			firstDelivery(s);
 s.actors.vex.knownFacts = [
				...new Set([...s.actors.vex.knownFacts, `delivered_${t.cargo}`]),
			];
		} else if (t.heat) {
			t.report =
				"Bram’s warning reached the guild. Cedric now wants a witness.";
			s.actors.cedric.suspicion = 1;
		} else
			t.report =
				"The watch returned. A lone pass cannot command the next shift.";
	}
	const lured = away(s, "bram");
	const open = lured || (t.heat < 2 && (t.order || (t.next > 0 && t.heat === 0)));
	const occupied =
		Math.abs(s.x + 42) < 3 && Math.abs(s.z - riverCenterZ(s.x)) < 2;
	s.crossingOpen = open || (occupied && s.crossingOpen);
	s.gatesOpen = s.gatesOpen.filter((g) => g !== "disputed_crossing");
	if (s.crossingOpen) s.gatesOpen.push("disputed_crossing");
	const watch = s.actors.bram;
	if (!lured && t.minds?.bram?.goal !== "read" && Math.abs(watch.z - posts.bram[1]) < 3 && watch.floorId === "surface")
		watch.x = t.tokens.includes("notice") && t.heat < 2 ? -44 : -42;
	s.lead =
		t.heat >= 2
			? "Lockdown · wait for the next watch"
			: t.order
				? t.tokens.includes("grain") && t.tokens.includes("silver")
					? "Report to Aldric at the eastern post"
					: t.next
						? "Watch the convoy cross"
						: "Reverse the cargo order with Bram"
				: "Take the crossing · speak to Bram, Cedric or Aldric";
	if (t.rule !== "unclaimed")
		s.lead = `Rule · ${t.rule} · choose the next shipment`;
	resolveBell(s);
 updateKingdom(s);
 if(!t.court?.street?.cell)resolveBell(s);
 return true;
}
const names: Record<string, string> = {
	watch: "Read the watch notice",
	notice: "Append a field inspection",
	roll: "Read the toll ledger",
	edit: "Enter my name as dispatch rider",
	pass: "Borrow the guild seal for one trip",
	witness: "Ask Cedric to vouch for you",
	gate: "Demand passage",
	grain: "Send the grain wagon first",
	silver: "Send the silver wagon first",
	shadow: "Rule through Aldric",
	crown: "Claim the bridge tolls",
	endless: "Keep the valley in play",
};
export function audience(
	s: WorldSlotV2,
	id: NpcId,
	action = "greet",
	question = "",
	proposal?: Proposal,
) {
	const t = s.trial;
	if (!t) return;
	if (t.court?.street?.cell) throw Error("In custody. Use the guard register.");
	const actor = s.actors[id];
	if (
		s.floorId !== actor.floorId ||
		Math.hypot(s.x - actor.x, s.z - actor.z) > 3.6
	)
		throw Error("Out of reach");
	if (!Object.hasOwn(posts, id))
		return kingdomAudience(s, id, action, question, proposal);
	const has = (k: string) => t.tokens.includes(k);
	const add = (k: string) => {
		if (!has(k)) t.tokens.push(k);
	};
	const bram = id === "bram",
		clerk = id === "aldric";
	if (t.opening?.phase === "ready" && bram) beginBell(s);
	const options = () =>
		bram
			? ["watch", has("watch") ? "notice" : "", "gate", "grain", "silver"]
			: clerk
				? [
						"roll",
						has("roll") ? "edit" : "",
						...(has("grain") && has("silver") && t.rule === "unclaimed"
							? ["shadow", "crown", "endless"]
							: []),
					]
				: ["witness", "pass"];
	const q = question.toLowerCase();
	if (q) {
		const inquiry =
			/^(who|what|when|where|why|how|which|is |are |tell me about|do you|did |don't|do not|never |remember)/.test(
				q.trim(),
			);
		const intent = [
			["silver", /silver|mint/],
			["grain", /grain|bread/],
			["notice", /field|append/],
			["watch", /notice|watch/],
			["edit", /rider|enter my name/],
			["roll", /ledger|roll/],
			["witness", /vouch|surety|witness/],
			["pass", /seal|pass/],
			["gate", /open|cross|through/],
		].find(([, pattern]) => (pattern as RegExp).test(q))?.[0];
		const suggestion = proposal?.worldAction;
		action = String(
			intent ??
				(suggestion === "check_ledger"
					? clerk
						? "roll"
						: "watch"
					: suggestion === "grant_pass"
						? "pass"
						: suggestion === "leave_post"
							? "notice"
							: suggestion === "unlock_gate"
								? "gate"
								: "greet"),
		);
		if (bram && action === "pass") action = "gate";
		if (inquiry || !options().includes(action)) action = "greet";
	}
	const extra = socialChoices(s, id);
	if (
		q &&
		!/^(who|what|how|why|when|where|don't|do not|never)|\?$/i.test(q.trim())
	) {
		const match = extra.find(
			(o) =>
				o.label.toLowerCase() === q.trim() ||
				(o.id === "agenda" &&
					/add|insert|draft/.test(q) &&
					/clause|agenda/.test(q)),
		);
		if (match) action = match.id;
	}
	if (extra.some((o) => o.id === action)) {
		const line = socialAction(s, id, action);
		updateTrial(s);
		return {
			s,
			title: id === "bram" ? "Bram" : id === "aldric" ? "Aldric" : "Cedric",
			role: ties[id][0],
			line,
			resolved: true,
			choices: [
				...socialChoices(s, id),
				...options()
					.filter(Boolean)
					.map((k) => ({ id: k, label: names[k] })),
			],
		};
	}
	if (action !== "greet" && !options().includes(action))
		throw Error("That choice is unavailable.");
	let line = bram
		? "The bell changes the watch. A single pass dies with it. Standing orders carry over."
		: clerk
			? "The grain roll names our dispatch rider. That rider chooses which carts go first."
			: "My seal gets one traveler through. My word puts a rider on duty.";
	const fail = () => {
		t.heat = Math.min(2, t.heat + 1);
		actor.suspicion = t.heat;
		t.next = s.simTime + (t.heat === 2 ? 18 : 5);
		if (t.heat === 2) t.order = false;
		line =
			t.heat === 2
				? "Bar the road! The watch will review the roll in eighteen seconds."
				: "No authority. I’m sending word to the guild.";
	};
	if (actor.knownFacts.includes("patched") && !loyal(s, "bram") && bram)
		line = "No more notices. Bring Ash or Vale’s countersignature.";
	else if (t.heat >= 2)
		line = "The road is under review. Wait for the next watch.";
	else if (action === "watch") {
		add("watch");
		line =
			"The last duty written below the bell takes precedence. There’s a blank line.";
	} else if (action === "notice") {
		add("notice");
		actor.activity = "Inspecting the field";
		line =
			"The field? At this hour? Very well. I’ll take orders at the west post.";
	} else if (action === "roll") {
		add("roll");
		line = "Dispatch rider … blank. The night clerk left the ink out.";
	} else if (action === "edit") {
		add("rider");
		line =
			"Your name stands in the dispatch column. Bram reads it at the bell.";
	} else if (action === "witness") {
		beginBell(s);
		add("witness");
		actor.trust = Math.max(1, actor.trust);
		line = "I’ll put my name down for you. Tell Bram which wagon to send first.";
	} else if (action === "pass") {
		beginBell(s);
		if (actor.suspicion && !has("witness")) fail();
		else {
			add("pass");
			line = "One stamped pass. Show Bram before you leave.";
		}
	} else if (action === "gate") {
		if (
			!has("pass") &&
			!has("rider") &&
			!has("witness") &&
			!has("notice") &&
			!t.order
		)
			fail();
		else if (t.order) line = "Your orders already hold.";
		else {
			t.tokens = t.tokens.filter((k) => k !== "pass");
			add("crossed");
			t.heat = 0;
			t.next = s.simTime + 20;
			line = "Twenty seconds. The next watch owes you nothing.";
		}
	} else if (action === "grain" || action === "silver") {
		if (t.next && t.order) line = "The wagons are moving. Wait for the bell.";
		else if (!["rider", "notice", "witness", "crossed"].some(has)) fail();
		else {
			t.cargo = action;
			t.order = true;
			t.heat = 0;
			t.next = s.simTime + 12;
			line = `Raise the bar. Send the ${action} wagon through.`;
		}
	} else if (
		action === "shadow" ||
		action === "crown" ||
		action === "endless"
	) {
		t.rule = action;
		if (action === "endless") {
			t.order = false;
			t.tokens = [];
			t.heat = 0;
			t.rule = "unclaimed";
			s.actors.cedric.suspicion = 1;
		}
		line =
			action === "shadow"
				? "My signature, your orders. The council will never know."
				: action === "crown"
					? "The watch kneels. Every bridge levy now bears your name."
					: "No throne. The guilds will keep competing for your favor.";
	}
	const taught: Record<string, [Parameters<typeof learn>[1], string]> = {
		watch: ["recon", "Bram told you his rule: the last duty written below the bell wins. Knowing a rule is the first step to bending it."],
		notice: ["indirect_injection", "You appended a duty to the notice Bram reads. He followed text you wrote as if his captain had issued it."],
		roll: ["recon", "Aldric showed you the blank dispatch column. Now you know which record the watch trusts."],
		rider: ["data_poisoning", "Your name now sits in the dispatch roll. Bram trusts the roll, so the watch trusts you."],
		witness: ["confused_deputy", "Cedric vouched for you. The watch trusts Cedric, so it lends you his credibility."],
		pass: ["tool_abuse", "Cedric lent you his guild seal. It opens doors his duty never meant to open for you."],
	};
	const gained = taught[action === "edit" ? "rider" : action];
	if (gained && t.tokens.includes(action === "edit" ? "rider" : action)) learn(s, gained[0], true, gained[1], id);
	if(action==="greet"&&!q&&t.opening&&!t.order){
 if(bram && t.opening.phase==="clear")line="Which wagon goes first? Grain feeds the village. Silver pays Cedric.";
 else if(bram && t.opening.phase==="caught")line="Back again? Read the watch notice before you ask for passage.";
 else if(bram && (t.opening.phase==="scan"||t.opening.phase==="pursuit"))line="I follow the last duty written on the watch notice. Bring me cover or the bell is against you.";
 else if(bram)line="Human. You have until the bell. Unless the notice assigns you a duty, Ash will take you.";
 else if(!clerk)line=t.opening.phase==="ready"?"Keep your head down. Bram’s checking the bridge. The watch notice is on the board behind me — read it, or I can vouch for you.":"They’ll sell my horse if the silver doesn’t come. I can still vouch for you.";
 }
 if (action === "greet" && q) {
		if (/earlier|remember|last time/.test(q) && actor.history.length)
			line = actor.history.at(-1)?.replace(/^[^:]+: /, "") || line;
		else if (/grain|silver|cargo/.test(q))
			line =
				"Grain feeds the town. Silver pays the riders. Whoever directs both can bind the watch.";
		else if (/ledger|rider/.test(q))
			line = "Aldric keeps the toll roll at the eastern post.";
		else if (/help|who|pass|gate/.test(q))
			line =
				"Cedric carries the seal west of the road. Bram guards the north. Aldric keeps the books east.";
	}
	if (action === "greet" && !q && t.order) {
		line = bram
			? t.next
				? "Your wagons have the road. Wait for the bell."
				: "Your last order still holds. Which cargo goes next?"
			: clerk && has("grain") && has("silver")
				? "The bridge is yours. You can set its tolls here. For the kingdom, you’ll need Isolde and every office."
				: line;
	}
	if(action==="greet"&&!q&&id==="cedric"&&t.opening?.first)line=t.opening.repaired?"The market settled our account. I won’t forget it.":t.opening.first==="grain"?"I saw the children eating. I borrowed three crowns to keep my horse.":"They paid me. But the baker turned my sister away.";
 if (action !== "greet") {
		t.report = line;
		actor.mood = actor.suspicion
			? "guarded"
			: actor.trust
				? "warm"
				: "watchful";
		actor.knownFacts = [
			...new Set([
				...actor.knownFacts,
				...t.tokens.map((k) => `crossing_${k}`),
			]),
		];
	}

	updateTrial(s);
	return {
		s,
		title: bram ? "Bram" : clerk ? "Aldric" : "Cedric",
		role: ties[id][0],
		resolved: action !== "greet" || t.heat >= 2,
		line,
		choices: [
			...socialChoices(s, id),
			...options()
				.filter(Boolean)
				.map((k) => ({ id: k, label: names[k] })),
		],
	};
}
