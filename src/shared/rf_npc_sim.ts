// Shared deterministic NPC daily schedule & courier route interpolation.
// Authority stays in the simulation; rendering interpolates toward these coordinates.

import { NPC_DEFS } from "./rf_catalog.ts";
import type { NpcId } from "./rf_types.ts";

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
