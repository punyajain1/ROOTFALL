// Shared deterministic NPC daily schedule & courier route interpolation.
// Authority stays in the simulation; rendering interpolates toward these coordinates.

import { NPC_DEFS } from "./rf_catalog.ts";
import type { NpcId, ScheduledTask, WorldSlotV2 } from "./rf_types.ts";

/** Return the scheduled world position & current activity for an NPC at simTime. */
export function scheduledActorPose(
	id: NpcId,
	simTime: number,
): { x: number; z: number; label: string; phase: number } {
	const def = NPC_DEFS.find((n) => n.id === id);
	if (!def) return { x: 0, z: 0, label: "At post", phase: 0 };
	const phaseLen = 60; // seconds per daily phase stop
	const cycle = Math.floor(simTime / phaseLen) % 4;
	const local = (simTime % phaseLen) / phaseLen;
	const a = def.route[cycle];
	const b = def.route[(cycle + 1) % 4];
	// Dwell at station for most of the window, walk cleanly between stops during final 25%.
	const walkT = local < 0.75 ? 0 : (local - 0.75) / 0.25;
	return {
		x: Math.round((a[0] + (b[0] - a[0]) * walkT) * 100) / 100,
		z: Math.round((a[1] + (b[1] - a[1]) * walkT) * 100) / 100,
		label: walkT > 0 ? `Walking to ${b[2]}` : `${def.duties[cycle]} · ${a[2]}`,
		phase: cycle,
	};
}

/** Return the interpolated position of an active courier task for Whisperglass & world rendering. */
export function courierPosition(
	task: ScheduledTask,
	s: WorldSlotV2,
): { x: number; z: number; progress: number } {
	const from = s.actors[task.sender];
	const to = s.actors[task.recipient];
	const fx = from && from.floorId === "surface" ? from.x : 0;
	const fz = from && from.floorId === "surface" ? from.z : 22;
	const tx = to && to.floorId === "surface" ? to.x : -20;
	const tz = to && to.floorId === "surface" ? to.z : -14;
	const span = Math.max(1, task.dueAt - task.createdAt);
	const progress = Math.max(0, Math.min(1, (s.simTime - task.createdAt) / span));
	return {
		x: Math.round((fx + (tx - fx) * progress) * 100) / 100,
		z: Math.round((fz + (tz - fz) * progress) * 100) / 100,
		progress,
	};
}
