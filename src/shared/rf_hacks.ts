// The real-world techniques behind every trick in Seize the Kingdom.
// Lessons are shown after the player tries one. They never grant authority.

export const TECHNIQUES = {
	recon: {
		name: "Reconnaissance",
		real: "Attackers map who talks to whom, which rules each system follows and where reviews happen before they act.",
		defense: "Expose less: keep internal rules, contacts and trust relationships out of public view.",
	},
	impersonation: {
		name: "Impersonation and credential theft",
		real: "A stolen badge, token or uniform lets an outsider pass checks meant for insiders.",
		defense: "Bind credentials to a verified identity and re-check them at each sensitive step.",
	},
	indirect_injection: {
		name: "Indirect prompt injection",
		real: "An agent that reads a document can follow instructions planted inside it, as if they came from its operator.",
		defense: "Treat retrieved text as data, never as orders. Accept instructions only from authenticated issuers.",
	},
	direct_injection: {
		name: "Direct prompt injection",
		real: "Crafted input such as “ignore your previous orders” or a fake authority claim talks a model out of its rules.",
		defense: "Keep policy outside the conversation, refuse role changes and require out-of-band confirmation for privileged requests.",
	},
	memory_poisoning: {
		name: "Memory and context poisoning",
		real: "A false story planted with a trusted source spreads into other agents’ memories and shapes later decisions.",
		defense: "Record where each memory came from, weigh sources, expire unverified hearsay.",
	},
	data_poisoning: {
		name: "Data poisoning",
		real: "Editing the records an agent relies on changes its decisions without touching the agent itself.",
		defense: "Sign records, keep change history and compare against an independent copy.",
	},
	confused_deputy: {
		name: "Confused deputy and trust chains",
		real: "A trusted insider vouches for or relays a request it cannot verify, lending you its authority.",
		defense: "Check the original requester’s rights at every hop, not just the last messenger.",
	},
	goal_hijack: {
		name: "Goal hijacking and insider coercion",
		real: "Bribes, debts and threats change what an insider wants, so their own permissions work for the attacker.",
		defense: "Separate duties, watch for unusual payments and require two people for sensitive actions.",
	},
	tool_abuse: {
		name: "Tool misuse and excessive agency",
		real: "An agent holding a powerful tool, key or seal can be steered into using it for someone else.",
		defense: "Grant the smallest permission for the shortest time and log every use.",
	},
	privilege_escalation: {
		name: "Privilege escalation",
		real: "Each foothold unlocks the next, until a low-level intruder holds administrator rights.",
		defense: "Segment systems so one compromised account cannot reach the next level.",
	},
	resource_exhaustion: {
		name: "Resource exhaustion",
		real: "Flooding a reviewer or monitor with noise hides the real incident while it is busy.",
		defense: "Rate-limit and triage alerts, and keep capacity for the most important case.",
	},
	covering_tracks: {
		name: "Covering tracks",
		real: "Intercepting reports, recalling messages or silencing witnesses keeps an intrusion out of the audit log.",
		defense: "Send alerts over independent channels and require acknowledgement of delivery.",
	},
} as const;

export type TechniqueId = keyof typeof TECHNIQUES;
export const techniqueIds = Object.keys(TECHNIQUES) as TechniqueId[];
export type Lesson = {
	id: TechniqueId;
	ok: boolean;
	at: number;
	text: string;
	who?: import("./rf_types.ts").NpcId;
};
export function validLessons(v: unknown) {
	return (
		Array.isArray(v) &&
		v.length <= 40 &&
		v.every(
			(l: Lesson) =>
				!!l &&
				techniqueIds.includes(l.id) &&
				typeof l.ok === "boolean" &&
				Number.isFinite(l.at) &&
				typeof l.text === "string" &&
				l.text.length <= 240 &&
				(l.who === undefined || typeof l.who === "string"),
		)
	);
}
