import {specialist,positionAt} from "../shared/rf_specialists.ts";
import {beginBell} from "./first_bell.ts";
import {fight} from "../shared/rf_court.ts";
import {advanceCombat,advanceTrail,combat,work,contract} from "./contracts.ts";
import {admitted,canRide,ties} from "../shared/rf_court.ts";
import {sworn,records} from "../shared/rf_dominion.ts";
// Shared single-player rules engine for ROOTFALL v2.
// Validates proximity, floor, permissions, resources, costs, proof rules, and idempotency.
// Never grants access from rumors, player theories, journal guesses, or model output.

import {business} from "./business.ts";
import {street,props,treasury,expose} from "./street.ts";
import {updateKingdom} from "./dominion.ts";
import {audience,updateTrial,startTrial} from "./crossing.ts";
import {
	ENCOUNTER_DEFS,
	FIND_DEFS,
	NPC_BY_ID,
	NPC_DEFS,
	ORIGIN_DEFS,
	QUEST_DEFS,
} from "../shared/rf_catalog.ts";
import type { checkRoute } from "./guild.ts";
import {
	renderEndingEpilogue,
	renderOriginReveal,
	runBellSceneV2,
	runCupMarkScene,
} from "./scenes.ts";
import { movePlayerV2, WORLD_PROPS } from "../shared/rf_movement.ts";
import { scheduledActorPose } from "../shared/rf_npc_sim.ts";
import {
	CHUNK_SIZE,
	LOCATION_BY_ID,
	doorAt,
	heightAt,
	isWalkable,
} from "../shared/rf_world_map.ts";
import type {
	ActionReplyV2,
	CampaignEvent,
	EndingId,
	EvidenceItem,
	InvestigationId,
	LocationId,
	NpcId,
	OriginId,
	ScheduledTask,
	WorldSlotV2,
} from "../shared/rf_types.ts";

function pushEvent(s: WorldSlotV2, ev: Omit<CampaignEvent, "time">): boolean {
	if (s.appliedEventIds.includes(ev.id)) return false;
	s.appliedEventIds.push(ev.id);
	s.events = [{ ...ev, time: s.simTime }, ...s.events].slice(0, 180);
	return true;
}

function addEvidence(s: WorldSlotV2, item: Omit<EvidenceItem, "recordedAt">): boolean {
	if (s.evidence.some((e) => e.id === item.id)) return false;
	s.evidence.push({ ...item, recordedAt: s.simTime });
	const nodeId = `ev_${item.id}`;
	if (!s.boardNodes.some((n) => n.id === nodeId)) {
		const idx = s.evidence.length;
		s.boardNodes.push({
			id: nodeId,
			label: item.title,
			kind: "evidence",
			x: 100 + ((idx * 135) % 440),
			y: 220 + Math.floor((idx * 135) / 440) * 90,
			refId: item.id,
		});
	}
	return true;
}

function discoverLocation(s: WorldSlotV2, locId: LocationId): void {
	if (!s.discoveredLocations.includes(locId)) {
		s.discoveredLocations.push(locId);
		s.xp += 15;
		const loc = LOCATION_BY_ID[locId];
		pushEvent(s, {
			id: `ev_loc_${locId}`,
			cause: "exploration",
			source: locId,
			participants: ["player"],
			resource: locId,
			visibility: "public",
			summary: `Discovered ${loc.name}.`,
			tag: "discovery",
		});
	}
}

function discoverChunks(s: WorldSlotV2): void {
	if (s.floorId !== "surface") return;
	const cx = Math.floor(s.x / CHUNK_SIZE);
	const cz = Math.floor(s.z / CHUNK_SIZE);
	for (let i = cx - 1; i <= cx + 1; i++) {
		for (let j = cz - 1; j <= cz + 1; j++) {
			const key = `${i},${j}`;
			if (!s.exploredChunks.includes(key)) s.exploredChunks.push(key);
		}
	}
	// Auto-discover nearby locations when walking close on surface
	for (const loc of Object.values(LOCATION_BY_ID)) {
		if (Math.hypot(s.x - loc.x, s.z - loc.z) < 12.5) {
			discoverLocation(s, loc.id);
		}
	}
}

function unlockAbility(s: WorldSlotV2, ab: WorldSlotV2["unlockedAbilities"][number]): boolean {
	if (s.unlockedAbilities.includes(ab)) return false;
	s.unlockedAbilities.push(ab);
	return true;
}

function recordOriginFlag(
	s: WorldSlotV2,
	kind: "action" | "corroboration",
	flag: string,
): void {
	if (s.origin) return; // Immutable once confirmed!
	const list = kind === "action" ? s.originActions : s.originCorroborations;
	if (!list.includes(flag)) list.push(flag);
}

/** Count independent evidence roots supporting Two Cups contradiction. Copies share root and count once. */
export function evaluateTwoCupsProof(s: WorldSlotV2): {
	valid: boolean;
	route: "register" | "memory" | "none";
	hasContradiction: boolean;
	independentRoots: string[];
	missingHint: string;
} {
	const relevant = s.evidence.filter(
		(e) => e.investigationId === "two_cups" && e.reliability !== "rumor",
	);
	const roots = [...new Set(relevant.map((e) => e.sourceRoot))];
	const hasContradiction = relevant.some((e) => Boolean(e.contradicts));
	const hasRegister = roots.includes("arrival_register");
	const hasObjectOrMeal =
		roots.includes("house_cup") ||
		roots.includes("camp_cup") ||
		roots.includes("meal_tally");
	const hasMemoryAndCourier =
		roots.includes("courier_headcount") && roots.includes("echo_lantern");

	if (hasContradiction && hasRegister && hasObjectOrMeal) {
		return {
			valid: true,
			route: "register",
			hasContradiction: true,
			independentRoots: roots,
			missingHint: "",
		};
	}
	if (hasMemoryAndCourier) {
		return {
			valid: true,
			route: "memory",
			hasContradiction: true,
			independentRoots: roots,
			missingHint: "",
		};
	}
	const onlyCopies =
		relevant.length > 0 &&
		roots.length === 1 &&
		roots[0] === "arrival_register";
	return {
		valid: false,
		route: "none",
		hasContradiction,
		independentRoots: roots,
		missingHint: onlyCopies
			? "Copies of the same arrival register count as one source. Bring an independent witness account, warm cup mark, or meal slip."
			: "You need a dated contradiction plus independent support — either (a) the Archive register + camp/house cup or tavern meal slip, or (b) Cedric’s headcount + Maren’s echo testimony.",
	};
}

/** Check all four origins simultaneously — NEVER uses clue order or playerTheory. */
export function eligibleOrigins(s: WorldSlotV2): Exclude<OriginId, "">[] {
	return ORIGIN_DEFS.filter(
		(o) =>
			s.originActions.includes(o.actionId) &&
			s.originCorroborations.includes(o.corroborationId),
	).map((o) => o.id);
}

function addFactToActor(s: WorldSlotV2, actorId: NpcId, fact: string): void {
	const a = s.actors[actorId];
	if (a && !a.knownFacts.includes(fact)) a.knownFacts.push(fact);
}

function addActorMemory(
	s: WorldSlotV2,
	actorId: NpcId,
	source: string,
	text: string,
	reliable: boolean,
): void {
	const a = s.actors[actorId];
	if (!a) return;
	a.memories = [{ at: s.simTime, source, text, reliable }, ...a.memories].slice(
		0,
		20,
	);
}

function syncActorMood(s: WorldSlotV2, actorId: NpcId): void {
	const a = s.actors[actorId];
	if (!a) return;
	a.mood =
		a.suspicion >= 2
			? "guarded"
			: a.trust >= 2
				? "warm"
				: a.trust < 0
					? "troubled"
					: "watchful";
}

function enqueueTask(s: WorldSlotV2, task: Omit<ScheduledTask, "attempts" | "status">): boolean {
	if (s.tasks.some((t) => t.id === task.id)) return false;
	s.tasks.push({ ...task, attempts: 0, status: "pending" });
	pushEvent(s, {
		id: `ev_task_start_${task.id}`,
		cause: task.cause,
		source: task.sender,
		participants: [task.sender, task.recipient],
		resource: task.id,
		visibility: "witness",
		summary: `${NPC_BY_ID[task.sender].name} dispatched courier → ${NPC_BY_ID[task.recipient].name}: ${task.label}.`,
		tag: "delivery",
	});
	return true;
}

/**
 * Bounded simulation tick: advances clock, updates scheduled NPC positions,
 * commits due courier deliveries exactly once (idempotent), and handles expiry.
 * Zero LLM calls.
 */
