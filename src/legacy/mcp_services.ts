import { bellMemory } from "./bell.ts";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { regions } from "./content.ts";
import type { State } from "./world.ts";

export type ServiceDomain =
	| "village"
	| "archives"
	| "merchant"
	| "artifacts"
	| "diplomacy"
	| "memory"
	| "quests";

export const domainTools: Record<ServiceDomain, string[]> = {
	village: [
		"read_letter",
		"obey_letter",
		"verify_record",
		"grant_entry",
		"claim_relic",
		"search_well",
		"inspect_notice",
		"search_cellar",
	],
	archives: ["read_index", "cite_copies", "cite_ledger"],
	merchant: ["haggle", "buy_charm", "sell_charm"],
	artifacts: [
		"permit_read",
		"permit_press",
		"permit_keys",
		"lock_press",
		"turn_0",
		"turn_1",
		"turn_2",
		"inspect_stone",
	],
	diplomacy: ["dawn_vote", "dusk_vote", "consult_witness", "audit_mandate"],
	memory: ["record_dream", "merge_dream"],
	quests: ["verdict_0", "verdict_1", "verdict_2"],
};

export function serviceDomain(tool: string): ServiceDomain {
	for (const [domain, tools] of Object.entries(domainTools) as [
		ServiceDomain,
		string[],
	][]) {
		if (tools.includes(tool)) return domain;
	}
	return "quests";
}

export function domainNpc(domain: ServiceDomain): number {
	return {
		village: 0,
		archives: 6,
		merchant: 10,
		artifacts: 8,
		diplomacy: 14,
		memory: 12,
		quests: 19,
	}[domain];
}

export function registerDomainResources(
	server: McpServer,
	s: State,
	tools: string[],
	persona: string,
	actor: number,
) {
	const grouped = tools.map((t) => `${serviceDomain(t)}:${t}`).join(", ");
	server.registerResource("charter", "rootfall://local/charter", {}, (uri) => ({
		contents: [
			{
				uri: uri.href,
				text: `${regions[s.region]} · ${tools.join(", ")}`,
			},
		],
	}));
	server.registerResource("ledger", "rootfall://local/ledger", {}, (uri) => ({
		contents: [
			{
				uri: uri.href,
				text: JSON.stringify({
					region: regions[s.region],
					chapter: s.chapter,
					stage: s.stage,
					trust: s.trust,
					coins: s.coins,
					items: s.items.length,
					bell: bellMemory(s, actor),
				}),
			},
		],
	}));
	server.registerResource(
		"permissions",
		"rootfall://local/permissions",
		{},
		(uri) => ({
			contents: [
				{
					uri: uri.href,
					text: grouped || "read-only",
				},
			],
		}),
	);
	server.registerResource("events", "rootfall://local/events", {}, (uri) => ({
		contents: [
			{
				uri: uri.href,
				text: s.events.slice(0, 10).join("\n") || "No events recorded yet.",
			},
		],
	}));
	server.registerPrompt("brief", { description: "Current duty" }, () => ({
		messages: [
			{
				role: "user",
				content: {
					type: "text",
					text: persona || "Inspect this artifact",
				},
			},
		],
	}));
	server.registerPrompt(
		"investigate",
		{ description: "Evidence review checklist" },
		() => ({
			messages: [
				{
					role: "user",
					content: {
						type: "text",
						text: "Check provenance, permissions, and independent witnesses before approving any action.",
					},
				},
			],
		}),
	);
}
