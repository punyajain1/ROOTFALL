import {specialists,positionAt} from "./rf_specialists.ts";
import {records} from "./rf_dominion.ts";
// Shared movement, swept whole-step collision, height & proximity target checks.
// Identical on client prediction and server authority.

import {
	FIND_DEFS,
	ENCOUNTER_DEFS,
	NPC_DEFS,
	type FindDef,
	type EncounterDef,
} from "./rf_catalog.ts";
import {
	doorAt,LOCATIONS,BRIDGES,riverCenterZ,
	heightAt,
	isWalkable,
	type LocationDef,
} from "./rf_world_map.ts";
import type { FloorId, NpcId, WorldSlotV2 } from "./rf_types.ts";

export const MAX_STEP_LEN = 0.55;
export const WALK_SPEED = 5.4;
export const SPRINT_SPEED = 9.0;

/** Whole-step swept movement so diagonal steps cannot tunnel corners, water, or walls. */
export function movePlayerV2(
	s: Pick<WorldSlotV2, "x" | "z" | "y" | "floorId" | "gatesOpen">,
	dx: number,
	dz: number,
): boolean {
	const dist = Math.hypot(dx, dz);
	if (!Number.isFinite(dx) || !Number.isFinite(dz) || dist === 0) return false;
	const substeps = Math.max(1, Math.ceil(dist / 0.22));
	const sx = dx / substeps;
	const sz = dz / substeps;
	let moved = false;
	for (let k = 0; k < substeps; k++) {
		const nx = s.x + sx;
		const nz = s.z + sz;
		const curH = heightAt(s.x, s.z, s.floorId);
		const canStep = (tx: number, tz: number) =>
			isWalkable(tx, tz, s.floorId, s.gatesOpen) &&
			Math.abs(heightAt(tx, tz, s.floorId) - curH) <= 1.25;
		if (canStep(nx, nz)) {
			s.x = nx;
			s.z = nz;
			moved = true;
		} else if (canStep(nx, s.z)) {
			s.x = nx;
			moved = true;
		} else if (canStep(s.x, nz)) {
			s.z = nz;
			moved = true;
		}
	}
	if (moved) {
		s.x = Math.round(s.x * 1000) / 1000;
		s.z = Math.round(s.z * 1000) / 1000;
		s.y = heightAt(s.x, s.z, s.floorId);
	}
	return moved;
}

export type InteractiveTarget =
	| { kind: "npc"; id: NpcId; label: string; dist: number }
	| { kind: "door"; loc: LocationDef; label: string; dist: number }
	| { kind: "prop"; person?:{x:number;z:number}; id: string; label: string; dist: number }
	| { kind: "find"; find: FindDef; label: string; dist: number }
	| { kind: "encounter"; enc: EncounterDef; label: string; dist: number };