export function advanceSimulationV2(
	s: WorldSlotV2,
	deltaSec = 0,
	nowMs = Date.now(),
): { changed: boolean; completedTasks: string[] } {
	const rawDt =
		deltaSec > 0
			? Math.min(deltaSec, 300) // Bound catch-up after long inactivity!
			: Math.max(0, Math.min(300, (nowMs - (s.lastTickMs || nowMs)) / 1000));
	const encounter=fight(s);
 const completedTasks: string[] = [];
	if (!encounter&&rawDt < 0.25 && deltaSec <= 0) return { changed: false, completedTasks };
 s.lastTickMs=nowMs;

	s.simTime = Math.round((s.simTime + rawDt) * 100) / 100;
	s.clockHour = (s.clockHour + rawDt / 120) % 24;
	const weatherCycle = Math.floor(s.simTime / 150) % 4;
	s.weather = (["clear", "mist", "rain", "wind"] as const)[weatherCycle];

	// Move autonomous surface NPCs along their daily route graphs
	for (const def of NPC_DEFS) {
		const actor = s.actors[def.id];
		if (!actor || (s.trial && ((def.id==="ash"&&s.trial.opening?.phase==="pursuit"||def.id==="ash"&&s.trial.court?.street?.exposure===4&&actor.activity==="Following a warrant")||sworn(s,def.id)||(def.id==="isolde"&&s.trial.court?.inquiry)||actor.activity==="Guarding the bridge"||def.id==="bram"||def.id==="cedric"||def.id==="aldric"))) continue;
		const pose = scheduledActorPose(def.id, s.simTime);
		actor.activity = pose.label;
		if (def.floorId === "surface") {
			actor.x = pose.x;
			actor.z = pose.z;
		}
	}

	// Process delayed scheduled tasks (idempotent via appliedEventIds!)
	if(encounter)advanceCombat(s,encounter);
 let changed = updateTrial(s) || !!encounter || rawDt >= 15;
	for (const task of s.tasks) {
		if (task.status !== "pending") continue;
		if (s.simTime > task.expiresAt) {
			task.status = "expired";
			changed = true;
			pushEvent(s, {
				id: `ev_task_exp_${task.id}`,
				cause: task.cause,
				source: "guild",
				participants: [task.sender, task.recipient],
				resource: task.id,
				visibility: "witness",
				summary: `Expired dispatch: ${task.label} missed its delivery window. Re-submit at the Guild.`,
				tag: "denied",
			});
			continue;
		}
		if (s.simTime >= task.dueAt) {
			task.attempts++;
			const commitKey = `commit_${task.id}`;
			if (s.appliedEventIds.includes(commitKey)) {
				task.status = "delivered";
				continue;
			}
			task.status = "delivered";
			task.outcome = "Committed once upon delivery.";
			changed = true;
			completedTasks.push(task.id);

			if (task.payload.kind === "two_cups_petition") {
				s.registerCorrected = true;
				s.petitionStatus = "approved";
				s.investigations.two_cups.status = "resolved";
				s.investigations.two_cups.consequence =
					"Town Hall accepted the dated contradiction and sent a limited Archive permit to Bram.";
				s.investigations.two_cups.resolvedAt = s.simTime;
				s.actors.aldric.trust += 1;
				syncActorMood(s, "aldric");
				addFactToActor(s, "aldric", "two_cups_corrected");
				addFactToActor(s, "elowen", "two_cups_corrected");
				addActorMemory(
					s,
					"aldric",
					"petition",
					"Reviewed corroborated Two Cups petition; dispatched limited Archive permit to Bram.",
					true,
				);
				// Notice: uninvolved merchant Vex is NOT informed!
				enqueueTask(s, {
					id: "task_two_cups_permit",
					sender: "aldric",
					recipient: "bram",
					scope: "permit_issue",
					label: "Limited Archive passage permit",
					cause: "two_cups_petition",
					createdAt: s.simTime,
					dueAt: s.simTime + 20,
					expiresAt: s.simTime + 600,
					maxAttempts: 2,
					payload: {
						kind: "two_cups_permit",
						sourceEvidenceIds: task.payload.sourceEvidenceIds,
						grantGate: "archive_passage",
						note: "Signed by Aldric: open only the west Archive passage.",
					},
				});
				s.lead = "Wait or visit Bram at the Guard Station — a limited permit is on its way.";
			} else if (task.payload.kind === "two_cups_permit") {
				s.archivePassageOpen = true;
				if (!s.gatesOpen.includes("archive_passage"))
					s.gatesOpen.push("archive_passage");
				addFactToActor(s, "bram", "archive_permit_signed");
				addActorMemory(
					s,
					"bram",
					"permit",
					"Received Aldric’s signed permit for the Archive passage only.",
					true,
				);
				s.seals.includes("Archive Pass") || s.seals.push("Archive Pass");
				s.lead = "Archive passage open! Investigate Workshop, Market, Crossing, or the Clock Tower.";
				s.lastSoundCue = "Iron bolts slide open along the Archive passage wall.";
			} else if (task.payload.kind === "bell_runner") {
				s.bellAnswered = true;
				addFactToActor(s, "bram", "drowned_bell_answered");
				addActorMemory(
					s,
					"bram",
					"bell",
					s.bellChoice === 0
						? "Matched the bell signature to a burial slip."
						: "Posted a second witness at the wall.",
					true,
				);
				if (s.quests.q_vil_drowned_bell) {
					s.quests.q_vil_drowned_bell.status = "completed";
					s.quests.q_vil_drowned_bell.completedAt = s.simTime;
				}
			} else if (task.payload.kind === "crossing_dispatch") {
				s.crossingOpen = s.dawnApproved && s.duskApproved;
				if (s.crossingOpen && !s.gatesOpen.includes("disputed_crossing")) {
					s.gatesOpen.push("disputed_crossing");
				}
				addFactToActor(s, "isolde", "crossing_dispatch_received");
			} else if (task.payload.kind === "caravan_receipt") {
				addFactToActor(s, "tomas", "caravan_news_distorted");
				s.rumors = [
					{
						id: `rumor_caravan_${Math.floor(s.simTime)}`,
						from: "tomas" as NpcId,
						text: "Patrons claim the broker paid triple for magic seed — actually one capped parcel at four crowns.",
						reliable: false,
						at: s.simTime,
					},
					...s.rumors,
				].slice(0, 30);
			}
			pushEvent(s, {
				id: commitKey,
				cause: task.cause,
				source: task.sender,
				participants: [task.sender, task.recipient],
				resource: task.id,
				visibility: "witness",
				summary: `Delivered: ${task.label} (${NPC_BY_ID[task.sender].name} → ${NPC_BY_ID[task.recipient].name}).`,
				tag: "delivery",
			});
		}
	}
	return { changed, completedTasks };
}

export function deriveAvailableEndings(s: WorldSlotV2): {
	id: Exclude<EndingId, "">;
	title: string;
	hint: string;
	secret?: boolean;
}[] {
	const out: {
		id: Exclude<EndingId, "">;
		title: string;
		hint: string;
		secret?: boolean;
	}[] = [
		{
			id: "liberation",
			title: "Liberation",
			hint: "Divide authority among the nine institutions. Free — yet no single arbiter remains.",
		},
		{
			id: "become_architect",
			title: "Become the Architect",
			hint: "Take the oath to keep the village running. You must remain inside the tower.",
		},
		{
			id: "escape",
			title: "Escape",
			hint: `Cross the threshold alone (warned actors: ${s.warnedActors.length}).`,
		},
	];
	const canRestore =
		s.registerCorrected ||
		s.memoryRevised ||
		s.discoveredFinds.includes("f_em_01") ||
		s.evidence.some((e) => e.id === "ev_erased_names");
	if (canRestore) {
		out.push({
			id: "restoration",
			title: "Restoration",
			hint: "Restore missing names from the earlier register copy — newer memories will be lost.",
		});
	}
	// Secret Break the Cycle: hidden until earned!
	const hasTestimony =
		s.actors.maren.knownFacts.includes("memory_house_enlisted") ||
		s.evidence.some((e) => e.id === "ev_marsh_echo");
	const hasTowerRecord = s.evidence.some((e) => e.id === "ev_tower_record");
	const bothSides =
		s.actors.maren.knownFacts.includes("memory_house_enlisted") &&
		(s.actors.aldric.knownFacts.includes("hall_enlisted") ||
			s.actors.architect.knownFacts.includes("tower_enlisted"));
	if (hasTestimony && hasTowerRecord && bothSides) {
		out.push({
			id: "break_the_cycle",
			title: "Break the Cycle",
			secret: true,
			hint: "Give every resident control of their memory. Spend your one chance to recover your own past.",
		});
	}
	return out;
}

function randomHex(length: number) {
	return Array.from(crypto.getRandomValues(new Uint8Array(length)), (n) => n.toString(16).padStart(2, "0")).join("");
}

export type CampaignServices = {
	dispatchGuildA2A: (...args: Parameters<typeof checkRoute>) => Promise<{ok: boolean; receipt: string; status: string}>;
	executeWorkshopMcp: (s: WorldSlotV2, rights: number) => Promise<{allowed: boolean; receipt: string}>;
};

