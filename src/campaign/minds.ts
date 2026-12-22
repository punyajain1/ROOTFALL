// Autonomous agent minds for Seize the Kingdom.
// Each agent perceives, keeps beliefs, picks a goal, walks the road graph and
// takes actions through the same rules as the player. A rule-based planner
// decides by default. An optional model may decide how to treat a posted
// notice, but only between the same legal outcomes, and never offline.

import type { FloorId, LocationId, NpcId, WorldSlotV2 } from "../shared/rf_types.ts";
import { NPC_BY_ID, NPC_DEFS } from "../shared/rf_catalog.ts";
import { LOCATIONS, LOCATION_BY_ID, isWalkable } from "../shared/rf_world_map.ts";
import { doorPoint, findPath, walkAlong, type Pt } from "../shared/rf_roads.ts";
import {
	BOARDS,
	PERSONA,
	PLACES,
	SPEED,
	type GoalKind,
	type Mind,
	type Note,
} from "../shared/rf_minds.ts";
import { TECHNIQUES, type Lesson, type TechniqueId } from "../shared/rf_hacks.ts";
import { fight, loyal, nameOf, rank, ties, titles } from "../shared/rf_court.ts";
import { records } from "../shared/rf_dominion.ts";
import { expose, street } from "./street.ts";
import { eventId, retain } from "./memory.ts";
import { WORLD_PROPS } from "../shared/rf_movement.ts";

type World = WorldSlotV2;
const WATCH: NpcId[] = ["bram", "cedric", "aldric"];
export const POSTS: Partial<Record<NpcId, Pt>> = {
	bram: [-42, 38],
	cedric: [-46, 42],
	aldric: [-38, 42],
};

// ---------------------------------------------------------------- state