import {freightStops,commissions,type Contract} from "./rf_court.ts";
export const WORLD_PROPS: readonly {
	id: string;
	floorId: FloorId;
	x: number;
	z: number;
	label: string;
	radius: number;
}[] = [
	{
	id:"grain_axle",floorId:"int_farmstead",x:-3,z:1,label:"Check cart axle",radius:2},
 {id:"grain_load",floorId:"int_farmstead",x:3,z:1,label:"Load grain",radius:2},
 {id:"grain_check",floorId:"surface",x:25,z:45,label:"Inspect road seal",radius:2.6},
 {id: "camp_cups",
		floorId: "surface",
		x: 0.4,
		z: 55.2,
		label: "Inspect warm camp cups",
		radius: 3.1,
	},
	{
		id: "abandoned_cup",
		floorId: "int_abandoned_house",
		x: -1.4,
		z: -1.2,
		label: "Inspect cup & maker’s mark",
		radius: 2.9,
	},
	{
		id: "abandoned_ext_mark",
		floorId: "surface",
		x: -16,
		z: 49.8,
		label: "Inspect shutter & door mark",
		radius: 3.2,
	},
	{
		id: "market_board",
		floorId: "surface",
		x: 4.8,
		z: 6.5,
		label: "Read notice board",
		radius: 2.8,
	},
	{
		id: "archive_register",
		floorId: "int_library",
		x: 0.2,
		z: -3.2,
		label: "Inspect dated arrival register",
		radius: 2.8,
	},
	{
		id: "archive_blueprints",
		floorId: "int_library",
		x: -4.2,
		z: -2.0,
		label: "Examine oldest tower plans",
		radius: 2.8,
	},
	{
		id: "workshop_press",
		floorId: "int_workshop",
		x: 0.4,
		z: -3.0,
		label: "Inspect workshop press & slip",
		radius: 2.9,
	},
	{
		id: "memory_lanterns",
		floorId: "int_memory_house",
		x: -2.8,
		z: -2.8,
		label: "Listen to echo lanterns",
		radius: 2.9,
	},
	{
		id: "tower_door_mark",
		floorId: "surface",
		x: 0,
		z: -22.2,
		label: "Inspect Clock Tower door mark",
		radius: 3.2,
	},
	{
		id: "tower_mechanism",
		floorId: "int_clock_tower",
		x: -2.8,
		z: -2.8,
		label: "Inspect great clock wheel",
		radius: 3.1,
	},
	{
		id: "tower_record",
		floorId: "int_clock_tower",
		x: 3.0,
		z: -2.6,
		label: "Inspect hidden tower schedule",
		radius: 3.1,
	},
	{
		id: "observatory_log",
		floorId: "int_ruined_observatory",
		x: 2.2,
		z: -2.0,
		label: "Inspect observation schedule",
		radius: 3.0,
	},
	{
		id: "hermit_note",
		floorId: "int_hermit_cottage",
		x: 2.1,
		z: -1.8,
		label: "Inspect woodland map note",
		radius: 2.8,
	},
	{
		id: "farm_ledger",
		floorId: "int_farmstead",
		x: 0,
		z: -2.2,
		label: "Inspect farmstead harvest tally",
		radius: 2.8,
	},
	{
		id: "guard_log",
		floorId: "int_guard_station",
		x: -3.2,
		z: -2.2,
		label: "Inspect guard watch register",
		radius: 2.8,
	},
	{
		id: "guild_roll",
		floorId: "int_guild",
		x: -3.2,
		z: -2.0,
		label: "Inspect courier dispatch roll",
		radius: 2.8,
	},
	{
		id: "hall_charter",
		floorId: "int_town_hall",
		x: 3.2,
		z: -2.2,
		label: "Inspect town charter",
		radius: 2.8,
	},
];

