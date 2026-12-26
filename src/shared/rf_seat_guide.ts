import { houses, nameOf, clause, quorum } from "./rf_court.ts";
import { offices, missing, sworn } from "./rf_dominion.ts";
import type { NpcId, WorldSlotV2 } from "./rf_types.ts";

export type HouseName = typeof houses[number][0];

export function seatGuide(s: WorldSlotV2, selected?: HouseName) {
	const unfinished = houses.filter(([, chief, operator]) => !sworn(s, chief) || !sworn(s, operator));
	const house = unfinished.find(([name]) => name === selected) ?? unfinished[0];
	if (!house) return;
	const [name, chief, operator] = house;
	const member = sworn(s, operator) ? chief : operator;
	const step = (id: NpcId, clue: string, example: string) => ({ name, id, clue, example });
	if (member === "architect" && quorum(s) < 3) {
		const other = unfinished.find(([otherName]) => otherName !== name);
		if (other) {
			const prerequisite = seatGuideOther(s, sworn(s, other[2]) ? other[1] : other[2]);
			return step(prerequisite, `Back the Council with three seats · ${other[0]}`, offices[prerequisite].rule);
		}
	}
	if (member === "architect" && !clause(s))
		return step("aldric", "Put succession on the agenda.", "Ask Aldric to insert a succession clause.");
	const id = seatGuideOther(s, member);
	const studied = s.actors[id].knownFacts.includes("studied_duty");
	const clue = id === member ? `Win ${nameOf(id)}’s office` : `Get ${nameOf(id)}’s backing for ${nameOf(member)}`;
	if (s.trial?.heat === 2) return step(id, "The watch has suspended business.", "Wait for the alarm to clear, then return.");
	if (s.actors[id].suspicion >= 2) return step(id, "Ask for a review.", "Ask which rule binds this office to lower suspicion.");
	return step(id, clue, studied ? offices[id].move : "Ask which rule binds this office.");
}

function seatGuideOther(s: WorldSlotV2, member: NpcId) {
	const seen = new Set<NpcId>();
	function available(id: NpcId): NpcId | undefined {
		if (seen.has(id)) return;
		seen.add(id);
		const needs = missing(s, id);
		if (!needs.length) return id;
		for (const peer of needs) {
			const result = available(peer);
			if (result) return result;
		}
	}
	return available(member) ?? member;
}