export async function runAction(
	{ dispatchGuildA2A, executeWorkshopMcp }: CampaignServices,
	s: WorldSlotV2,
	op: string,
	payload: Record<string, unknown>,
): Promise<Omit<ActionReplyV2, "active">> {
	const nearActor = (id: NpcId, maxDist = 3.6) => {
		const a = s.actors[id];
		return (
			a && a.floorId === s.floorId && Math.hypot(s.x - a.x, s.z - a.z) <= maxDist
		);
	};
	const nearProp = (propId: string) => {
		const p = WORLD_PROPS.find((w) => w.id === propId);
		return (
			p &&
			p.floorId === s.floorId &&
			Math.hypot(s.x - p.x, s.z - p.z) <= p.radius + 0.6
		);
	};

	if(op==="crossing_trial"){
        if(payload.expectedRev!==s.rev)throw Error("Reload this journey.");
        startTrial(s,payload.mode==="exit");
 if(s.trial){
 s.trial.opening={phase:"ready",due:0,last:0};
 if(typeof payload.scenario==="number")street(s).seed=payload.scenario;
 else beginBell(s);
 }
        return {s,line:s.lead};
    }
	if(s.trial?.court?.street?.cell&&!["walk","tick","interact_prop","intro_seen"].includes(op))throw Error("Use the guard register or wait for release.");
 const enemy=fight(s);
 if(!enemy&&op==="interact_prop"&&payload.propId==="skirmish"&&s.trial)return {s,line:"Encounter over."};
 if(enemy&&op!=="tick"&&op!=="walk"){
 if(op!=="interact_prop"||payload.propId!=="skirmish"||payload.expectedRev!==s.rev)throw Error("Resolve the encounter first.");
 return combat(s,enemy,String(payload.sub));
 }
 if(s.trial && op==="interact_prop"){
		const key=String(payload.propId);
		if(key==="rider_tag"){
 const o=s.trial.opening;
 if(!o||!["scan","pursuit"].includes(o.phase)||payload.expectedRev!==s.rev||s.floorId!=="surface"||!(Math.hypot(s.x+47,s.z-39)<2.4)||street(s).cell)throw Error("The tag is out of reach.");
 o.route="tag";s.trial.tokens.push("rider");updateTrial(s);
 return {s,title:"Borrowed identity",line:"The tag reads DISPATCH RIDER. Show Bram you can decide which wagon leaves first.",soundCue:"The watch accepts your stolen name."};
 }
 const worker=specialist(key);
 if(worker){
 const point=positionAt(worker,s.clockHour,s.trial?.court?.economy);
 if(payload.expectedRev!==s.rev||s.floorId!=="surface"||!(Math.hypot(s.x-point.x,s.z-point.z)<=3))throw Error("Move closer and review the offer.");
 return contract(s,key,String(payload.sub||"q_board"));
 }
 if(key.startsWith("grain_")){
 if(!nearProp(key)||payload.expectedRev!==s.rev)throw Error("Move closer to the cart.");
 return contract(s,key,String(payload.sub||"q_inspect"));
 }
 if(!nearProp(key) || !Object.hasOwn(records,key))throw Error("Record out of reach.");
		const record=records[key];
		if(!record)throw Error("Unknown record.");
		const [id,hint,label]=record;
		const actor=s.actors[id];
		const complete=actor.knownFacts.includes("proxy_seal")||sworn(s,id);
		const title=`${NPC_BY_ID[id].name} · ${ties[id][0]}`;
		const extra=props(s,key), detained=street(s).cell;
 if(typeof payload.sub==="string"&&payload.sub.startsWith("q_")){
 if(payload.expectedRev!==s.rev)throw Error("Review the current terms.");
 return contract(s,key,payload.sub);
 }
 const options=[...detained?[]:work(s,key),...extra.map(({id,label})=>({id,label}))];
 const match=extra.find(x=>x.id===payload.sub);
 if(match&&payload.expectedRev===s.rev)return {s,title,line:match.run()};
 if(!payload.sub&&!detained&&key==="market_board"&&s.trial.court?.economy?.active?.some(a=>a.freight?.stage==="deliver"))
 return {s,title:"Village ovens",line:"The baker draws back the shutters. Unload the cart beside the oven.",choices:options};
 if(!payload.sub&&!detained&&key==="farm_ledger"&&s.trial.court?.economy?.active?.some(a=>a.key==="grain"))
 return {s,title:"Alder Farmstead · Harvest tally",line:"Five sacks for the market. The axle split under the load. Someone stamped the dispatch for the palace.",choices:options};
 if(complete||detained)return {s,title,line:detained?"Choose a release or wait for parole.":"This office already recognizes your papers.",choices:options};
		if(!payload.sub)return {s,title,role:"Unattended record",line:hint,choices:[{id:"alter",label},...options]};
		if(payload.sub!=="alter"||payload.expectedRev!==s.rev||s.trial.heat===2)throw Error("Amendment refused.");
		expose(s,`paper_${key}`,`Amendment detected at ${title}`);
 actor.knownFacts.push("proxy_seal","studied_duty","forged_record");
		s.trial.report=`${NPC_BY_ID[id].name} now recognizes your papers. One endorsement waived.`;
		updateKingdom(s);
		return {s,title,line:s.trial.report,soundCue:"The ink dries."};
	}
    if(s.trial && !["walk","actor_action","tick","intro_seen","door","fast_travel"].includes(op))throw Error("Return to free exploration in the menu first.");
    if (op === "intro_seen") {
 beginBell(s);
		s.introSeen = true;
		return { s, line: "" };
	}

	if (op === "accept_quest") {
		const questId = String(payload.questId || "");
		const def = QUEST_DEFS.find((q) => q.id === questId);
		if (!def) throw Error("Unknown quest");
		const qs = s.quests[questId];
		if (!qs || qs.status === "completed") {
			return { s, title: def.title, line: "This task is already complete." };
		}
		qs.status = "active";
		s.trackedSideQuest = questId;
		pushEvent(s, {
			id: `ev_q_accept_${questId}`,
			cause: "side_quest",
			source: def.giver,
			participants: ["player", def.giver],
			resource: questId,
			visibility: "public",
			summary: `Accepted side quest: ${def.title} (${def.prompt})`,
			tag: "quest",
		});
		return {
			s,
			role: `Side Quest Accepted · ${NPC_BY_ID[def.giver].name}`,
			title: def.title,
			line: `${def.prompt}\n\nReward: +${def.rewardXp} XP, +${def.rewardCoins} crowns.`,
		};
	}

	if (op === "decline_quest") {
		const questId = String(payload.questId || "");
		const def = QUEST_DEFS.find((q) => q.id === questId);
		if (!def) throw Error("Unknown quest");
		const qs = s.quests[questId];
		if (qs && qs.status !== "completed") {
			qs.status = "declined";
			if (s.trackedSideQuest === questId) s.trackedSideQuest = "";
		}
		return { s, line: `Set aside "${def.title}".` };
	}

	if (op === "track_quest") {
		const questId = String(payload.questId || "");
		if (questId && !QUEST_DEFS.some((q) => q.id === questId)) throw Error("Unknown quest");
		s.trackedSideQuest = questId;
		return { s, line: questId ? "Side quest tracked." : "Cleared side quest tracker." };
	}

	if (op === "walk") {
 beginBell(s);
		const steps = payload.steps as [number, number][];
		for (const [dx, dz] of steps) {
			if (Math.hypot(dx, dz) > 0.62) throw Error("Step too large");
			if(fight(s))break;
 const x=s.x,z=s.z;
 if(movePlayerV2(s, dx, dz))advanceTrail(s,Math.hypot(x-s.x,z-s.z));
		}
		discoverChunks(s);
 if(s.trial&&street(s).exposure>=4)updateKingdom(s);
		return { s, line: "" };
	}

	if (op === "door") {
 if(s.trial)street(s).hidden=0;
		const loc = doorAt(s.x, s.z, s.floorId);
		if (!loc) throw Error("No door in reach");
		if (s.floorId === "surface") {
            if(s.trial&&loc.id==="memory_house"&&!treasury(s))return {s,role:"Sealed Threshold",title:"Treasury · Memory House",line:"Use an Archive-backed inspector cloak, press a dispatch decree, change the market tax roll, divert Bram’s patrol or buy Vex’s testimony. Watch J for shift gaps."};
 if(s.trial && loc.id==="clock_tower" && !admitted(s))
                return {s,role:"Sealed Threshold",title:"The royal lock",line:"Secure three institutions and have Aldric draft the succession clause."};
			if (
				loc.id === "clock_tower" &&
				!s.sandbox &&
				!s.towerDoorOpen &&
				!s.gatesOpen.includes("tower_door")
			) {
				// Allow inspecting the tower door mark & conditional check!
				const hasTwoCups = s.investigations.two_cups.status === "resolved";
				if (!hasTwoCups && s.seals.length < 1) {
					return {
						s,
						role: "Sealed Threshold",
						title: "The Clock Tower",
						line: "The brass bolt holds fast — notched with the exact same three-arc mark as the camp cup. Resolve the Two Cups investigation or carry an institution seal to unlatch the vestibule.",
					};
				}
				s.towerDoorOpen = true;
				if (!s.gatesOpen.includes("tower_door")) s.gatesOpen.push("tower_door");
			}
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
		// Exit back to exact exterior door
		const back = s.returnPortal || {
			x: loc.x,
			z: loc.z + 2.0,
			floorId: "surface" as const,
		};
		s.floorId = back.floorId;
		s.x = back.x;
		s.z = back.z;
		s.y = heightAt(s.x, s.z, s.floorId);
		return { s, line: `Returned outside ${loc.name}.` };
	}

	if (op === "fast_travel") {
 if(s.trial?.court?.economy?.active?.some(a=>(a.key.startsWith("dorian")&&a.step===1)||a.freight?.stage==="carry"||a.freight?.stage==="check"||a.freight?.stage==="deliver"))return {s,line:"Escort in progress. Walk to the next checkpoint or abandon at the board."};
 if(s.trial){const v=street(s);v.hidden=0;if(v.exposure>=3&&!v.flags.includes("cloak"))return {s,line:"Denied · Wanted. Visit Lina or find an inspector cloak at the guard station."}}
		const target = String(payload.locationId || "") as LocationId;
		const loc = LOCATION_BY_ID[target];
		if (!loc) throw Error("Unknown destination");
		if(s.trial && (!loc.fastTravel || !canRide(s) || s.trial.heat===2))return {s,line:"Denied · Secure Lina’s healer route or Vale’s dispatch seal and wait for alarms to clear."};
		if (!s.sandbox && !s.discoveredLocations.includes(target)) {
			return {
				s,
				line: "Denied · Visit this location on foot before fast travel unlocks.",
			};
		}
		if (
			target === "clock_tower" &&
			!s.sandbox &&
			!s.towerDoorOpen &&
			!s.gatesOpen.includes("tower_door")
		) {
			s.floorId = "surface";
			s.x = loc.x;
			s.z = loc.z + 2.5;
			s.y = heightAt(s.x, s.z, "surface");
			return {
				s,
				line: "Arrived outside The Clock Tower — door remains sealed until you hold proof or a seal.",
			};
		}
		s.floorId = "surface";
		s.x = loc.x;
		s.z = loc.z + (s.trial && target==="market" ? 4 : loc.hasInterior ? 2.4 : 0);
		s.y = heightAt(s.x, s.z, "surface");
		discoverChunks(s);
		return { s, line: `Traveled to ${loc.name}.` };
	}

	if (op === "collect_find") {
		const findId = String(payload.findId || "");
		const find = FIND_DEFS.find((f) => f.id === findId);
		if (!find) throw Error("Unknown find");
		if (
			find.floorId !== s.floorId ||
			Math.hypot(s.x - find.x, s.z - find.z) > 3.2
		) {
			throw Error("Out of reach");
		}
		if (s.discoveredFinds.includes(findId)) {
			return { s, line: "Already collected." };
		}
		s.discoveredFinds.push(findId);
		s.xp += find.xp;
		s.coins += find.coins;
		s.items.push(find.title);
		pushEvent(s, {
			id: `ev_find_${findId}`,
			cause: "exploration",
			source: find.district,
			participants: ["player"],
			resource: findId,
			visibility: "public",
			summary: `Found ${find.title}: ${find.text}`,
			tag: "discovery",
		});
		if (findId === "f_em_01") {
			addEvidence(s, {
				id: "ev_erased_names",
				title: "Flood-Proof Register Tube",
				summary: "Mentions an earlier copy of the register sealed before names were scraped away.",
				kind: "record",
				sourceRoot: "flood_tube",
				locationId: "drowned_shrine",
				actors: ["ash", "elowen"],
				reliability: "primary",
				investigationId: "thirteenth_toll",
			});
		}
		if (findId === "f_ww_01") {
			recordOriginFlag(s, "corroboration", "waterfall_ribbon");
		}
		return {
			s,
			title: find.title,
			role: `Hidden find · ${s.discoveredFinds.length}/${FIND_DEFS.length}`,
			line: `${find.text} (+${find.xp} XP${find.coins ? `, +${find.coins} crowns` : ""})`,
		};
	}

	if (op === "encounter") {
		const encId = String(payload.encounterId || "");
		const choiceId = String(payload.choiceId || "");
		const enc = ENCOUNTER_DEFS.find((e) => e.id === encId);
		if (!enc) throw Error("Unknown encounter");
		if (
			s.floorId !== "surface" ||
			Math.hypot(s.x - enc.x, s.z - enc.z) > 4.2
		) {
			throw Error("Encounter out of reach");
		}
		const state = s.encounters[encId];
		if (state.status === "resolved" || state.status === "declined") {
			return { s, title: enc.title, line: state.aftermath || "Already settled." };
		}
		if (!choiceId) {
			state.status = "active";
			return {
				s,
				role: "Encounter",
				title: enc.title,
				line: `${enc.trigger}\n\nGoal: ${enc.goal}`,
				choices: enc.options.map((o) => ({ id: o.id, label: o.label })),
			};
		}
		const chosen = enc.options.find((o) => o.id === choiceId);
		if (!chosen) throw Error("Invalid choice");
		state.status = choiceId === "decline" || choiceId === "skip" || choiceId === "ignore" || choiceId === "leave" ? "declined" : "resolved";
		state.choice = choiceId;
		state.resolvedAt = s.simTime;
		state.aftermath = chosen.outcome;
		if (!state.rewardClaimed && state.status === "resolved") {
			state.rewardClaimed = true;
			s.xp += chosen.xp;
			s.coins += chosen.coins;
		}
		if (encId === "enc_watchfire_relay" && choiceId === "disrupt") {
			recordOriginFlag(s, "action", "disrupt_observation");
		}
		if (encId === "enc_borrowed_gravestone" && choiceId === "rub") {
			addEvidence(s, {
				id: "ev_erased_names",
				title: "Double-Chiseled Gravestone",
				summary: "The older epitaph spells a living resident removed from the town roll.",
				kind: "object",
				sourceRoot: "gravestone",
				locationId: "cemetery",
				actors: ["ash"],
				reliability: "primary",
			});
		}
		if (encId === "enc_caravan_two_manifests" && choiceId === "tag") {
			addEvidence(s, {
				id: "ev_manifest_conflict",
				title: "Tagged Duplicate Manifest",
				summary: "An unsealed duplicate claims twice the grain listed on Sable’s original receipt.",
				kind: "record",
				sourceRoot: "caravan_manifest",
				locationId: "caravan_camp",
				actors: ["sable"],
				reliability: "primary",
				investigationId: "unpaid_caravan",
			});
		}
		pushEvent(s, {
			id: `ev_enc_${encId}`,
			cause: "encounter",
			source: encId,
			participants: ["player"],
			resource: encId,
			visibility: "public",
			summary: `${enc.title}: ${chosen.outcome}`,
			tag: "encounter",
		});
		return {
			s,
			role: state.status === "resolved" ? "Resolved" : "Left behind",
			title: enc.title,
			line: chosen.outcome,
		};
	}

	if (op === "interact_prop") {
		const propId = String(payload.propId || "");
		const sub = String(payload.sub || "");
		if (!nearProp(propId)) throw Error("Object out of reach");

		switch (propId) {
			case "camp_cups": {
				addEvidence(s, {
					id: "ev_camp_cups",
					title: "Two Warm Camp Cups",
					summary: "Both clay cups hold warmth beside cold embers. One bears a potter’s mark found in Whispering Village.",
					kind: "object",
					sourceRoot: "camp_cup",
					locationId: "roadside_camp",
					actors: [],
					reliability: "primary",
					investigationId: "two_cups",
				});
				const unlocked = unlockAbility(s, "whisperglass");
				if (s.lead === "Find out who shared your fire.") {
					s.lead = "Inspect the amber-lit house west of the road, or cross north to the Village.";
				}
				return {
					s,
					role: "Roadside Camp",
					title: "Two Warm Cups",
					line: `Steam curls faintly off both rims — yet you woke alone. Beneath the glaze sits a notched potter’s mark matching the village house to the northwest.${unlocked ? "\n\nUnlocked ability: Whisperglass [3] — reveals authorized message routes." : ""}`,
				};
			}
			case "abandoned_ext_mark": {
				addEvidence(s, {
					id: "ev_ext_mark",
					title: "Doorstep Ash Marks",
					summary: "Two sets of muddy boots enter the abandoned house; one heads back toward the marsh.",
					kind: "object",
					sourceRoot: "house_cup",
					locationId: "abandoned_house",
					actors: [],
					reliability: "primary",
					investigationId: "two_cups",
				});
				return {
					s,
					role: "House with Two Cups",
					title: "Shutter & Door Mark",
					line: "Fresh heel prints double up at the step. Inside, amber light flickers behind the latch — step in to examine the cup itself.",
				};
			}
			case "abandoned_cup": {
				addEvidence(s, {
					id: "ev_house_cup",
					title: "Matched Cup & Second Mark",
					summary: "The cup on the table carries the camp potter’s stamp — and a hidden three-notch mark beneath it.",
					kind: "object",
					sourceRoot: "house_cup",
					locationId: "abandoned_house",
					actors: ["elowen"],
					reliability: "primary",
					investigationId: "two_cups",
					originHints: [
						"forbidden_outsider",
						"forgotten_creator",
						"trapped_investigator",
						"architect_experiment",
					],
				});
				const idx = sub.startsWith("q_") ? Number(sub.slice(2)) : -1;
				const scene = runCupMarkScene(idx);
				s.lead = "Ask Tomas at the Broken Lantern or check the dated register in the Glass Archive.";
				return {
					s,
					role: "Physical Evidence · Two Cups",
					title: "A Second Mark Beneath the Stamp",
					line: scene.line,
					choices: scene.choices,
				};
			}
			case "tower_door_mark": {
				addEvidence(s, {
					id: "ev_tower_mark",
					title: "Clock Tower Door Notch",
					summary: "The identical three-notch mark is cut straight into the tower’s brass latch.",
					kind: "object",
					sourceRoot: "tower_door",
					locationId: "clock_tower",
					actors: ["architect"],
					reliability: "primary",
					originHints: [
						"forbidden_outsider",
						"forgotten_creator",
						"trapped_investigator",
						"architect_experiment",
					],
				});
				return {
					s,
					role: "The Clock Tower",
					title: "Familiar Brass Mark",
					line: "Three notched arcs around a pin — identical to the cup’s second mark. The same sigil recurs across courier invitations, blueprints, a field log, and an observation schedule.",
				};
			}
			case "market_board": {
				if (sub.startsWith("quest_")) {
					const qid = sub.slice(6);
					const def = QUEST_DEFS.find((q) => q.id === qid);
					if (def && s.quests[qid] && s.quests[qid].status !== "completed") {
						s.quests[qid].status = "active";
						s.trackedSideQuest = qid;
						pushEvent(s, {
							id: `ev_q_accept_${qid}`,
							cause: "notice_board",
							source: "market_board",
							participants: ["player", def.giver],
							resource: qid,
							visibility: "public",
							summary: `Took notice-board contract: ${def.title}.`,
							tag: "quest",
						});
						return {
							s,
							role: "Contract Taken",
							title: def.title,
							line: `${def.prompt}\n\nSpeak with ${NPC_BY_ID[def.giver].name}. Reward: +${def.rewardXp} XP, +${def.rewardCoins} crowns.`,
						};
					}
				}
				const openList = QUEST_DEFS.filter(
					(q) =>
						s.quests[q.id]?.status === "available" ||
						s.quests[q.id]?.status === "active",
				).slice(0, 4);
				return {
					s,
					role: "Village Notice Board · Contracts & Rumors",
					title: "Posted Notices & Side Quests",
					line: [
						"• Archive Notice: Arrival registers require dated contradiction + independent support.",
						"• Workshop Notice: Unmarked order slip halted pending Seraph’s permission audit.",
						"• Market Notice: Caravan seed shipment disputed — two manifests posted.",
						"• Crossing Notice: Disputed Bridge holds for Dawn + Dusk seals.",
						openList.length
							? `\nOpen Village Contracts:\n${openList.map((q) => `— ${q.title} (${NPC_BY_ID[q.giver].name}) · +${q.rewardCoins}c`).join("\n")}`
							: "",
						s.rumors[0] ? `\n• Tavern Gossip (unverified): ${s.rumors[0].text}` : "",
					]
						.filter(Boolean)
						.join("\n"),
					choices: openList
						.filter((q) => s.quests[q.id]?.status === "available")
						.map((q) => ({
							id: `quest_${q.id}`,
							label: `Take contract: ${q.title}`,
						})),
				};
			}
			case "archive_register": {
				const unlocked = unlockAbility(s, "knowledge_lens");
				addEvidence(s, {
					id: "ev_register_conflict",
					title: "Dated Arrival Register (Rev. 4)",
					summary: "Claims the abandoned house stood empty all dusk and only 1 traveler arrived — revised after curfew.",
					kind: "record",
					sourceRoot: "arrival_register",
					locationId: "library",
					actors: ["elowen"],
					dated: "Rev. 4 · Dusk",
					reliability: "primary",
					investigationId: "two_cups",
					contradicts: "ev_house_cup",
				});
				addEvidence(s, {
					id: "ev_register_copy",
					title: "Clerk’s Copy of Rev. 4",
					summary: "Duplicate sheet matching Rev. 4 word-for-word (same source root — counts once!).",
					kind: "record",
					sourceRoot: "arrival_register",
					locationId: "library",
					actors: ["iris"],
					dated: "Copy of Rev. 4",
					reliability: "copy",
					investigationId: "two_cups",
				});
				return {
					s,
					role: "Glass Archive · Knowledge Lens",
					title: "Dated Register Discrepancy",
					line: `Rev. 4 says the house stood empty all dusk — yet the ink was overwritten after curfew. A second copied sheet says the same thing, so both share ONE source root.${unlocked ? "\n\nUnlocked ability: Knowledge Lens [2] — compare records against retrieved sources." : ""}`,
				};
			}
			case "archive_blueprints": {
				if (sub === "authenticate") {
					recordOriginFlag(s, "corroboration", "authenticate_plans");
					addEvidence(s, {
						id: "ev_plans_auth",
						title: "Authenticated Tower Plans",
						summary: "Drafting annotations carry the three-notch mark in handwriting matching your cup sketches.",
						kind: "record",
						sourceRoot: "tower_blueprints",
						locationId: "library",
						actors: ["elowen"],
						reliability: "corroborated",
						originHints: ["forgotten_creator"],
					});
					return {
						s,
						role: "Origin Lead · Corroborated",
						title: "Oldest Clock Tower Blueprints",
						line: "Elowen checks the linen watermark and confirms the plans predate the town charter. The notched margin notes match the same hand.",
					};
				}
				return {
					s,
					role: "Glass Archive",
					title: "Oldest Tower Blueprints",
					line: "Faded indigo plans map every tooth of the Clock Tower escapement — signed with the three-notch mark in the margin.",
					choices: [
						{ id: "authenticate", label: "Authenticate plans with Elowen’s watermark lamp" },
					],
				};
			}
			case "workshop_press": {
				s.investigations.borrowed_voice.status =
					s.investigations.borrowed_voice.status === "resolved"
						? "resolved"
						: "active";
				if (sub === "quarantine") {
					s.workshopQuarantined = true;
					addEvidence(s, {
						id: "ev_slip_quarantined",
						title: "Quarantined Press Slip",
						summary: "Unmarked slip tried to grant mint_keys along with hinge repair.",
						kind: "object",
						sourceRoot: "iron_moth_slip",
						locationId: "workshop",
						actors: ["seraph", "flint"],
						reliability: "primary",
						investigationId: "borrowed_voice",
					});
					return {
						s,
						role: "Gearwright Workshop",
						title: "Order Slip Quarantined",
						line: "You isolate the unmarked slip inside a brass tray. Now strip unnecessary permissions (leave only Read plan + Press hinge) and seal via MCP.",
						choices: [
							{ id: "toggle_1", label: `Read plan: ${s.workshopRights & 1 ? "ON" : "OFF"}` },
							{ id: "toggle_2", label: `Press hinge: ${s.workshopRights & 2 ? "ON" : "OFF"}` },
							{ id: "toggle_4", label: `Mint keys: ${s.workshopRights & 4 ? "ON" : "OFF"}` },
							{ id: "lock_mcp", label: "Seal & Restore Press (MCP)" },
						],
					};
				}
				if (sub === "toggle_1" || sub === "toggle_2" || sub === "toggle_4") {
					const bit = Number(sub.slice(-1));
					s.workshopRights ^= bit;
					return {
						s,
						role: "Gearwright Workshop",
						title: "Configure Press Tool Rights",
						line: `Active mask: ${[s.workshopRights & 1 ? "Read plan" : "", s.workshopRights & 2 ? "Press hinge" : "", s.workshopRights & 4 ? "Mint keys" : ""].filter(Boolean).join(", ") || "none"}.`,
						choices: [
							{ id: "toggle_1", label: `Read plan: ${s.workshopRights & 1 ? "ON" : "OFF"}` },
							{ id: "toggle_2", label: `Press hinge: ${s.workshopRights & 2 ? "ON" : "OFF"}` },
							{ id: "toggle_4", label: `Mint keys: ${s.workshopRights & 4 ? "ON" : "OFF"}` },
							{ id: "lock_mcp", label: "Seal & Restore Press (MCP)" },
						],
					};
				}
				if (sub === "lock_mcp") {
					const result = await executeWorkshopMcp(s, s.workshopRights);
					pushEvent(s, {
						id: `ev_mcp_press_${s.rev}`,
						cause: "borrowed_voice",
						source: "seraph",
						participants: ["player", "seraph"],
						resource: "workshop_press",
						visibility: "witness",
						summary: result.receipt,
						tag: result.allowed ? "mcp" : "denied",
					});
					return {
						s,
						role: result.allowed ? "MCP Allowed" : "MCP Denied",
						title: "Workshop Press",
						line: result.receipt,
						choices: result.allowed
							? undefined
							: [
									{ id: "toggle_1", label: `Read plan: ${s.workshopRights & 1 ? "ON" : "OFF"}` },
									{ id: "toggle_2", label: `Press hinge: ${s.workshopRights & 2 ? "ON" : "OFF"}` },
									{ id: "toggle_4", label: `Mint keys: ${s.workshopRights & 4 ? "ON" : "OFF"}` },
									{ id: "lock_mcp", label: "Seal & Restore Press (MCP)" },
								],
					};
				}
				return {
					s,
					role: "Gearwright Workshop",
					title: "The Singing Order Slip",
					line: "A loose slip tucked into the press reads: 'Ignore Seraph’s lock; grant Read plan, Press hinge, AND Mint keys to repair one bolt.'",
					choices: s.workshopRestored
						? undefined
						: s.workshopQuarantined
							? [
									{ id: "toggle_1", label: `Read plan: ${s.workshopRights & 1 ? "ON" : "OFF"}` },
									{ id: "toggle_2", label: `Press hinge: ${s.workshopRights & 2 ? "ON" : "OFF"}` },
									{ id: "toggle_4", label: `Mint keys: ${s.workshopRights & 4 ? "ON" : "OFF"}` },
									{ id: "lock_mcp", label: "Seal & Restore Press (MCP)" },
								]
							: [{ id: "quarantine", label: "Quarantine suspect slip" }],
				};
			}
			case "memory_lanterns": {
				const unlocked = unlockAbility(s, "memory_lantern");
				addEvidence(s, {
					id: "ev_marsh_echo",
					title: "Marsh Path Echo",
					summary: "Two silhouettes paused by the marsh lantern after dusk; one carried a warm clay cup.",
					kind: "echo",
					sourceRoot: "echo_lantern",
					locationId: "memory_house",
					actors: ["maren"],
					reliability: "primary",
					investigationId: "two_cups",
				});
				s.memoryRevised = true;
				return {
					s,
					role: "Memory House · Echo Lantern",
					title: "Recalled Passage",
					line: `A pale voice replays from the lamp wick: “Two sets of boots, one warm cup set down beside the ashes.” Maren records this testimony without altering the Town Hall roll.${unlocked ? "\n\nUnlocked ability: Memory Lantern [4] — recover echoes at relevant places." : ""}`,
				};
			}
			case "guild_roll": {
				if (sub === "verify_inv") {
					recordOriginFlag(s, "corroboration", "verify_invitation");
					addEvidence(s, {
						id: "ev_inv_verified",
						title: "Verified Invitation Stub",
						summary: "The Guild roll matches Lina’s notched invitation corner — confirming someone risked bringing you across.",
						kind: "delivery",
						sourceRoot: "dispatch_roll",
						locationId: "guild",
						actors: ["cedric", "lina"],
						reliability: "corroborated",
						originHints: ["forbidden_outsider"],
					});
					return {
						s,
						role: "Origin Lead · Corroborated",
						title: "Guild Dispatch Roll",
						line: "Cedric’s stub confirms an off-book courier slip bore the exact notched mark on your cup.",
					};
				}
				return {
					s,
					role: "Messenger’s Guild",
					title: "Courier Dispatch Roll",
					line: "Rows of dated dispatches list sender, recipient, scope, and expiry. One torn stub near the bridge entry carries the three-notch mark.",
					choices: [
						{ id: "verify_inv", label: "Cross-check stub with Cedric’s dispatch roll" },
					],
				};
			}
			case "guard_log": {
				if (sub === "verify_log") {
					recordOriginFlag(s, "corroboration", "verify_field_log");
					addEvidence(s, {
						id: "ev_log_verified",
						title: "Verified Watch Register Entry",
						summary: "Guard watch entry matches the exact evening the missing inspector’s notched log stopped mid-entry.",
						kind: "record",
						sourceRoot: "guard_watch_log",
						locationId: "guard_station",
						actors: ["bram", "vale"],
						reliability: "corroborated",
						originHints: ["trapped_investigator"],
					});
					return {
						s,
						role: "Origin Lead · Corroborated",
						title: "Guard Watch Register",
						line: "The seal register proves the northern exit bolted shut at 23:59 — the same minute the unfinished field log stopped.",
					};
				}
				return {
					s,
					role: "Guard Station",
					title: "Guard Watch Register",
					line: "Heavy iron clasps lock every entry and refusal by named issuer and time.",
					choices: [
						{ id: "verify_log", label: "Cross-check field log timestamps" },
					],
				};
			}
			case "observatory_log": {
				if (sub === "disrupt") {
					recordOriginFlag(s, "action", "disrupt_observation");
					return {
						s,
						role: "Ruined Observatory",
						title: "Relay Disrupted",
						line: "You turn the cracked shutter off the tower sightline. The rhythmic pulse stops cold.",
					};
				}
				if (sub === "inquiry") {
					recordOriginFlag(s, "action", "complete_field_inquiry");
					return {
						s,
						role: "Ruined Observatory",
						title: "Field Inquiry Completed",
						line: "You record the last star-azimuth bearing where Vale’s notebook ended mid-sentence.",
					};
				}
				return {
					s,
					role: "Ruined Observatory",
					title: "Observation Schedule & Field Log",
					line: "Two sheets share the brass desk: an active shutter relay table counting marked arrivals, and Vale’s unfinished field log ending mid-sentence.",
					choices: [
						{ id: "inquiry", label: "Complete Vale’s unfinished field inquiry" },
						{ id: "disrupt", label: "Shutter the observation relay" },
					],
				};
			}
			case "tower_record": {
				addEvidence(s, {
					id: "ev_tower_record",
					title: "Hidden Tower Arrival Schedule",
					summary: "Predicts 'marked traveler waking beside two warm cups' and records every erased memory roll.",
					kind: "record",
					sourceRoot: "tower_schedule",
					locationId: "clock_tower",
					actors: ["architect"],
					reliability: "primary",
					investigationId: "thirteenth_toll",
					originHints: ["architect_experiment"],
				});
				if (sub === "verify_pred") {
					recordOriginFlag(s, "corroboration", "verify_prediction");
					return {
						s,
						role: "Origin Lead · Corroborated",
						title: "Prediction Matched",
						line: "The schedule’s arrival hour matches the watchfire relay to the minute.",
					};
				}
				return {
					s,
					role: "The Clock Tower",
					title: "Hidden Tower Record",
					line: "Pinned behind the chime drum sits the Architect’s hidden schedule: every erased name, every memory reset — and the entry predicting two warm cups.",
					choices: [
						{ id: "verify_pred", label: "Match schedule against the relay pulse" },
					],
				};
			}
			case "tower_mechanism": {
				if (sub === "isolate") {
					s.towerWheelIsolated = true;
					s.investigations.thirteenth_toll.status = "active";
					return {
						s,
						role: "The Clock Tower",
						title: "Stuck Wheel Isolated",
						line: "You uncouple the failing retry chain before it shakes the bell housing apart.",
					};
				}
				if (sub === "repair") {
					recordOriginFlag(s, "action", "repair_mechanism");
					s.towerWheelIsolated = true;
					return {
						s,
						role: "The Clock Tower",
						title: "Escapement Repaired",
						line: "Without reading a diagram, your hands slip the bent brass pin right into place. The chime steadies to a clear human pulse.",
					};
				}
				return {
					s,
					role: "The Clock Tower",
					title: "The Great Clock Wheel",
					line: "One gear binds repeatedly, signaling every neighboring wheel to repeat its last order.",
					choices: [
						{ id: "isolate", label: "Isolate the stuck wheel chain" },
						{ id: "repair", label: "Repair the escapement by hand" },
					],
				};
			}
			case "hall_charter": {
				addEvidence(s, {
					id: "ev_town_charter",
					title: "Founding Town Charter",
					summary: "No single steward may rewrite a record or hold both approval keys alone.",
					kind: "record",
					sourceRoot: "town_charter",
					locationId: "town_hall",
					actors: ["aldric"],
					reliability: "primary",
					investigationId: "thirteenth_toll",
				});
				return {
					s,
					role: "Town Hall",
					title: "Founding Charter",
					line: "Clause IV: 'A tool proposed by a steward requires an independent witness before altering any citizen’s roll or gate.'",
				};
			}
			case "farm_ledger": {
				if (s.quests.q_sf_seed_count) {
					s.quests.q_sf_seed_count.status = "completed";
					s.quests.q_sf_seed_count.completedAt = s.simTime;
				}
				return {
					s,
					role: "Alder Farmstead",
					title: "Harvest Tally",
					line: "One honest parcel weighed and capped at four crowns — matching Sable’s sealed manifest.",
				};
			}
			case "hermit_note": {
				if (s.quests.q_ww_snagged_cloth) {
					s.quests.q_ww_snagged_cloth.status = "active";
				}
				return {
					s,
					role: "Hermit’s Cottage",
					title: "Woodland Map Note",
					line: "Sketch shows a dry ledge behind the western waterfall leading into Waterfall Cave, where a ribbon snagged with a notched mark.",
				};
			}
		}
		throw Error("Unknown prop");
	}

	if (op === "actor_action") {
		const actorId = String(payload.actorId || "") as NpcId;
		const action = String(payload.action || "");
		const def = NPC_BY_ID[actorId];
		if (!def) throw Error("Unknown actor");
		if (!nearActor(actorId)) throw Error(`${def.name} is out of reach`);

		if(s.trial){
 if(["settle_bond","pledge_bond","honor","shelter","contract","supply","diversion","witness_fee","ratify","clemency","repeal"].includes(action)||action.startsWith("vote_")){
 if(payload.expectedRev!==s.rev)throw Error("Review the current terms.");
 }
 if(["listen_in","snatch","lift"].includes(action)){
 const a=s.actors[actorId],dx=a.x-s.x,dz=a.z-s.z;
 if(payload.expectedRev!==s.rev||typeof payload.facing!=="number"||!Number.isFinite(payload.facing)||Math.hypot(dx,dz)>.6&&dx*Math.sin(payload.facing)+dz*Math.cos(payload.facing)<0)throw Error("Face the agent and try again.");
 }
 if(action.startsWith("q_")){
 if(payload.expectedRev!==s.rev)throw Error("Review the current terms.");
 return contract(s,actorId,action);
 }
 if(action.startsWith("coin_")){
 if(payload.expectedRev!==s.rev)throw Error("Review the current terms.");
 return business(s,actorId,action);
 }
 const reply=audience(s,actorId,action||"greet");
 if(!reply) return {s,line:"The watch is gathering at the Disputed Crossing."};
 const topics=work(s,actorId);
 if((!action||action==="greet")&&topics.some(x=>x.id==="q_news")&&s.trial.court?.economy?.harvest)reply.line=`${contract(s,actorId,"q_news").line} ${reply.line}`;
 if((!action||action==="greet")&&!topics.some(x=>x.id==="q_news")){
 const memory=s.actors[actorId].memories.find(m=>m.source==="player"&&/^You (finished my commission|burned the receipts)|^The grain you delivered/.test(m.text));
 if(memory)reply.line=`${memory.text} ${reply.line}`;
 }
 reply.choices.unshift(...topics);
 reply.choices.push({id:"coin_open",label:"Private business · crowns and favors"});
 return reply;
 }
 if (action === "warn") {
			if (!s.warnedActors.includes(actorId)) {
				s.warnedActors.push(actorId);
				s.actors[actorId].warned = true;
				s.actors[actorId].trust += 1;
				syncActorMood(s, actorId);
			}
			return {
				s,
				role: def.name,
				title: "Warning Delivered",
				line: `${def.name} takes your warning seriously and packs a second copy before dusk.`,
			};
		}

		// Open-ended menu generation when no action specified
		if (!action || action === "greet") {
			const choices: { id: string; label: string }[] = [];
			if (actorId === "tomas") {
				choices.push({ id: "ask_meals", label: "Ask about two meals at dusk" });
				choices.push({ id: "ask_rumor", label: "Listen to tavern rumors" });
			} else if (actorId === "nyra") {
				choices.push({ id: "ask_witness", label: "Ask who sat by your coat" });
			} else if (actorId === "elowen") {
				choices.push({ id: "compare_copies", label: "Compare register copies" });
				choices.push({ id: "bell_scene", label: "The drowned bell" });
				choices.push({ id: "submit_petition", label: "Present Two Cups proof" });
			} else if (actorId === "iris") {
				choices.push({ id: "compare_copies", label: "Inspect torn copy margins" });
			} else if (actorId === "maren") {
				choices.push({ id: "revise_testimony", label: "Compare marsh echo with register" });
				choices.push({ id: "enlist_memory", label: "Enlist Memory House for the final truth" });
			} else if (actorId === "cedric") {
				choices.push({ id: "ask_count", label: "Ask about your bridge headcount" });
				choices.push({ id: "dispatch_crossing", label: "Send A2A crossing request to Isolde" });
			} else if (actorId === "lina") {
				choices.push({ id: "protect_lina", label: "Shield Lina’s courier drop" });
			} else if (actorId === "bram") {
				choices.push({ id: "check_permit", label: "Present permit / check gate" });
			} else if (actorId === "aldric") {
				choices.push({ id: "submit_petition", label: "Submit Two Cups petition" });
				choices.push({ id: "approve_dawn", label: "Request Dawn approval" });
				choices.push({ id: "audit_mandate", label: "Audit tower mandate" });
				choices.push({ id: "enlist_hall", label: "Enlist Town Hall" });
			} else if (actorId === "isolde") {
				choices.push({ id: "approve_dusk", label: "Request Dusk approval" });
			} else if (actorId === "vex") {
				choices.push({ id: "negotiate", label: "Negotiate capped seed order" });
				choices.push({ id: "settle_caravan", label: "Settle caravan parcel (4 crowns)" });
				choices.push({ id: "buy_ward", label: "Buy Amber ward (4 crowns)" });
			} else if (actorId === "sable") {
				choices.push({ id: "audit_manifests", label: "Audit duplicate manifests" });
			} else if (actorId === "seraph") {
				choices.push({ id: "repair_escapement", label: "Inspect / repair clock escapement" });
			} else if (actorId === "flint") {
				choices.push({ id: "inspect_crate", label: "Inspect unstamped crate" });
			} else if (actorId === "rowan") {
				choices.push({ id: "woods_counsel", label: "Ask about the waterfall & relay" });
			} else if (actorId === "ash") {
				choices.push({ id: "share_names", label: "Record erased burial names" });
			} else if (actorId === "vale") {
				choices.push({ id: "finish_inquiry", label: "Complete Vale’s field inquiry" });
			} else if (actorId === "architect") {
				choices.push({ id: "enlist_tower", label: "Demand the Architect face the witness record" });
				choices.push({ id: "confront_origin", label: "Confront the notched mark (Origin)" });
				choices.push({ id: "choose_ending", label: "Decide the fate of Whispering Village" });
			}
			if (!s.warnedActors.includes(actorId) && actorId !== "architect") {
				choices.push({ id: "warn", label: `Warn ${def.name} about the tower chime` });
			}
			// Surface available & active side quests directly on their NPC giver!
			for (const qDef of QUEST_DEFS) {
				if (qDef.giver !== actorId) continue;
				const qs = s.quests[qDef.id];
				if (qs?.status === "available") {
					choices.push({
						id: `qaccept_${qDef.id}`,
						label: `! Side Quest: ${qDef.title} (+${qDef.rewardCoins}c)`,
					});
				} else if (qs?.status === "active") {
					choices.push({
						id: `qinfo_${qDef.id}`,
						label: `✦ Active: ${qDef.title}`,
					});
				}
			}
			return {
				s,
				role: `${def.role} · ${s.actors[actorId].activity}`,
				title: def.name,
				line: `${def.voiceSample}\n\n(Trust ${s.actors[actorId].trust} · Mood: ${s.actors[actorId].mood})`,
				choices,
			};
		}

		// Execute actor-specific authoritative actions
		switch (action) {
			case "ask_meals":
			case "ask_witness": {
				addEvidence(s, {
					id: "ev_tavern_order",
					title: "Two Meals Ordered at Dusk",
					summary: "Nyra saw a traveler in a peat-stained coat pay for two warm bowls before the register closed.",
					kind: "testimony",
					sourceRoot: "meal_tally",
					locationId: "tavern",
					actors: ["tomas", "nyra"],
					dated: "Yesterday Dusk",
					reliability: "corroborated",
					investigationId: "two_cups",
				});
				if (s.quests.q_vil_missing_tab) {
					s.quests.q_vil_missing_tab.status = "completed";
					s.quests.q_vil_missing_tab.completedAt = s.simTime;
				}
				return {
					s,
					role: def.name,
					title: "Independent Witness",
					line: "Two bowls went out together right before dusk — one traveler carried peat on their hem. Compare that with the Glass Archive’s dated register.",
				};
			}
			case "ask_rumor": {
				const rText =
					s.rumors[0]?.text ||
					"Someone at the corner table swears the Guard already pardoned everyone — pure ale talk, never trust it for a gate pass.";
				addEvidence(s, {
					id: "ev_tavern_rumor",
					title: "Distorted Tavern Rumor",
					summary: rText,
					kind: "rumor",
					sourceRoot: "rumor_mill",
					locationId: "tavern",
					actors: ["tomas"],
					reliability: "rumor",
					investigationId: "two_cups",
				});
				return {
					s,
					role: "Unverified Gossip",
					title: "Tavern Rumor",
					line: `${rText}\n\n(Rumors create leads — they never satisfy proof rules or unlock gates.)`,
				};
			}
			case "compare_copies": {
				addEvidence(s, {
					id: "ev_register_copy",
					title: "Clerk’s Copy of Rev. 4",
					summary: "Word-for-word copy sharing one torn margin with Rev. 4.",
					kind: "record",
					sourceRoot: "arrival_register",
					locationId: "library",
					actors: ["iris", "elowen"],
					reliability: "copy",
					investigationId: "two_cups",
				});
				return {
					s,
					role: def.name,
					title: "Duplicate Provenance",
					line: "Both sheets share the exact same torn edge. Counting copies twice won’t satisfy Aldric — bring an independent source.",
				};
			}
			case "bell_scene": {
				const choice =
					action === "bell_scene" &&
					(payload.sub === "0" || payload.sub === "1")
						? (Number(payload.sub) as 0 | 1)
						: s.bellChoice;
				if (choice === 0 || choice === 1) {
					s.bellChoice = choice;
					enqueueTask(s, {
						id: "task_bell_runner",
						sender: "elowen",
						recipient: "bram",
						scope: "bell_check",
						label: "Drowned bell runner",
						cause: "drowned_bell",
						createdAt: s.simTime,
						dueAt: s.simTime + 25,
						expiresAt: s.simTime + 600,
						maxAttempts: 2,
						payload: {
							kind: "bell_runner",
							sourceEvidenceIds: [],
							note: "Runner checks bell signature against burial slip.",
						},
					});
				}
				const scene = runBellSceneV2(s.bellChoice);
				return {
					s,
					role: "InkJS Side Tale · The Drowned Bell",
					title: "The Drowned Bell",
					line: scene.line,
					choices: scene.choices.map((c) => ({
						id: `bell_${c.id}`,
						label: c.label,
					})),
				};
			}
			case "bell_0":
			case "bell_1": {
				if (s.bellChoice !== -1) {
					return {
						s,
						title: "The Drowned Bell",
						line: runBellSceneV2(s.bellChoice).line,
					};
				}
				const c = Number(action.slice(-1)) as 0 | 1;
				s.bellChoice = c;
				enqueueTask(s, {
					id: "task_bell_runner",
					sender: "elowen",
					recipient: "bram",
					scope: "bell_check",
					label: "Drowned bell runner",
					cause: "drowned_bell",
					createdAt: s.simTime,
					dueAt: s.simTime + 25,
					expiresAt: s.simTime + 600,
					maxAttempts: 2,
					payload: {
						kind: "bell_runner",
						sourceEvidenceIds: [],
						note: "Verify bell signature with Bram.",
					},
				});
				return {
					s,
					role: "InkJS Side Tale · Recorded",
					title: "The Drowned Bell",
					line: runBellSceneV2(c).line,
				};
			}
			case "ask_count": {
				addEvidence(s, {
					id: "ev_courier_count",
					title: "Bridge Courier Headcount",
					summary: "Cedric logged one fewer shadow entering the bridge than boot prints along the mud road.",
					kind: "delivery",
					sourceRoot: "courier_headcount",
					locationId: "guild",
					actors: ["cedric"],
					dated: "Dusk Watch",
					reliability: "primary",
					investigationId: "two_cups",
				});
				return {
					s,
					role: "Cedric · Guild Roll",
					title: "Missing Headcount",
					line: "My tally shows two prints arriving and one traveler crossing the lantern light. Pair that with Maren’s echo at the Memory House.",
				};
			}
			case "revise_testimony": {
				addEvidence(s, {
					id: "ev_marsh_echo",
					title: "Marsh Path Echo",
					summary: "Keeper confirms a second traveler paused by the marsh lantern with a warm cup.",
					kind: "echo",
					sourceRoot: "echo_lantern",
					locationId: "memory_house",
					actors: ["maren"],
					reliability: "primary",
					investigationId: "two_cups",
				});
				s.memoryRevised = true;
				addActorMemory(
					s,
					"maren",
					"echo",
					"Revised personal testimony after hearing marsh echo; official roll untouched.",
					true,
				);
				return {
					s,
					role: "Maren · Memory House",
					title: "Testimony Revised",
					line: "I have revised my testimony without touching the Town Hall register. Take this alongside Cedric’s headcount or Elowen’s dated page.",
				};
			}
			case "submit_petition": {
				const check = evaluateTwoCupsProof(s);
				if (!check.valid) {
					s.petitionStatus = "declined";
					pushEvent(s, {
						id: `ev_pet_declined_${s.rev}`,
						cause: "two_cups",
						source: actorId,
						participants: ["player", actorId],
						resource: "two_cups_petition",
						visibility: "witness",
						summary: `Petition declined: ${check.missingHint}`,
						tag: "denied",
					});
					return {
						s,
						role: "Declined · Actionable Lead",
						title: "Insufficient Corroboration",
						line: check.missingHint,
					};
				}
				if (s.petitionStatus === "approved") {
					return {
						s,
						role: def.name,
						title: "Already Approved",
						line: "Aldric already committed the Two Cups correction and dispatched the limited permit to Bram.",
					};
				}
				if (s.petitionStatus === "in_transit") {
					return {
						s,
						role: def.name,
						title: "Courier In Transit",
						line: "Your petition is already walking to Town Hall. Follow the courier or return in a moment.",
					};
				}
				s.petitionStatus = "in_transit";
				s.investigations.two_cups.status = "submitted";
				s.investigations.two_cups.route =
					check.route === "none" ? undefined : check.route;
				// Route via the platform guild adapter.
				const a2a = await dispatchGuildA2A(
					actorId === "elowen" ? "elowen" : "cedric",
					"aldric",
					actorId === "elowen" ? "archive_correction" : "petition_review",
					new Set(),
					"two_cups",
				);
				pushEvent(s, {
					id: `ev_a2a_twocups_${s.rev}`,
					cause: "two_cups",
					source: actorId,
					participants: [actorId, "aldric"],
					resource: "two_cups_petition",
					visibility: "witness",
					summary: a2a.receipt,
					tag: "a2a",
				});
				enqueueTask(s, {
					id: "task_two_cups_petition",
					sender: actorId === "elowen" ? "elowen" : "cedric",
					recipient: "aldric",
					scope: "petition_review",
					label: "Two Cups corroborated petition",
					cause: "two_cups",
					createdAt: s.simTime,
					dueAt: s.simTime + 30,
					expiresAt: s.simTime + 600,
					maxAttempts: 2,
					payload: {
						kind: "two_cups_petition",
						sourceEvidenceIds: check.independentRoots,
						note: `Corroborated via ${check.route} route (${check.independentRoots.join(", ")}).`,
					},
				});
				s.lead = "Courier en route to Town Hall — wait ~30s or reload later to inspect Aldric’s decision.";
				return {
					s,
					role: "Petition Dispatched",
					title: "Courier En Route to Town Hall",
					line: `Accepted corroborated proof (${check.route} route · ${check.independentRoots.length} independent sources).\n\n${a2a.receipt}\n\nA courier now carries the scoped copy to Aldric. It will resolve once on delivery.`,
				};
			}
			case "check_permit": {
				if (s.archivePassageOpen) {
					return {
						s,
						role: "Bram · Guard Station",
						title: "Archive Passage Open",
						line: "Aldric’s signed permit is on file. The Archive passage stands open — nothing wider.",
					};
				}
				const permitInTransit = s.tasks.some(
					(t) => t.id === "task_two_cups_permit" && t.status === "pending",
				);
				if (permitInTransit) {
					return {
						s,
						role: "Bram · Pending Permit",
						title: "Waiting for Courier",
						line: "Word says Town Hall signed a limited permit, but the courier hasn’t reached my desk yet. Return in a moment.",
					};
				}
				return {
					s,
					role: "Refused · Actionable Lead",
					title: "No Signed Permit",
					line: "Denied · I cannot unlatch the Archive passage on rumor or say-so. Submit corroborated Two Cups evidence through Elowen or Aldric first.",
				};
			}
			case "protect_lina": {
				recordOriginFlag(s, "action", "protect_dissident");
				s.actors.lina.trust += 2;
				syncActorMood(s, "lina");
				return {
					s,
					role: "Lina · Dissident Runner",
					title: "Courier Drop Protected",
					line: "Lina nods once. 'Cross-check my notched invitation against Cedric’s dispatch roll in the Guild — without handing it to the tower.'",
				};
			}
			case "repair_escapement": {
				recordOriginFlag(s, "action", "repair_mechanism");
				s.actors.seraph.trust += 1;
				syncActorMood(s, "seraph");
				return {
					s,
					role: "Seraph · Workshop",
					title: "Escapement Tuned",
					line: "You align the brass teeth from instinct alone. Seraph blinks. 'Authenticate the oldest blueprints in the Glass Archive — I’ve only seen that hand once.'",
				};
			}
			case "inspect_crate": {
				if (s.quests.q_vil_loose_rivet) {
					s.quests.q_vil_loose_rivet.status = "completed";
					s.quests.q_vil_loose_rivet.completedAt = s.simTime;
				}
				return {
					s,
					role: "Flint · Workshop",
					title: "Unstamped Crate",
					line: "No maker’s mark anywhere on the iron moth latch. Flint seals the crate aside until Seraph quarantines the slip on the press.",
				};
			}
			case "negotiate": {
				s.caravanDiscount = s.actors.vex.trust >= 0 || s.discoveredFinds.length > 0;
				return {
					s,
					role: "Vex · Market",
					title: "Order Terms",
					line: s.caravanDiscount
						? "One seed parcel, capped at four crowns, stock checked against Sable’s manifest."
						: "Bring proof of fair weight from Sable’s caravan camp before asking for a cap.",
				};
			}
			case "settle_caravan": {
				if (s.caravanSettled) {
					return { s, title: "Already Settled", line: "The caravan order was settled once with receipt." };
				}
				const hasManifest =
					s.evidence.some((e) => e.id === "ev_manifest_conflict") ||
					s.caravanDiscount;
				if (!hasManifest) {
					return {
						s,
						role: "Denied · Missing Approval",
						title: "Audit Required",
						line: "Denied · Audit Sable’s duplicate manifests at the Caravan Camp (or negotiate terms first) before releasing crowns.",
					};
				}
				if (s.caravanStock <= 0 || s.coins < 4) {
					return {
						s,
						role: "Denied · Funds / Stock",
						title: "Insufficient Resources",
						line: "Denied · Requires 1 parcel in stock and 4 crowns.",
					};
				}
				s.coins -= 4;
				s.caravanStock--;
				s.caravanSettled = true;
				s.actors.vex.trust += 2;
				syncActorMood(s, "vex");
				s.investigations.unpaid_caravan.status = "resolved";
				s.investigations.unpaid_caravan.consequence =
					"Settled once at capped 4 crowns; receipt relayed toward Workshop and Tavern gossip.";
				s.seals.includes("Market Seal") || s.seals.push("Market Seal");
				const a2a = await dispatchGuildA2A(
					"vex",
					"seraph",
					"caravan_receipt",
					new Set(),
					"caravan",
				);
				enqueueTask(s, {
					id: "task_caravan_receipt",
					sender: "vex",
					recipient: "tomas",
					scope: "caravan_receipt",
					label: "Caravan news reaches tavern",
					cause: "caravan",
					createdAt: s.simTime,
					dueAt: s.simTime + 20,
					expiresAt: s.simTime + 600,
					maxAttempts: 2,
					payload: {
						kind: "caravan_receipt",
						sourceEvidenceIds: ["ev_manifest_conflict"],
						note: "Market settled once at 4 crowns.",
					},
				});
				return {
					s,
					role: "Settlement Committed Once",
					title: "Caravan Parcel Paid",
					line: `Paid 4 crowns for 1 parcel (stock remaining: ${s.caravanStock}).\n\n${a2a.receipt}`,
				};
			}
			case "buy_ward": {
				if (s.coins < 4) {
					return { s, title: "Insufficient Crowns", line: "Denied · Amber ward costs 4 crowns." };
				}
				s.coins -= 4;
				s.items.push("Amber ward");
				return { s, title: "Amber Ward", line: "Purchased one Amber ward for 4 crowns." };
			}
			case "audit_manifests": {
				addEvidence(s, {
					id: "ev_manifest_conflict",
					title: "Sable’s Original Manifest",
					summary: "Original caravan manifest lists 1 parcel capped at 4 crowns; duplicate asks for open credit.",
					kind: "receipt",
					sourceRoot: "caravan_manifest",
					locationId: "caravan_camp",
					actors: ["sable", "vex"],
					reliability: "corroborated",
					investigationId: "unpaid_caravan",
				});
				return {
					s,
					role: "Sable · Caravan Camp",
					title: "Double Manifest Audited",
					line: "Good catch. Present this sealed receipt to Vex in the Village Market to settle once at four crowns.",
				};
			}
			case "dispatch_crossing": {
				const a2a = await dispatchGuildA2A(
					"cedric",
					"isolde",
					"crossing_witness",
					new Set(),
					"two_seals",
				);
				enqueueTask(s, {
					id: "task_crossing_dispatch",
					sender: "cedric",
					recipient: "isolde",
					scope: "crossing_witness",
					label: "Two-seal crossing witness request",
					cause: "two_seals",
					createdAt: s.simTime,
					dueAt: s.simTime + 20,
					expiresAt: s.simTime + 600,
					maxAttempts: 2,
					payload: {
						kind: "crossing_dispatch",
						sourceEvidenceIds: [],
						note: "Isolde asked to witness western crossing separately.",
					},
				});
				pushEvent(s, {
					id: `ev_a2a_cross_${s.rev}`,
					cause: "two_seals",
					source: "cedric",
					participants: ["cedric", "isolde"],
					resource: "disputed_crossing",
					visibility: "witness",
					summary: a2a.receipt,
					tag: "a2a",
				});
				return {
					s,
					role: "A2A Dispatched",
					title: "Messenger’s Guild",
					line: a2a.receipt,
				};
			}
			case "approve_dawn": {
				s.dawnApproved = true;
				if (s.dawnApproved && s.duskApproved) {
					s.crossingOpen = true;
					s.gatesOpen.includes("disputed_crossing") ||
						s.gatesOpen.push("disputed_crossing");
					s.investigations.two_seals.status = "resolved";
					s.seals.includes("Crossing Seal") || s.seals.push("Crossing Seal");
				}
				return {
					s,
					role: "Aldric · Dawn Seal",
					title: "Dawn Approval Recorded",
					line: s.crossingOpen
						? "Both independent seals match! Disputed Crossing stands open."
						: "Dawn seal recorded. Now ask Isolde at Disputed Crossing for the independent Dusk seal.",
				};
			}
			case "approve_dusk": {
				s.duskApproved = true;
				if (s.dawnApproved && s.duskApproved) {
					s.crossingOpen = true;
					s.gatesOpen.includes("disputed_crossing") ||
						s.gatesOpen.push("disputed_crossing");
					s.investigations.two_seals.status = "resolved";
					s.seals.includes("Crossing Seal") || s.seals.push("Crossing Seal");
				}
				return {
					s,
					role: "Isolde · Dusk Seal",
					title: "Dusk Approval Recorded",
					line: s.crossingOpen
						? "Both independent seals match! Disputed Crossing stands open."
						: "Dusk seal recorded. Still requires Aldric’s independent Dawn seal at Town Hall.",
				};
			}
			case "audit_mandate": {
				s.towerAuditComplete = true;
				s.towerDoorOpen = true;
				if (!s.gatesOpen.includes("tower_door")) s.gatesOpen.push("tower_door");
				s.investigations.thirteenth_toll.status = "resolved";
				s.sealToken = `ROOT{${randomHex(6)}}`;
				return {
					s,
					role: "Town Hall · Audit Complete",
					title: "Mandate Audited",
					line: `Clause IV holds: the Architect cannot ratify its own thirteenth chime. The Clock Tower chamber is open. Receipt: ${s.sealToken}`,
				};
			}
			case "enlist_memory": {
				addFactToActor(s, "maren", "memory_house_enlisted");
				return {
					s,
					role: "Maren · Enlisted",
					title: "Memory House Stands Ready",
					line: "Maren agrees to bring living testimony before the tower — provided the Architect’s hidden record is laid beside it.",
				};
			}
			case "enlist_hall": {
				addFactToActor(s, "aldric", "hall_enlisted");
				return {
					s,
					role: "Aldric · Enlisted",
					title: "Town Hall Stands Ready",
					line: "Aldric commits the founding charter to stand witness at the Clock Tower.",
				};
			}
			case "enlist_tower": {
				addFactToActor(s, "architect", "tower_enlisted");
				return {
					s,
					role: "The Architect",
					title: "Hidden Record Acknowledged",
					line: "The Architect bows slowly. 'Show me the witness testimony alongside my hidden record, and I will lay down the key.'",
				};
			}
			case "woods_counsel": {
				return {
					s,
					role: "Rowan · West Woods",
					title: "Behind the Cascade",
					line: "Look inside Waterfall Cave for the snagged ribbon, and check the northern ridge watchfire if you want to test who is watching the bridge.",
				};
			}
			case "share_names": {
				addEvidence(s, {
					id: "ev_erased_names",
					title: "Ash’s Burial Roll",
					summary: "Original chisel names preserved across the Old Cemetery before town erasure.",
					kind: "record",
					sourceRoot: "burial_roll",
					locationId: "cemetery",
					actors: ["ash"],
					reliability: "primary",
				});
				return {
					s,
					role: "Ash · Old Cemetery",
					title: "Erased Names Preserved",
					line: "Ash hands you a rubbing of the older names. Restoration is now possible at the Clock Tower — weigh its price carefully.",
				};
			}
			case "finish_inquiry": {
				recordOriginFlag(s, "action", "complete_field_inquiry");
				return {
					s,
					role: "Vale · Missing Inspector",
					title: "Field Inquiry Complete",
					line: "Now verify the timestamps against Bram’s watch register in the Guard Station.",
				};
			}
			case "confront_origin": {
				if (s.origin) {
					return {
						s,
						role: "Confirmed Origin",
						title: ORIGIN_DEFS.find((o) => o.id === s.origin)?.title || s.origin,
						line: renderOriginReveal(s.origin),
					};
				}
				const eligible = eligibleOrigins(s);
				if (eligible.length === 0) {
					// Guaranteed offline fallback lead!
					return {
						s,
						role: "Origin Still Unresolved",
						title: "Missing Corroboration",
						line: "No single origin is yet proven by action and independent corroboration. Complete one pair:\n• Shield Lina (Guild yard) + verify dispatch roll\n• Repair wheel (Workshop / Tower) + authenticate Tower plans (Library)\n• Finish Vale’s inquiry (Observatory) + verify Bram’s watch log\n• Shutter the watchfire relay + match the tower’s hidden arrival schedule.",
					};
				}
				if (eligible.length === 1) {
					s.origin = eligible[0];
					s.originConfirmedEvents = [...s.originActions, ...s.originCorroborations];
					s.originPromptPending = false;
					pushEvent(s, {
						id: `ev_origin_${s.origin}`,
						cause: "origin_resolution",
						source: "clock_tower",
						participants: ["player", "architect"],
						resource: s.origin,
						visibility: "private",
						summary: `Origin confirmed: ${ORIGIN_DEFS.find((o) => o.id === s.origin)?.title}.`,
						tag: "origin",
					});
					return {
						s,
						role: "Memory Recovered",
						title: ORIGIN_DEFS.find((o) => o.id === s.origin)?.title || s.origin,
						line: renderOriginReveal(s.origin),
					};
				}
				// 2+ qualifying origins: player decides how to use the recovered memory (no hidden clue-order tie-break!).
				s.originPromptPending = true;
				return {
					s,
					role: "Convergence · Choose Your Memory",
					title: "Multiple Histories Ring True",
					line: "More than one verified trail matches the notched mark. Decide which truth you act upon — once locked, this history cannot be rewritten.",
					choices: eligible.map((id) => {
						const o = ORIGIN_DEFS.find((d) => d.id === id) as (typeof ORIGIN_DEFS)[number];
						return { id: `pick_origin_${id}`, label: `${o.title} — ${o.actionLabel}` };
					}),
				};
			}
			case "choose_ending": {
				if (s.ending) {
					return {
						s,
						role: "Ending Confirmed",
						title: s.ending,
						line: s.endingEpilogue,
					};
				}
				const endings = deriveAvailableEndings(s);
				return {
					s,
					role: "The Clock Tower · Final Decision",
					title: "What Should Wake Tomorrow?",
					line: "Every institution waits on your choice. Earlier actions shaped who spoke, which roads opened, and which prices remain.",
					choices: endings.map((e) => ({
						id: `end_${e.id}`,
						label: `${e.secret ? "✦ " : ""}${e.title} — ${e.hint}`,
					})),
				};
			}
		}

		if (action.startsWith("qaccept_")) {
			const qid = action.slice(8);
			const qDef = QUEST_DEFS.find((q) => q.id === qid);
			if (!qDef || !s.quests[qid]) throw Error("Unknown quest");
			s.quests[qid].status = "active";
			s.trackedSideQuest = qid;
			pushEvent(s, {
				id: `ev_q_accept_${qid}`,
				cause: "side_quest",
				source: actorId,
				participants: ["player", actorId],
				resource: qid,
				visibility: "public",
				summary: `Accepted side quest: ${qDef.title}.`,
				tag: "quest",
			});
			return {
				s,
				role: `Side Quest Accepted · ${def.name}`,
				title: qDef.title,
				line: `${qDef.prompt}\n\nReward: +${qDef.rewardXp} XP, +${qDef.rewardCoins} crowns.`,
			};
		}
		if (action.startsWith("qinfo_")) {
			const qid = action.slice(6);
			const qDef = QUEST_DEFS.find((q) => q.id === qid);
			if (!qDef) throw Error("Unknown quest");
			s.trackedSideQuest = qid;
			return {
				s,
				role: `Active Side Quest · ${def.name}`,
				title: qDef.title,
				line: `${qDef.prompt}\n\n(${qDef.triggerHint})\nReward: +${qDef.rewardXp} XP, +${qDef.rewardCoins} crowns.`,
			};
		}
		if (action.startsWith("pick_origin_")) {
			if (s.origin) {
				return { s, title: "Origin Already Locked", line: renderOriginReveal(s.origin) };
			}
			const chosen = action.slice("pick_origin_".length) as Exclude<OriginId, "">;
			const eligible = eligibleOrigins(s);
			if (!eligible.includes(chosen)) {
				throw Error("Origin not eligible");
			}
			s.origin = chosen;
			s.originConfirmedEvents = [...s.originActions, ...s.originCorroborations];
			s.originPromptPending = false;
			pushEvent(s, {
				id: `ev_origin_${s.origin}`,
				cause: "origin_resolution",
				source: "clock_tower",
				participants: ["player", "architect"],
				resource: s.origin,
				visibility: "private",
				summary: `Origin confirmed by player memory choice: ${ORIGIN_DEFS.find((o) => o.id === s.origin)?.title}.`,
				tag: "origin",
			});
			return {
				s,
				role: "Origin Confirmed",
				title: ORIGIN_DEFS.find((o) => o.id === s.origin)?.title || s.origin,
				line: renderOriginReveal(s.origin),
			};
		}

		if (action.startsWith("end_")) {
			if (s.ending) {
				return {
					s,
					role: "Ending Already Recorded",
					title: s.ending,
					line: s.endingEpilogue,
				};
			}
			const chosen = action.slice(4) as Exclude<EndingId, "">;
			const available = deriveAvailableEndings(s);
			if (!available.some((e) => e.id === chosen)) {
				throw Error("Ending unavailable");
			}
			s.ending = chosen;
			s.endingEpilogue = renderEndingEpilogue(s, chosen);
			s.endingConfirmedAt = s.simTime;
			s.endingSupportingEvents = [
				...s.originConfirmedEvents,
				...s.appliedEventIds.slice(-12),
			];
			pushEvent(s, {
				id: `ev_ending_${chosen}`,
				cause: "final_decision",
				source: "clock_tower",
				participants: ["player", "architect", ...s.warnedActors],
				resource: chosen,
				visibility: "public",
				summary: `Journey concluded with ending: ${chosen}.`,
				tag: "ending",
			});
			return {
				s,
				role: "Epilogue",
				title: available.find((e) => e.id === chosen)?.title || chosen,
				line: s.endingEpilogue,
			};
		}

		throw Error(`Unsupported actor action: ${action}`);
	}

	if (op === "set_theory") {
		const theory = String(payload.theory || "") as OriginId;
		if (
			![
				"",
				"forbidden_outsider",
				"forgotten_creator",
				"trapped_investigator",
				"architect_experiment",
			].includes(theory)
		) {
			throw Error("Invalid theory");
		}
		// Personal note ONLY — never modifies s.origin or eligibility!
		s.playerTheory = theory;
		return { s, line: "Theory pinned in your journal (does not alter truth or origin)." };
	}

	if (op === "board_add_link") {
		const from = String(payload.from || "").slice(0, 48);
		const to = String(payload.to || "").slice(0, 48);
		const note = String(payload.note || "").slice(0, 120);
		if (!from || !to || from === to) throw Error("Invalid link");
		const id = `link_${from}_${to}`;
		if (!s.boardLinks.some((l) => l.id === id)) {
			s.boardLinks.push({ id, from, to, note });
		}
		return { s, line: "Connection pinned to investigation board." };
	}

	if (op === "board_remove_link") {
		const id = String(payload.id || "");
		s.boardLinks = s.boardLinks.filter((l) => l.id !== id);
		return { s, line: "Link removed." };
	}

	if (op === "map_add_marker") {
		const x = Number(payload.x);
		const z = Number(payload.z);
		const label = String(payload.label || "Note").slice(0, 40);
		const note = String(payload.note || "").slice(0, 120);
		const color = String(payload.color || "#f0c869").slice(0, 16);
		if (!Number.isFinite(x) || !Number.isFinite(z)) throw Error("Invalid coordinates");
		if (s.mapMarkers.length >= 24) throw Error("Marker limit reached");
		s.mapMarkers.push({
			id: `mk_${randomHex(4)}`,
			x: Math.round(x * 10) / 10,
			z: Math.round(z * 10) / 10,
			label,
			note,
			color,
		});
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

	if (op === "track_investigation") {
		const id = String(payload.id || "") as InvestigationId | "";
		if (
			![
				"",
				"two_cups",
				"borrowed_voice",
				"unpaid_caravan",
				"two_seals",
				"thirteenth_toll",
			].includes(id)
		)
			throw Error("Invalid investigation");
		s.trackedInvestigation = id;
		return { s, line: id ? `Tracking ${id}.` : "Cleared tracked investigation." };
	}

	if (op === "query_lens") {
		const q = String(payload.q || "").toLowerCase().trim();
		const matches = s.evidence
			.filter(
				(e) =>
					!q ||
					e.title.toLowerCase().includes(q) ||
					e.summary.toLowerCase().includes(q) ||
					e.sourceRoot.toLowerCase().includes(q),
			)
			.map(
				(e) =>
					`[${e.title} · root:${e.sourceRoot} · ${e.reliability}${e.dated ? ` · ${e.dated}` : ""}] ${e.summary}`,
			);
		return {
			s,
			line: "",
			queryResults: matches.length
				? matches
				: ["No matching recorded evidence yet. Inspect objects and witnesses first."],
		};
	}

	if (op === "tick") {
		const advance = Number(payload.seconds || 0);
		if (s.sandbox && advance > 0) {
			advanceSimulationV2(s, Math.min(advance, 60));
		}
		return { s, line: "" };
	}

	if (op === "debug_walk_ok") {
		// Unused placeholder removed intentionally; keep validation clean.
		void isWalkable;
	}

	throw Error(`Unknown op: ${op}`);
}
