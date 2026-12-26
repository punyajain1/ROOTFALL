// Shared single-player rules engine for ROOTFALL · Seize the Kingdom.
// Runs inside the browser campaign worker. Validates proximity, floor,
// revision, permissions, funds and stage before any effect. Model output,
// rumors and notes never grant authority on their own.

import { economy, transfer } from "./ledger.ts";
import { retain, eventId } from "./memory.ts";
import { specialist, positionAt } from "../shared/rf_specialists.ts";
import { beginBell, resolveBell } from "./first_bell.ts";
import { fight, admitted, canRide, ties } from "../shared/rf_court.ts";
import { advanceCombat, advanceTrail, combat, work, contract } from "./contracts.ts";
import { sworn, records } from "../shared/rf_dominion.ts";
import { business } from "./business.ts";
import { street, props, treasury } from "./street.ts";
import { updateKingdom } from "./dominion.ts";
import { audience, updateTrial, startTrial } from "./crossing.ts";
import { NPC_BY_ID, NPC_DEFS } from "../shared/rf_catalog.ts";
import { movePlayerV2, WORLD_PROPS } from "../shared/rf_movement.ts";
import { scheduledActorPose } from "../shared/rf_npc_sim.ts";
import { BOARDS } from "../shared/rf_minds.ts";
import {
	CHUNK_SIZE,
	LOCATION_BY_ID,
	doorAt,
	heightAt,
} from "../shared/rf_world_map.ts";
import { presentOrder, minds, noteRank, postNote, stepMinds, tamper, witness, learn } from "./minds.ts";
import type {
	ActionReplyV2,
	LocationId,
	NpcId,
	WorldSlotV2,
} from "../shared/rf_types.ts";

function discoverLocation(s: WorldSlotV2, locId: LocationId): void {
	if (!s.discoveredLocations.includes(locId)) s.discoveredLocations.push(locId);
}

function discoverChunks(s: WorldSlotV2): void {
	if (s.floorId !== "surface") return;
	const cx = Math.floor(s.x / CHUNK_SIZE);
	const cz = Math.floor(s.z / CHUNK_SIZE);
	for (let i = cx - 1; i <= cx + 1; i++)
		for (let j = cz - 1; j <= cz + 1; j++) {
			const key = `${i},${j}`;
			if (!s.exploredChunks.includes(key)) s.exploredChunks.push(key);
		}
	for (const loc of Object.values(LOCATION_BY_ID))
		if (Math.hypot(s.x - loc.x, s.z - loc.z) < 12.5) discoverLocation(s, loc.id);
}

/**
 * Bounded simulation tick. Advances the clock, moves agents (autonomous minds
 * in the kingdom, fixed schedules in free exploration), combat and court.
 * Zero model calls.
 */
export function advanceSimulationV2(
	s: WorldSlotV2,
	deltaSec = 0,
	nowMs = Date.now(),
): { changed: boolean } {
	const rawDt =
		deltaSec > 0
			? Math.min(deltaSec, 300)
			: Math.max(0, Math.min(300, (nowMs - (s.lastTickMs || nowMs)) / 1000));
	const encounter = fight(s);
	if (!encounter && rawDt < 0.25 && deltaSec <= 0) return { changed: false };
	s.lastTickMs = nowMs;
	s.simTime = Math.round((s.simTime + rawDt) * 100) / 100;
	s.clockHour = (s.clockHour + rawDt / 120) % 24;
	s.weather = (["clear", "mist", "rain", "wind"] as const)[Math.floor(s.simTime / 150) % 4];
	if (s.trial) stepMinds(s, rawDt);
	else
		for (const def of NPC_DEFS) {
			const actor = s.actors[def.id];
			const pose = scheduledActorPose(def.id, s.simTime);
			actor.activity = pose.label;
			if (def.floorId === "surface") {
				actor.x = pose.x;
				actor.z = pose.z;
			}
		}
	if (encounter) advanceCombat(s, encounter);
	const changed = updateTrial(s) || !!encounter || rawDt >= 15;
	return { changed };
}