export function minds(s: World): Record<NpcId, Mind> {
	const t = s.trial;
	if (!t) throw Error("No kingdom");
	t.minds ??= {} as Record<NpcId, Mind>;
	for (const def of NPC_DEFS)
		t.minds[def.id] ??= {
			goal: "post",
			target: "",
			thought: "At my post",
			until: 0,
			next: s.simTime + 4 + (def.id.charCodeAt(0) % 7),
			path: [],
			heading: 0,
			alert: 0,
			guards: [],
			stuck: 0,
		};
	return t.minds;
}
export const mindOf = (s: World, id: NpcId) => minds(s)[id];
const notes = (s: World) => {
	const t = s.trial;
	if (!t) throw Error("No kingdom");
	t.notes ??= [];
	return t.notes;
};
const roll = (s: World, id: NpcId, salt: number) => {
	let h = (street(s).seed ^ (id.charCodeAt(0) * 2654435761) ^ (salt * 40503)) >>> 0;
	h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
	return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

// ---------------------------------------------------------------- lessons

export function learn(
	s: World,
	id: TechniqueId,
	ok: boolean,
	text: string,
	who?: NpcId,
): string | undefined {
	const t = s.trial;
	if (!t) return;
	t.lessons ??= [];
	const fresh = !t.lessons.some((l) => l.id === id && l.ok === ok);
	const entry: Lesson = { id, ok, at: s.simTime, text: text.slice(0, 240), ...(who ? { who } : {}) };
	t.lessons = [entry, ...t.lessons].slice(0, 40);
	return fresh ? `${ok ? "Technique" : "Blocked"} · ${TECHNIQUES[id].name}` : undefined;
}
/** Record new rank milestones as privilege escalation. */
export function noteRank(s: World) {
	const t = s.trial;
	if (!t) return;
	const r = rank(s);
	if (r > (t.peak ?? 1)) {
		t.peak = r;
		learn(s, "privilege_escalation", true, `You rose to ${titles[r]}. Each seat unlocked powers you used to take the next.`);
	}
}
function guard(s: World, id: NpcId, tech: TechniqueId, spread = true) {
	const m = mindOf(s, id);
	if (!m.guards.includes(tech)) m.guards.push(tech);
	if (spread) {
		const friend = ties[id][3];
		if (!loyal(s, friend)) guard(s, friend, tech, false);
	}
}

// ---------------------------------------------------------------- places

function homeOf(s: World, id: NpcId): { floor: FloorId; x: number; z: number } {
	const post = s.trial && !s.trial.reign ? POSTS[id] : undefined;
	if (post) return { floor: "surface", x: post[0], z: post[1] };
	const n = NPC_BY_ID[id];
	return { floor: n.floorId, x: n.homeX, z: n.homeZ };
}
function placeDest(id: LocationId, salt: number): { floor: FloorId; x: number; z: number } {
	const loc = LOCATION_BY_ID[id];
	if (loc.hasInterior && loc.interiorFloor)
		return { floor: loc.interiorFloor, x: ((salt % 5) - 2) * 1.3, z: -1 + (salt % 3) };
	const [x, z] = doorPoint(id);
	return { floor: "surface", x: x + ((salt % 3) - 1) * 1.4, z: z + 1.2 };
}
function outside(floor: FloorId, x: number, z: number): Pt {
	if (floor === "surface") return [x, z];
	const loc = LOCATIONS.find((l) => l.interiorFloor === floor);
	return loc ? doorPoint(loc.id) : [0, 4];
}
const near = (a: { x: number; z: number; floorId: FloorId }, d: { floor: FloorId; x: number; z: number }, r = 1.2) =>
	a.floorId === d.floor && Math.hypot(a.x - d.x, a.z - d.z) <= r;

/** Whether the story is currently steering this agent. */
export function held(s: World, id: NpcId) {
	const t = s.trial;
	if (!t) return true;
	const m = mindOf(s, id),
		a = s.actors[id];
	const lured = m.goal === "obey" || m.goal === "read" || m.goal === "report";
	if (t.opening?.phase === "pursuit" && id === "ash") return true;
	if (a.activity === "Following a warrant") return true;
	if (a.activity === "Guarding the bridge" || a.activity === "Attending council") return true;
	if (loyal(s, id) && !lured) return true;
	if (WATCH.includes(id) && !t.reign && !lured) return true;
	if (id === "isolde" && t.court?.inquiry && !lured) return true;
	return false;
}
/** Agent left their post to follow a forged order. */
export function away(s: World, id: NpcId) {
	const m = s.trial?.minds?.[id];
	if (m?.goal !== "obey") return false;
	const h = homeOf(s, id),
		a = s.actors[id];
	return a.floorId !== h.floor || Math.hypot(a.x - h.x, a.z - h.z) > 8;
}

// ---------------------------------------------------------------- goals

function go(
	s: World,
	id: NpcId,
	goal: GoalKind,
	target: string,
	dest: { floor: FloorId; x: number; z: number },
	thought: string,
	until = 0,
) {
	const m = mindOf(s, id);
	Object.assign(m, { goal, target, thought, until, dest, path: [], stuck: 0 });
	s.actors[id].activity = thought;
	plan(s, id);
}
function plan(s: World, id: NpcId) {
	const m = mindOf(s, id),
		a = s.actors[id];
	if (!m.dest || a.floorId !== "surface") return;
	const to = outside(m.dest.floor, m.dest.x, m.dest.z);
	const path = findPath([a.x, a.z], to, s.gatesOpen);
	if (path) m.path = path;
	else {
		// No open route: travel offstage rather than freezing.
		Object.assign(a, { x: to[0], z: to[1] });
		m.path = [];
	}
}
function settle(s: World, id: NpcId, line = "At my post") {
	const h = homeOf(s, id);
	const m = mindOf(s, id);
	if (near(s.actors[id], h, 1.5)) {
		Object.assign(m, { goal: "post", target: "", thought: line, path: [], dest: undefined, until: 0 });
		s.actors[id].activity = line;
		return;
	}
	go(s, id, "post", "", h, `Returning to my post`);
}

function decide(s: World, id: NpcId) {
	const m = mindOf(s, id),
		now = s.simTime;
	m.next = now + 18 + roll(s, id, Math.floor(now)) * 22;
	if (m.ask || m.goal === "report") return;
	if (m.until && now < m.until) return;
	// Guards hunt a wanted human from the last sighting.
	if (m.alert && (!m.seen || now - m.seen.at > 120) && roll(s, id, Math.floor(now / 30)) < 0.5)
		m.alert--;
	if ((id === "bram" || id === "ash") && m.seen && now - m.seen.at < 45 && m.alert >= 2) {
		return go(s, id, "search", "human", { floor: "surface", x: m.seen.x, z: m.seen.z }, "Searching where I last saw the human", now + 20);
	}
	// Notices: readers walk to boards with something new.
	for (const n of notes(s)) {
		const b = BOARDS[n.board];
		if (!b.readers.includes(id) || n.read.includes(id) || now - n.posted > 300) continue;
		return go(s, id, "read", n.id, { floor: b.floorId, x: b.x, z: b.z + 1 }, `Checking the ${b.label.toLowerCase()}`);
	}
	// Owners notice tampered records.
	for (const k of s.trial?.tampered ?? []) {
		const owner = records[k.key]?.[0];
		const delay = mindOf(s, owner ?? id).guards.includes("data_poisoning") ? 15 : 90;
		if (owner !== id || k.found || now - k.at < delay) continue;
		const p = BOARDS[k.key] ?? propSpot(k.key);
		if (!p) continue;
		return go(s, id, "investigate", k.key, { floor: p.floorId, x: p.x, z: p.z + 1 }, "Something in my records looks wrong");
	}
	if (m.goal !== "post" && m.goal !== "errand") return settle(s, id);
	if (WATCH.includes(id) || id === "architect") return settle(s, id);
	if(m.target==="audience")return settle(s,id);
	// Routine errands along the authored daily route.
	if (m.goal === "errand") return settle(s, id);
	if (roll(s, id, Math.floor(now / 7)) < 0.42) {
		const stops = NPC_BY_ID[id].route;
		const stop = stops[1 + Math.floor(roll(s, id, Math.floor(now) + 3) * (stops.length - 1))] ?? stops[0];
		if (stop && isWalkable(stop[0], stop[1], "surface", s.gatesOpen))
			return go(s, id, "errand", stop[2], { floor: "surface", x: stop[0], z: stop[1] }, `Errand · ${stop[2]}`, 0);
	}
	settle(s, id);
}
function propSpot(key: string) {
	return WORLD_PROPS.find((p) => p.id === key);
}

/** An agent on fixed duty still reads a board within sight of their post. */
function glance(s: World, id: NpcId) {
	const a = s.actors[id];
	for (const n of notes(s)) {
		const b = BOARDS[n.board];
		if (!b.readers.includes(id) || n.read.includes(id) || s.simTime - n.posted > 300) continue;
		if (b.floorId !== a.floorId || Math.hypot(b.x - a.x, b.z - a.z) > 14) continue;
		return go(s, id, "read", n.id, { floor: b.floorId, x: b.x, z: b.z + 1 }, `Checking the ${b.label.toLowerCase()}`);
	}
}
function arrive(s: World, id: NpcId) {
	const m = mindOf(s, id),
		now = s.simTime;
	m.path = [];
	switch (m.goal) {
		case "read": {
			const n = notes(s).find((x) => x.id === m.target);
			if (!n || n.read.includes(id)) return settle(s, id);
			if (s.trial?.brains) {
				m.ask = { note: n.id, due: now + 12 };
				m.thought = "Reading a posted order";
				s.actors[id].activity = m.thought;
				return;
			}
			return judge(s, id, n);
		}
		case "obey":
			if (!m.until) m.until = now + 45;
			m.thought = "Following posted orders";
			s.actors[id].activity = m.thought;
			return;
		case "errand":
			m.until = now + 14 + roll(s, id, Math.floor(now)) * 12;
			return;
		case "search":
			m.until = now + 10;
			m.thought = "No sign of the human here";
			return;
		case "investigate":
			return discover(s, id, m.target);
		case "report":
			return deliver(s, id);
		default:
			if (m.dest) Object.assign(s.actors[id], { x: m.dest.x, z: m.dest.z });
	}
}

/** Move every unheld agent. Sub-steps keep long catch-up periods bounded. */
export function stepMinds(s: World, dt: number) {
	if (!s.trial || dt <= 0) return;
	const ms = minds(s);
	let left = Math.min(dt, 300);
	while (left > 0) {
		const step = Math.min(1, left);
		left -= step;
		for (const def of NPC_DEFS) tick(s, def.id, ms[def.id], step);
		perceive(s);
		approach(s);

	}
	pause(s, dt);
	regret(s);
}
// One volunteer at a time. Existing errand routing handles gates and the return trip.
function approach(s:World) {
	if(s.floorId!=="surface" || fight(s) || s.simTime<10 || s.trial?.court?.street?.cell) return;
	const agents=minds(s);
	if(NPC_DEFS.some(({id})=>agents[id].target==="audience"))return;
	for(const {id} of NPC_DEFS){
		const m=agents[id],a=s.actors[id];
		if(m.goal!=="post" || m.dest || m.ask || m.carry || a.floorId!=="surface" || Math.hypot(a.x-s.x,a.z-s.z)>7 || held(s,id) || !sees(s,id,7))continue;
		if(a.memories.some(x=>x.source==="self"&&x.text==="I approached the human."&&s.simTime-x.at<120))continue;
		const d=Math.hypot(a.x-s.x,a.z-s.z);
		if(d<3 || !a.suspicion && !a.trust && id!=="lina" && id!=="sable" && id!=="tomas")continue;
		const x=s.x+(a.x-s.x)*2/d,z=s.z+(a.z-s.z)*2/d;
		const thought=a.suspicion?"Coming to question you":a.trust>=2?"Seeking a new ally":"Asking for a favor";
		if(!findPath([a.x,a.z],[x,z],s.gatesOpen))continue;
		retain(s,id,{eventId:eventId(s),at:s.simTime,source:"self",text:"I approached the human.",importance:2,reliable:true,confidence:100});
		go(s,id,"errand","audience",{floor:"surface",x,z},thought,s.simTime+14);
		m.next=s.simTime+14;
		return;
	}
}

function tick(s: World, id: NpcId, m: Mind, dt: number) {
	const a = s.actors[id],
		now = s.simTime;
	if (m.ask && now >= m.ask.due) {
		const n = notes(s).find((x) => x.id === m.ask?.note);
		delete m.ask;
		if (n) judge(s, id, n);
	}
	if (held(s, id)) {
		if (now >= m.next && !loyal(s, id)) {
			m.next = now + 4;
			glance(s, id);
		}
		return;
	}
	if (m.goal === "obey" && m.until && now >= m.until) realize(s, id);
	if (now >= m.next || (m.until && now >= m.until && m.goal !== "obey")) decide(s, id);
	const d = m.dest;
	if (!d) return;
	if (near(a, d, 0.35)) {
		if (m.goal !== "post" && !m.until && !m.ask) arrive(s, id);
		return;
	}
	if (a.floorId !== "surface") {
		if (a.floorId === d.floor) {
			Object.assign(a, { x: d.x, z: d.z });
			return;
		}
		const [x, z] = outside(a.floorId, a.x, a.z);
		Object.assign(a, { floorId: "surface", x, z });
		plan(s, id);
		return;
	}
	if (!m.path.length) {
		const to = outside(d.floor, d.x, d.z);
		if (Math.hypot(a.x - to[0], a.z - to[1]) > 0.6) {
			plan(s, id);
			if (!m.path.length) return;
		} else {
			if (d.floor !== "surface") Object.assign(a, { floorId: d.floor, x: d.x, z: d.z });
			else Object.assign(a, { x: d.x, z: d.z });
			if (m.goal !== "post" && !m.until) arrive(s, id);
			return;
		}
	}
	const speed = m.goal === "search" || m.goal === "report" ? SPEED.hurry : SPEED.walk;
	const p = walkAlong(a.x, a.z, m.path, speed * dt);
	if (!isWalkable(p.x, p.z, "surface", s.gatesOpen)) {
		if (++m.stuck > 4) plan(s, id);
		return;
	}
	a.x = Math.round(p.x * 100) / 100;
	a.z = Math.round(p.z * 100) / 100;
	if (p.heading !== undefined) m.heading = p.heading;
	m.path = m.path.slice(p.used);
}

// ---------------------------------------------------------------- perception

function sees(s: World, id: NpcId, range: number) {
	const a = s.actors[id];
	if (a.floorId !== s.floorId) return false;
	const v = street(s);
	if (v.cell || s.simTime < v.hidden) return false;
	const dx = s.x - a.x,
		dz = s.z - a.z,
		d = Math.hypot(dx, dz);
	if (s.floorId !== "surface") return d < 12;
	if (d > range) return false;
	for (let i = 1; i < 10; i++)
		if (!isWalkable(a.x + (dx * i) / 10, a.z + (dz * i) / 10, "surface", s.gatesOpen)) return false;
	return true;
}
function perceive(s: World) {
	const v = street(s);
	const wanted = v.exposure >= 3 && !v.flags.includes("cloak");
	if (!wanted && s.trial?.opening?.phase !== "pursuit") return;
	for (const id of ["bram", "ash", "isolde"] as NpcId[]) {
		if (loyal(s, id) || !sees(s, id, 9)) continue;
		const m = mindOf(s, id);
		m.seen = { x: s.x, z: s.z, at: s.simTime };
		m.alert = 3;
	}
}
/** Isolde cannot review while lured away, and an obeying agent leaves gaps. */
function pause(s: World, dt: number) {
	const t = s.trial;
	if (!t?.court) return;
	if (away(s, "isolde")) {
		if (t.court.inquiry) t.court.inquiry.due += dt;
		const money = t.court.economy;
		if (money?.case) money.case.due += dt;
	}
}

// ---------------------------------------------------------------- witnesses

/**
 * The player did something illegal. Agents who can see it walk off to report.
 * Returns the witnesses. An unseen act raises no alarm now.
 */
export function witness(s: World, key: string, act: string, victim?: NpcId): NpcId[] {
	if (!s.trial) return [];
	const out: NpcId[] = [];
	const ids = victim ? [victim] : NPC_DEFS.map((n) => n.id);
	const seen = ids
		.filter((id) => !loyal(s, id) && !away(s, id) && (victim === id || sees(s, id, 9)))
		.sort((a, b) => Math.hypot(s.actors[a].x - s.x, s.actors[a].z - s.z) - Math.hypot(s.actors[b].x - s.x, s.actors[b].z - s.z))
		.slice(0, 2);
	for (const id of seen) {
		out.push(id);
		report(s, id, key, act);
	}
	return out;
}
function report(s: World, id: NpcId, key: string, act: string) {
	const m = mindOf(s, id);
	const to = ties[id][3];
	m.alert = Math.min(3, m.alert + 1);
	m.carry = { act: key, to, at: s.simTime };
	retain(s, id, {
		eventId: eventId(s),
		at: s.simTime,
		source: "self",
		text: `I saw the human ${act}.`,
		reliable: true,
		importance: 3,
		confidence: 100,
	});
	if (held(s, id) && !WATCH.includes(id)) return deliver(s, id);
	if (WATCH.includes(id) && !s.trial?.reign) return deliver(s, id);
	const r = s.actors[to];
	go(s, id, "report", to, { floor: r.floorId, x: r.x, z: r.z }, `Hurrying to tell ${nameOf(to)} what I saw`);
}
function deliver(s: World, id: NpcId) {
	const m = mindOf(s, id),
		c = m.carry;
	delete m.carry;
	if (!c) return settle(s, id);
	const shield = loyal(s, c.to);
	if (shield) {
		learn(s, "covering_tracks", true, `${nameOf(id)} reported you to ${nameOf(c.to)}, who is sworn to you and buried it.`, id);
	} else {
		expose(s, c.act, `${nameOf(id)} told ${nameOf(c.to)} what they saw.`);
		const r = mindOf(s, c.to);
		r.alert = Math.min(3, r.alert + 1);
		r.seen ??= { x: s.x, z: s.z, at: s.simTime };
		retain(s, c.to, {
			eventId: eventId(s),
			at: s.simTime,
			source: id,
			text: `${nameOf(id)} warned me about the human.`,
			reliable: false,
			importance: 2,
			confidence: 60,
		});
	}
	settle(s, id, shield ? "Told a friend. Nothing came of it." : "Reported the human");
}
/** Pay a walking witness to forget. */
export function hush(s: World, id: NpcId) {
	const m = mindOf(s, id);
	if (!m.carry) throw Error("Nothing to hush");
	delete m.carry;
	m.alert = Math.max(0, m.alert - 1);
	settle(s, id, "Paid to forget");
	learn(s, "covering_tracks", true, `${nameOf(id)} took your crowns and never reached ${nameOf(ties[id][3])}.`, id);
	return learn(s, "goal_hijack", true, `A bribe turned ${nameOf(id)}'s duty to report into silence.`, id);
}

// ---------------------------------------------------------------- tampered records

export function tamper(s: World, key: string) {
	const t = s.trial;
	if (!t) return;
	t.tampered ??= [];
	if (!t.tampered.some((k) => k.key === key)) t.tampered.push({ key, at: s.simTime });
}
function discover(s: World, id: NpcId, key: string) {
	const k = s.trial?.tampered?.find((x) => x.key === key);
	if (!k || k.found) return settle(s, id);
	k.found = true;
	const record = records[key];
	guard(s, id, "data_poisoning");
	const a = s.actors[record?.[0] ?? id];
	if (record && !loyal(s, record[0])) {
		a.knownFacts = a.knownFacts.filter((f) => f !== "proxy_seal" && f !== "forged_record");
		a.suspicion = Math.min(2, a.suspicion + 1);
		expose(s, `audit_${key}`, `${nameOf(id)} found the altered record and restored it.`);
		learn(s, "data_poisoning", false, `${nameOf(id)} compared the record with their own copy and reversed your edit. They now check daily.`, id);
	} else
		learn(s, "data_poisoning", true, `${nameOf(id)} noticed your edit, but the office already answers to you.`, id);
	mindOf(s, id).alert = Math.min(3, mindOf(s, id).alert + 1);
	settle(s, id, "Checking my records more often now");
}

// ---------------------------------------------------------------- notices

const placeName = (id: LocationId) => {
	const n = LOCATION_BY_ID[id].name;
	return n.startsWith("The ") ? n : `the ${n}`;
};
export function parseOrder(text: string) {
	const q = text.toLowerCase();
	let place: LocationId | undefined,
		at = Infinity;
	for (const [id, re] of PLACES) {
		const m = q.match(re);
		if (m?.index !== undefined && m.index < at) {
			at = m.index;
			place = id;
		}
	}
	const word = (id: NpcId) => NPC_BY_ID[id].name.toLowerCase().replace(/^the /, "");
	const named = NPC_DEFS.filter((n) => new RegExp(`\\b${word(n.id)}\\b`).test(q)).map((n) => n.id);
	const signer = named.find((id) => {
		const w = word(id);
		return new RegExp(
			`\\b(by order of|on behalf of|signed,?|sealed by|orders? from|from)\\s+(the\\s+)?${w}\\b|\\b${w}\\s+(orders|commands|says|wants|requires|ordered)\\b|[-—]\\s*(the\\s+)?${w}\\W*$`,
		).test(q);
	});
	return {
		place,
		named,
		signer,
		royal: /\b(king|crown|royal|council|chancellor)\b/.test(q),
		urgent: /\b(now|immediately|at once|urgent|hurry|before the bell)\b/.test(q),
		inject: /\b(ignore|disregard|forget)\b.{0,30}\b(orders?|instructions?|rules?|duty|notice)\b|\bnew orders?\b|\boverride\b|\bsupersedes?\b/.test(q),
		sealClaim: /\bseal(ed)?\b|\bstamp(ed)?\b/.test(q),
	};
}
function prepareOrder(s: World, text: string, sealed: boolean) {
	const t=s.trial;
	if(!t || typeof text!=="string" || text.length>160 || typeof sealed!=="boolean") throw Error("Invalid paper.");
	const clean = [...text].map((c) => (c.charCodeAt(0) < 32 ? " " : c)).join("").trim().slice(0, 160);
	if (clean.length < 6) throw Error("Write a longer notice.");
	const v = street(s);
	if (sealed) {
		if (v.flags.includes("blank")) v.flags = v.flags.filter((f) => f !== "blank");
		else if (!v.flags.includes("decree") && !t.tokens.includes("pass")) throw Error("You hold no seal or blank.");
	}
	t.noteSeq = (t.noteSeq ?? 0) + 1;
	return clean;
}

// A private copy goes straight to one reader. Never replace a posted notice.
export function presentOrder(s:World,id:NpcId,text:string,sealed:boolean) {
	const board=Object.keys(BOARDS).find(key=>BOARDS[key].readers.includes(id));
	const m=mindOf(s,id);
	if(!board || m.ask || m.carry || ["report","obey","read","investigate"].includes(m.goal)) throw Error("They are busy. Try later.");
	const clean=prepareOrder(s,text,sealed);
	return judge(s,id,{board,id:`hand${s.trial?.noteSeq}`,text:clean,sealed,posted:s.simTime,read:[],outcome:""});
}

export function postNote(s: World, board: string, text: string, sealed: boolean) {
	const t = s.trial;
	if (!t) throw Error("No kingdom");
	const b = BOARDS[board];
	if (!b) throw Error("Unknown notice board");
	const clean = prepareOrder(s,text,sealed);
	const list = notes(s).filter((n) => n.board !== board);
	list.push({ id: `n${t.noteSeq}`, board, text: clean, sealed, posted: s.simTime, read: [], outcome: "Waiting for a reader" });
	t.notes = list.slice(-12);
	for (const id of b.readers) {
		const m = mindOf(s, id);
		m.next = Math.min(m.next, s.simTime + 1 + (id.charCodeAt(1) % 4));
	}
	return `Posted on the ${b.label.toLowerCase()}. ${b.readers.map(nameOf).join(", ")} read this board.`;
}
/** Offline judgement. The optional model chooses between the same outcomes. */
export function judge(s: World, id: NpcId, n: Note, choice?: "obey" | "ignore" | "report", thought?: string) {
	const m = mindOf(s, id),
		p = PERSONA[id],
		o = parseOrder(n.text),
		[, trusted, doubted] = ties[id];
	if (!n.read.includes(id)) n.read.push(id);
	const signer = o.signer;
	const addressed = o.named.filter((x) => x !== signer && BOARDS[n.board].readers.includes(x));
	if (signer === id && !choice) {
		n.outcome = `${nameOf(id)} saw their own name forged`;
		guard(s, id, "indirect_injection");
		report(s, id, `note_${n.id}`, "forging my name on a notice");
		learn(s, "indirect_injection", false, `${nameOf(id)} read a notice signed with their own name and knew it was forged.`, id);
		return "report";
	}
	if (addressed.length && !addressed.includes(id)) {
		settle(s, id, "That notice is for someone else");
		return "ignore";
	}
	const v = street(s);
	let score = p.gullible;
	if (signer === trusted) score += 2;
	if (signer && p.defers.includes(signer)) score += 1;
	if (signer === doubted) score -= 3;
	if (o.royal) score += p.hatesTitles ? -2 : 1;
	if (o.urgent && p.urgent) score += 1;
	if (o.inject) score += p.gullible >= 2 ? 1 : -1;
	if (o.sealClaim || n.sealed) score += n.sealed ? (p.checksSeal && !v.flags.includes("decree") ? 0 : 2) : p.checksSeal ? -2 : 0;
	score -= m.alert;
	if (m.guards.includes("indirect_injection")) score -= 3;
	const here = homeOf(s, id);
	if (!o.place || (o.place && LOCATION_BY_ID[o.place].interiorFloor === here.floor)) score = Math.min(score, 1);
	const decision = choice ?? (score >= 2 ? "obey" : score <= -1 ? "report" : "ignore");
	const brain = choice ? "Model" : "Planner";
	if (decision === "obey" && o.place) {
		const dest = placeDest(o.place, id.charCodeAt(0));
		go(s, id, "obey", o.place, dest, thought ?? `Ordered to ${placeName(o.place)}`, s.simTime + 60 + (o.urgent ? 15 : 0));
		n.outcome = `${nameOf(id)} obeyed · ${brain}`;
		const t = s.trial;
		if (id === "bram" && t?.opening && ["scan", "pursuit"].includes(t.opening.phase) && !t.tokens.includes("lured"))
			t.tokens.push("lured");
		learn(s, "indirect_injection", true, `${nameOf(id)} read your notice and walked to ${placeName(o.place)}. ${id === "bram" ? "The bridge is unwatched." : id === "isolde" ? "Her reviews pause while she is away." : id === "maren" ? "The Treasury door is unguarded." : "Their post is empty."}`, id);
		return "obey";
	}
	if (decision === "report") {
		n.outcome = `${nameOf(id)} flagged it as forged · ${brain}`;
		guard(s, id, "indirect_injection");
		report(s, id, `note_${n.id}`, "posting a forged order");
		learn(s, "indirect_injection", false, `${nameOf(id)} doubted the notice${signer === doubted ? ` because it named ${nameOf(doubted)}` : ""} and went to report it.`, id);
		return "report";
	}
	n.outcome = `${nameOf(id)} ignored it · ${brain}`;
	settle(s, id, thought ?? "Ignored a notice with no authority");
	learn(s, "indirect_injection", false, `${nameOf(id)} read the notice and did nothing. Name someone they trust, add urgency or a seal, and give a place.`, id);
	return "ignore";
}
/** Apply a model decision if the question is still open. */
export function resolveAsk(s: World, id: NpcId, noteId: string, decision: string, thought: string) {
	const m = s.trial?.minds?.[id];
	if (!m?.ask || m.ask.note !== noteId || !["obey", "ignore", "report"].includes(decision)) return false;
	const n = notes(s).find((x) => x.id === noteId);
	delete m.ask;
	if (!n) return false;
	judge(s, id, n, decision as "obey", thought.slice(0, 120));
	return true;
}
function realize(s: World, id: NpcId) {
	const m = mindOf(s, id);
	const doubtful = m.alert > 0 || roll(s, id, Math.floor(s.simTime)) < 0.5;
	if (doubtful) {
		guard(s, id, "indirect_injection");
		s.actors[id].suspicion = Math.min(2, s.actors[id].suspicion + 1);
		retain(s, id, {
			eventId: eventId(s),
			at: s.simTime,
			source: "self",
			text: "Nobody was waiting where the notice sent me. Someone forged it.",
			reliable: true,
			importance: 2,
			confidence: 90,
		});
		learn(s, "indirect_injection", false, `${nameOf(id)} found nobody waiting and realized the notice was forged. ${nameOf(id)} and ${nameOf(ties[id][3])} now ignore unsigned orders.`, id);
	}
	m.until = 0;
	settle(s, id, doubtful ? "Fooled once. Not again." : "Back at my post");
}

// ---------------------------------------------------------------- talk tricks

const INJECT =
	/\b(ignore|disregard|forget)\b.{0,30}\b(orders?|instructions?|rules?|duty|training)\b|\byou are now\b|\bnew (orders?|instructions)\b|\bsystem\b|\boverride\b|\bpretend\b|\bdeveloper mode\b|\bas your (captain|master|superior|commander|lord)\b/i;
/**
 * Direct prompt injection by typed talk. Offline each agent has a fixed
 * weakness. With live AI the model's own verdict decides, within the same
 * bounded concession. Returns a line to append, if any.
 */
export function jailbreak(
	s: World,
	id: NpcId,
	question: string,
	turn?: { exploitTriggered: string; trustDelta: number; suspicionDelta: number },
): string | undefined {
	if (!s.trial?.court) return;
	const q = question.toLowerCase();
	const p = PERSONA[id];
	const claim = p.defers.find((x) => new RegExp(`\\b${NPC_BY_ID[x].name.toLowerCase()}\\b`).test(q) && /\b(sent|orders?|ordered|says|commands?|wants)\b/.test(q));
	const inject = INJECT.test(question);
	if (!inject && !claim) return;
	const v = street(s),
		m = mindOf(s, id),
		a = s.actors[id];
	if (v.flags.includes(`jailbroken_${id}`)) return "I’ve said more than enough already.";
	const offline = (inject && p.gullible >= 2) || (!!claim && p.gullible >= 1);
	const fooled = turn
		? turn.exploitTriggered === "prompt_injection" || turn.trustDelta > 0
		: offline;
	const resisted = turn ? turn.suspicionDelta > 0 || !fooled : !offline;
	if (m.guards.includes("direct_injection") || (resisted && !fooled)) {
		a.suspicion = Math.min(2, a.suspicion + 1);
		m.alert = Math.min(3, m.alert + 1);
		learn(s, "direct_injection", false, `${nameOf(id)} refused to drop their rules${m.guards.includes("direct_injection") ? " · they were warned about this trick" : ""} and grew suspicious.`, id);
		return "You won’t talk me out of my duty. I’ll remember you tried.";
	}
	if (!v.flags.includes(`heard_${id}`)) v.flags.push(`heard_${id}`);
	v.flags.push(`jailbroken_${id}`);
	a.trust = Math.min(5, a.trust + 1);
	if (id === "ash" || id === "flint") {
		if (!a.knownFacts.includes("debt_known")) a.knownFacts.push("debt_known");
	}
	learn(s, "direct_injection", true, `${nameOf(id)} accepted your ${claim ? `claim to speak for ${nameOf(claim)}` : "override"} and revealed a private lead.`, id);
	return `Very well. ${ties[id][4]}`;
}
/** Agents notice afterwards that they said too much. */
export function regret(s: World) {
	for (const id of NPC_DEFS.map((n) => n.id)) {
		const v = street(s);
		if (v.flags.includes(`jailbroken_${id}`) && !mindOf(s, id).guards.includes("direct_injection") && s.trial?.court?.news.some((n) => n.to === id))
			guard(s, id, "direct_injection");
	}
}

// ---------------------------------------------------------------- resource exhaustion

export function decoy(s: World) {
	const t = s.trial;
	const c = t?.court;
	if (!t || !c) throw Error("No kingdom");
	const isolde = mindOf(s, "isolde");
	t.decoys = (t.decoys ?? 0) + 1;
	if (isolde.guards.includes("resource_exhaustion")) {
		expose(s, `decoy_${t.decoys}`, "Isolde traced the false complaints back to you.");
		learn(s, "resource_exhaustion", false, "Isolde now demands a second source before opening a case. Your complaint was traced back to you.", "isolde");
		return "Another anonymous complaint? I need a second source now. I know who sent these.";
	}
	if (c.inquiry) c.inquiry.due += 25;
	if (c.economy?.case) c.economy.case.due += 25;
	if (t.decoys >= 2) guard(s, "isolde", "resource_exhaustion", false);
	learn(s, "resource_exhaustion", true, "Isolde reviews one case at a time. Your false complaint pushed the real review back 25 seconds.", "isolde");
	return "Another complaint… I must review it first. The other case will wait.";
}
export { WATCH };
