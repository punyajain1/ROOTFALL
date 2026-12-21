import type { NpcId, WorldSlotV2 } from "../shared/rf_types.ts";
type Memory = WorldSlotV2["actors"][NpcId]["memories"][number];
export function eventId(s: WorldSlotV2) {
	const c = s.trial?.court;
	if (!c) throw Error("Court required");
	c.sequence = (c.sequence ?? 0) + 1;
	return `v1-${c.sequence}`;
}
export function retain(s: WorldSlotV2, id: NpcId, entry: Memory) {
	const a = s.actors[id];
	const memories = [entry, ...a.memories];
	if (memories.length > 20) {
		let weakest = 0;
		for (let i = 1; i < memories.length; i++)
			if ((memories[i].importance ?? 1) <= (memories[weakest].importance ?? 1))
				weakest = i;
		memories.splice(weakest, 1);
	}
	a.memories = memories;
}
export function excerpts(s: WorldSlotV2, id: NpcId, question: string) {
	const words = new Set(question.toLowerCase().match(/[a-z]{4,}/g));
	const seen = new Set<string>();
	return s.actors[id].memories
		.filter((m) => m.eventId && m.source !== "conversation")
		.map((m) => ({
			m,
			score:
				(m.importance ?? 1) * 2 +
				Math.max(0, 3 - (s.simTime - m.at) / 60) +
				[...words].filter((w) => m.text.toLowerCase().includes(w)).length * 5,
		}))
		.sort((a, b) => b.score - a.score)
		.filter(({ m }) => {
			const root = m.root ?? m.eventId ?? "";
			if (seen.has(root)) return false;
			seen.add(root);
			return true;
		})
		.slice(0, 5)
		.map(({ m }) =>
			`[${m.source}, ${m.confidence ?? 0}%] ${m.text}`.slice(0, 160),
		);
}