function randomHex(length: number) {
	return Array.from(crypto.getRandomValues(new Uint8Array(length)), (n) =>
		n.toString(16).padStart(2, "0"),
	).join("");
}

function nearBoard(s: WorldSlotV2, key: string) {
	const b = BOARDS[key];
	return !!b && b.floorId === s.floorId && Math.hypot(s.x - b.x, s.z - b.z) <= 3.2;
}
function boardReply(s: WorldSlotV2, key: string) {
	const b = BOARDS[key];
	const n = s.trial?.notes?.find((x) => x.board === key);
	return {
		s,
		role: "Notice board",
		title: b.label,
		line: [
			n ? `Your notice: “${n.text}”\n${n.outcome}${n.read.length ? ` · read by ${n.read.map((id) => NPC_BY_ID[id].name).join(", ")}` : ""}` : "No notice of yours hangs here.",
			`Readers: ${b.readers.map((id) => NPC_BY_ID[id].name).join(", ")}. A notice that names a trusted signer, a place and some urgency works best. Agents who were fooled before check more carefully.`,
		].join("\n\n"),
		choices: [{ id: "compose_note", label: n ? "Replace your notice" : "Post a forged notice" }],
	};
}

export async function runAction(
	s: WorldSlotV2,
	op: string,
	payload: Record<string, unknown>,
): Promise<Omit<ActionReplyV2, "active">> {
	const reply = await act(s, op, payload);
	if (s.trial) noteRank(s);
	return reply;
}
/** Alias kept for the rules tests. */
export const handleActionV2 = runAction;