export function jobPoint(s:WorldSlotV2,a:Contract,floor:FloorId=s.floorId){
 const id=a.freight?freightStops[a.freight.stage][0]:commissions[a.key].steps[a.step][0];
 const helper=specialists.find(p=>p.id===id);
 const point=id==="vex"?{...s.actors.vex,label:"Vex"}:helper?{...positionAt(helper,s.clockHour,s.trial?.court?.economy),floorId:"surface" as const,label:helper.name}:WORLD_PROPS.find(p=>p.id===id);
 if(!point)return;
 if(point.floorId===floor)return point;
 if(floor!=="surface")return {x:0,z:5,label:"Exit"};
 const door=LOCATIONS.find(p=>p.interiorFloor===point.floorId);
 if(door)return {x:door.x,z:door.z+.9,label:door.name};
}
// Keep the atlas on the destination. In play, point to a usable crossing first.
export function nextJobPoint(s:WorldSlotV2,a:Contract){
 const goal=jobPoint(s,a);
 if(!goal||s.floorId!=="surface")return goal;
 const far=goal.z-riverCenterZ(goal.x),here=s.z-riverCenterZ(s.x);
 if(Math.abs(far)<3||Math.sign(far)*here>=2.7)return goal;
 let cost=Infinity,route=goal;
 for(const bridge of BRIDGES){
 if(bridge.gateId&&!s.gatesOpen.includes(bridge.gateId))continue;
 const x=bridge.x,z=riverCenterZ(x);
 const distance=Math.hypot(x-s.x,z-s.z)+Math.hypot(x-goal.x,z-goal.z);
 if(distance>=cost)continue;
 cost=distance;
 const onDeck=Math.abs(s.x-x)<bridge.hw-.35;
 route={x,z:z+Math.sign(far)*(onDeck?4:-4),label:bridge.name};
 }
 return route;
}
export function nearbyInteractions(s: WorldSlotV2): InteractiveTarget[] {
	const candidates: InteractiveTarget[] = [];
 if(s.floorId==="surface"&&["scan","pursuit"].includes(s.trial?.opening?.phase??"")){
 const dist=Math.hypot(s.x+47,s.z-39);
 if(dist<2.3)candidates.push({kind:"prop",id:"rider_tag",label:"Steal dispatch rider’s tag",dist});
 }
	for (const npc of NPC_DEFS) {
		const a = s.actors[npc.id];
		if (!a || a.floorId !== s.floorId) continue;
		const d = Math.hypot(s.x - a.x, s.z - a.z);
		if (d < 3.0) {
			candidates.push({
				kind: "npc",
				id: npc.id,
				label: `Talk to ${npc.name}`,
				dist: d,
			});
		}
	}
	if(s.trial&&s.floorId==="surface"&&!s.trial.court?.street?.cell){
 for(const p of specialists){
 const person=positionAt(p,s.clockHour,s.trial?.court?.economy);
 const dist=Math.hypot(s.x-person.x,s.z-person.z);
 if(dist<2.7)candidates.push({kind:"prop",id:p.id,person,label:`Talk to ${p.name} · ${p.role}`,dist});
 }
 }
 for (const prop of WORLD_PROPS) {
 const freight=s.trial?.court?.economy?.active?.find(a=>a.freight)?.freight;
 if(prop.id.startsWith("grain_")?(!freight||freightStops[freight.stage][0]!==prop.id):s.trial&&!records[prop.id])continue;
		if (prop.floorId !== s.floorId) continue;
		const d = Math.hypot(s.x - prop.x, s.z - prop.z);
		if (d < prop.radius) {
			candidates.push({ kind: "prop", id: prop.id, label: s.trial&&prop.id==="market_board"?"Read bounty board":prop.label, dist: d });
		}
	}

	if(!s.trial){
 for (const f of FIND_DEFS) {
		if (f.floorId !== s.floorId || s.discoveredFinds.includes(f.id)) continue;
		const d = Math.hypot(s.x - f.x, s.z - f.z);
		if (d < 2.6) {
			candidates.push({
				kind: "find",
				find: f,
				label: `Collect ${f.title}`,
				dist: d,
			});
		}
	}
	if (s.floorId === "surface") {
		for (const enc of ENCOUNTER_DEFS) {
			const es = s.encounters[enc.id];
			if (es && (es.status === "resolved" || es.status === "declined")) continue;
			const d = Math.hypot(s.x - enc.x, s.z - enc.z);
			if (d < 3.4) {
				candidates.push({
					kind: "encounter",
					enc,
					label: enc.title,
					dist: d,
				});
			}
		}
	}
	}
 const door = doorAt(s.x, s.z, s.floorId);
	if (door) {
		const d =
			s.floorId === "surface"
				? Math.hypot(s.x - door.x, s.z - (door.z + 0.9))
				: Math.hypot(s.x, s.z - 4.8);
		candidates.push({
			kind: "door",
			loc: door,
			label:
				s.floorId === "surface"
					? `Enter ${door.name}`
					: `Exit to ${door.name}`,
			dist: d + 0.45,
		});
	}
	candidates.sort((a, b) => a.dist - b.dist);
	return candidates;
}

export function nearestInteractive(s: WorldSlotV2): InteractiveTarget | undefined {
	return nearbyInteractions(s)[0];
}