async function act(
	s: WorldSlotV2,
	op: string,
	payload: Record<string, unknown>,
): Promise<Omit<ActionReplyV2, "active">> {
	const nearActor = (id: NpcId, maxDist = 3.6) => {
		const a = s.actors[id];
		return a && a.floorId === s.floorId && Math.hypot(s.x - a.x, s.z - a.z) <= maxDist;
	};
	const nearProp = (propId: string) => {
		const p = WORLD_PROPS.find((w) => w.id === propId);
		return p && p.floorId === s.floorId && Math.hypot(s.x - p.x, s.z - p.z) <= p.radius + 0.6;
	};

	if (op === "crossing_trial") {
		if (payload.expectedRev !== s.rev) throw Error("Reload this journey.");
		startTrial(s, payload.mode === "exit");
		if (s.trial) {
			s.trial.opening = { phase: "ready", due: 0, last: 0 };
			if (typeof payload.scenario === "number") street(s).seed = payload.scenario;
			resolveBell(s);
			minds(s);
		}
		return { s, line: s.lead };
	}
	if (op === "minds_ai") {
		if (!s.trial) return { s, line: "" };
		s.trial.brains = payload.on === true;
		return { s, line: s.trial.brains ? "Agents may consult the model about notices." : "Agents decide with the local planner." };
	}
	if (s.trial?.court?.street?.cell && !["walk", "tick", "interact_prop", "intro_seen"].includes(op))
		throw Error("Use the guard register or wait for release.");
	const enemy = fight(s);
	if (!enemy && op === "interact_prop" && payload.propId === "skirmish" && s.trial)
		return { s, line: "Encounter over." };
	if (enemy && op !== "tick" && op !== "walk") {
		if (op !== "interact_prop" || payload.propId !== "skirmish" || payload.expectedRev !== s.rev)
			throw Error("Resolve the encounter first.");
		return combat(s, enemy, String(payload.sub));
	}
	if (op === "post_note") {
		const board = String(payload.board ?? "");
		if (!s.trial || !nearBoard(s, board) || payload.expectedRev !== s.rev || street(s).cell)
			throw Error("Stand at the notice board to post.");
		const line = postNote(s, board, String(payload.text ?? ""), payload.sealed === true);
		if (board === "crossing_notice") beginBell(s);
		return { ...boardReply(s, board), line };
	}
	if (s.trial && op === "interact_prop") {
		const key = String(payload.propId);
		if (key === "rider_tag") {
			const o = s.trial.opening;
			if (!o || !["ready", "scan", "pursuit"].includes(o.phase) || payload.expectedRev !== s.rev || s.floorId !== "surface" || !(Math.hypot(s.x + 47, s.z - 39) < 2.4) || street(s).cell)
				throw Error("The tag is out of reach.");
			beginBell(s);
			o.route = "tag";
			s.trial.tokens.push("rider");
			updateTrial(s);
			learn(s, "impersonation", true, "You stole a dispatch rider's tag. The watch checks the tag, not the face.");
			return { s, title: "Borrowed identity", line: "The tag reads DISPATCH RIDER. Show Bram you can decide which wagon leaves first.", soundCue: "The watch accepts your stolen name." };
		}
		const worker = specialist(key);
		if (worker) {
			const point = positionAt(worker, s.clockHour, s.trial?.court?.economy);
			if (payload.expectedRev !== s.rev || s.floorId !== "surface" || !(Math.hypot(s.x - point.x, s.z - point.z) <= 3))
				throw Error("Move closer and review the offer.");
			return contract(s, key, String(payload.sub || "q_board"));
		}
		if (key.startsWith("grain_")) {
			if (!nearProp(key) || payload.expectedRev !== s.rev) throw Error("Move closer to the cart.");
			return contract(s, key, String(payload.sub || "q_inspect"));
		}
		if (BOARDS[key] && !Object.hasOwn(records, key)) {
			if (!nearBoard(s, key)) throw Error("Board out of reach.");
			return boardReply(s, key);
		}
		if (!nearProp(key) || !Object.hasOwn(records, key)) throw Error("Record out of reach.");
		const record = records[key];
		if (!record) throw Error("Unknown record.");
		const [id, hint, label] = record;
		const actor = s.actors[id];
		const complete = actor.knownFacts.includes("proxy_seal") || sworn(s, id);
		const title = `${NPC_BY_ID[id].name} · ${ties[id][0]}`;
		const extra = props(s, key),
			detained = street(s).cell;
		if (typeof payload.sub === "string" && payload.sub.startsWith("q_")) {
			if (payload.expectedRev !== s.rev) throw Error("Review the current terms.");
			return contract(s, key, payload.sub);
		}
		if (payload.sub === "compose_note" && BOARDS[key]) return boardReply(s, key);
		const options = [
			...(detained ? [] : work(s, key)),
			...extra.map(({ id, label }) => ({ id, label })),
			...(BOARDS[key] && !detained ? [{ id: "compose_note", label: "Post a forged notice" }] : []),
		];
		const match = extra.find((x) => x.id === payload.sub);
		if (match && payload.expectedRev === s.rev) return { s, title, line: match.run() };
		if (!payload.sub && !detained && key === "market_board" && s.trial.court?.economy?.active?.some((a) => a.freight?.stage === "deliver"))
			return { s, title: "Village ovens", line: "The baker draws back the shutters. Unload the cart beside the oven.", choices: options };
		if (!payload.sub && !detained && key === "farm_ledger" && s.trial.court?.economy?.active?.some((a) => a.key === "grain"))
			return { s, title: "Alder Farmstead · Harvest tally", line: "Five sacks for the market. The axle split under the load. Someone stamped the dispatch for the palace.", choices: options };
		if (complete || detained)
			return { s, title, line: detained ? "Choose a release or wait for parole." : "This office already recognizes your papers.", choices: options };
		if (!payload.sub) return { s, title, role: "Unattended record", line: hint, choices: [{ id: "alter", label }, ...options] };
		if (payload.sub !== "alter" || payload.expectedRev !== s.rev || s.trial.heat === 2) throw Error("Amendment refused.");
		const seen = witness(s, `paper_${key}`, `altering the ${label.toLowerCase()}`);
		actor.knownFacts.push("proxy_seal", "studied_duty", "forged_record");
		tamper(s, key);
		const names = seen.map((w) => NPC_BY_ID[w].name).join(" and ");
		learn(
			s,
			key === "memory_lanterns" ? "memory_poisoning" : "data_poisoning",
			true,
			`You rewrote a record ${NPC_BY_ID[id].name} relies on. ${seen.length ? `${names} saw you and will report it unless stopped.` : "Nobody saw you. The owner may still notice later."}`,
			id,
		);
		s.trial.report = `${NPC_BY_ID[id].name} now recognizes your papers. One endorsement waived.${seen.length ? ` ${names} saw you.` : ""}`;
		updateKingdom(s);
		return { s, title, line: s.trial.report, soundCue: seen.length ? "Someone gasps behind you." : "The ink dries." };
	}
	if (s.trial && !["walk", "actor_action", "tick", "intro_seen", "door", "fast_travel", "map_add_marker", "map_remove_marker", "map_add_note"].includes(op))
		throw Error("That action is not part of the kingdom.");
	if (op === "intro_seen") {
		s.introSeen = true;
		return { s, line: "" };
	}

	if (op === "walk") {
		const steps = payload.steps as [number, number][];
		for (const [dx, dz] of steps) {
			if (Math.hypot(dx, dz) > 0.62) throw Error("Step too large");
			if (fight(s)) break;
			const x = s.x,
				z = s.z;
			if (movePlayerV2(s, dx, dz)) advanceTrail(s, Math.hypot(x - s.x, z - s.z));
			if (nearActor("bram", 1.55)) beginBell(s);
		}
		discoverChunks(s);
		if (s.trial && street(s).exposure >= 4) updateKingdom(s);
		return { s, line: "" };
	}

	if (op === "door") {
		if (s.trial) street(s).hidden = 0;
		const loc = doorAt(s.x, s.z, s.floorId);
		if (!loc) throw Error("No door in reach");
		if (s.floorId === "surface") {
			if (s.trial && loc.id === "memory_house" && !treasury(s))
				return { s, role: "Sealed Threshold", title: "Treasury · Memory House", line: "Use an Archive-backed inspector cloak, press a dispatch decree, change the market tax roll, divert Bram’s patrol, buy Vex’s testimony, or lure Maren away with a notice. Watch J for shift gaps." };
			if (s.trial && loc.id === "clock_tower" && !admitted(s))
				return { s, role: "Sealed Threshold", title: "The royal lock", line: "Secure three institutions and have Aldric draft the succession clause." };
			s.returnPortal = { x: loc.x, z: loc.z + 2.0, floorId: "surface" };
			s.floorId = loc.interiorFloor || "surface";
			s.x = 0;
			s.z = 3.6;
			s.y = 0;
			discoverLocation(s, loc.id);
			return {
				s,
				line: `Entered ${loc.name}.`,
				soundCue:
					s.floorId === "waterfall_cave"
						? "Muffled roar of falling water echoes off wet stone."
						: s.floorId === "echo_caverns"
							? "Crystal chimes ring softly down the cavern wall."
							: `Timber hinges creak as you step inside ${loc.name}.`,
			};
		}
		const back = s.returnPortal || { x: loc.x, z: loc.z + 2.0, floorId: "surface" as const };
		s.floorId = back.floorId;
		s.x = back.x;
		s.z = back.z;
		s.y = heightAt(s.x, s.z, s.floorId);
		return { s, line: `Returned outside ${loc.name}.` };
	}

	if (op === "fast_travel") {
		if (s.trial?.court?.economy?.active?.some((a) => (a.key.startsWith("dorian") && a.step === 1) || a.freight?.stage === "carry" || a.freight?.stage === "check" || a.freight?.stage === "deliver"))
			return { s, line: "Escort in progress. Walk to the next checkpoint or abandon at the board." };
		if (s.trial) {
			const v = street(s);
			v.hidden = 0;
			if (v.exposure >= 3 && !v.flags.includes("cloak"))
				return { s, line: "Denied · Wanted. Visit Lina or find an inspector cloak at the guard station." };
		}
		const target = String(payload.locationId || "") as LocationId;
		const loc = LOCATION_BY_ID[target];
		if (!loc) throw Error("Unknown destination");
		if (s.trial && (!loc.fastTravel || !canRide(s) || s.trial.heat === 2))
			return { s, line: "Denied · Secure Lina’s healer route or Vale’s dispatch seal and wait for alarms to clear." };
		if (!s.sandbox && !s.discoveredLocations.includes(target))
			return { s, line: "Denied · Visit this location on foot before fast travel unlocks." };
		s.floorId = "surface";
		s.x = loc.x;
		s.z = loc.z + (s.trial && target === "market" ? 4 : loc.hasInterior ? 2.4 : 0);
		s.y = heightAt(s.x, s.z, "surface");
		discoverChunks(s);
		return { s, line: `Traveled to ${loc.name}.` };
	}

	if (op === "actor_action") {
		const actorId = String(payload.actorId || "") as NpcId;
		const action = String(payload.action || "");
		const def = NPC_BY_ID[actorId];
		if (!def) throw Error("Unknown actor");
		if (!nearActor(actorId)) throw Error(`${def.name} is out of reach`);
		if (!s.trial) {
			if (action && action !== "greet") throw Error("Seize the Kingdom to give orders.");
			return {
				s,
				role: `${def.role} · ${s.actors[actorId].activity}`,
				title: def.name,
				line: `${def.voiceSample}\n\nAsk a question below, or open the menu to seize the kingdom.`,
				choices: [],
			};
		}
		if (["settle_bond", "pledge_bond", "honor", "shelter", "contract", "supply", "diversion", "witness_fee", "ratify", "clemency", "repeal", "hush", "decoy"].includes(action) || action.startsWith("vote_")) {
			if (payload.expectedRev !== s.rev) throw Error("Review the current terms.");
		}
		if (["listen_in", "snatch", "lift"].includes(action)) {
			const a = s.actors[actorId],
				dx = a.x - s.x,
				dz = a.z - s.z;
			if (payload.expectedRev !== s.rev || typeof payload.facing !== "number" || !Number.isFinite(payload.facing) || (Math.hypot(dx, dz) > 0.6 && dx * Math.sin(payload.facing) + dz * Math.cos(payload.facing) < 0))
				throw Error("Face the agent and try again.");
		}
		if (action.startsWith("q_")) {
			if (payload.expectedRev !== s.rev) throw Error("Review the current terms.");
			return contract(s, actorId, action);
		}
		const paper = `paper_${actorId}`;
		if(action==="present_order"){
			const e=economy(s);
			if(payload.expectedRev!==s.rev || e.flags.includes(paper) || e.flags.length>=256 || fight(s) || typeof payload.text!=="string" || typeof payload.sealed!=="boolean") throw Error("Cannot present that order.");
			if(actorId==="bram")beginBell(s);
			const inspection=presentOrder(s,actorId,payload.text,payload.sealed);
			e.flags.push(paper);
			const line=inspection==="obey"?"The order stands. I’ll step aside and go.":inspection==="report"?"A forgery. I doubt every word — the watch will hear of this.":"I doubt this order. Name a destination and someone I trust, or find another way.";
			return {s,title:def.name,role:inspection==="obey"?"Order accepted":inspection==="report"?"Forgery reported":"Order refused",line,inspection};
		}
		const meal = `meal_${actorId}`;
		if (action === "share_meal") {
			const e = economy(s), a = s.actors[actorId];
			if (payload.expectedRev !== s.rev || e.flags.includes(meal) || e.flags.length >= 256 || fight(s))
				throw Error("Supper unavailable.");
			transfer(s, actorId, -1, "Shared supper");
			e.flags.push(meal);
			a.trust = Math.min(5, a.trust + 1);
			retain(s, actorId, {eventId:eventId(s), at:s.simTime, source:"player", text:"You paid for my supper.", reliable:true, importance:2, confidence:100});
			return {s,title:def.name,line:a.suspicion?"I’ll take the bread. I’m still watching you.":"A hot supper? I owe you one.",choices:[{id:"greet",label:"Back to conversation"}]};
		}
		if (action.startsWith("coin_")) {
			if (payload.expectedRev !== s.rev) throw Error("Review the current terms.");
			return business(s, actorId, action);
		}
		const reply = audience(s, actorId, action || "greet");
		if (!reply) return { s, line: "The watch is gathering at the Disputed Crossing." };
		const topics = work(s, actorId);
		if ((!action || action === "greet") && topics.some((x) => x.id === "q_news") && s.trial.court?.economy?.harvest)
			reply.line = `${contract(s, actorId, "q_news").line} ${reply.line}`;
		if ((!action || action === "greet") && !topics.some((x) => x.id === "q_news")) {
			const memory = s.actors[actorId].memories.find((m) => m.source === "player" && /^You (finished my commission|burned the receipts)|^The grain you delivered/.test(m.text));
			if (memory) reply.line = `${memory.text} ${reply.line}`;
		}
		const mind = s.trial.minds?.[actorId];
		if ((!action || action === "greet") && mind && mind.goal !== "post")
			reply.role = `${reply.role ?? def.name} · ${mind.thought}`;
		reply.choices.unshift(...topics);
		reply.choices.push({ id: "coin_open", label: "Private business · crowns and favors" });
		if (!action || action === "greet") {
			const e = economy(s);
			if(mind?.target==="audience"){
				const a=s.actors[actorId];
				const ask=a.suspicion?"Stop. Explain yourself before I call the watch.":topics.some(t=>t.id==="q_board")?"I need someone for a paid job. Interested?":a.trust>=2?"I could use an ally. Let’s talk favors.":s.coins&&!e.flags.includes(meal)?"Could you spare a crown for supper?":"Can you tell me what you’ve seen?";
				reply.line=`${ask} ${reply.line}`;
			}
			if(!e.flags.includes(paper)&&e.flags.length<256&&!fight(s)&&Object.values(BOARDS).some(b=>b.readers.includes(actorId)))
				reply.choices.unshift({id:"draft_order",label:"Present a written order"});
			if (e.flags.includes(meal)) reply.line = (s.actors[actorId].suspicion ? "We shared bread. That buys no silence. " : "I remember who paid for supper. ") + reply.line;
			else if (s.coins && e.flags.length < 256 && !fight(s)) reply.choices.push({id:"share_meal",label:"Share supper · 1 crown"});
		}
		return reply;
	}

	if (op === "map_add_marker") {
		const x = Number(payload.x);
		const z = Number(payload.z);
		const label = String(payload.label || "Note").slice(0, 40);
		const note = String(payload.note || "").slice(0, 120);
		const color = String(payload.color || "#f0c869").slice(0, 16);
		if (!Number.isFinite(x) || !Number.isFinite(z)) throw Error("Invalid coordinates");
		if (s.mapMarkers.length >= 24) throw Error("Marker limit reached");
		s.mapMarkers.push({ id: `mk_${randomHex(4)}`, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, label, note, color });
		return { s, line: `Marker "${label}" placed on map.` };
	}
	if (op === "map_remove_marker") {
		const id = String(payload.id || "");
		s.mapMarkers = s.mapMarkers.filter((m) => m.id !== id);
		return { s, line: "Marker removed." };
	}
	if (op === "map_add_note") {
		const note = String(payload.note || "").trim().slice(0, 160);
		if (note) s.mapNotes = [note, ...s.mapNotes].slice(0, 16);
		return { s, line: "Route note saved." };
	}
	if (op === "tick") {
		const advance = Number(payload.seconds || 0);
		if (s.sandbox && advance > 0) advanceSimulationV2(s, Math.min(advance, 60));
		return { s, line: "" };
	}
	throw Error(`Unknown op: ${op}`);
}
