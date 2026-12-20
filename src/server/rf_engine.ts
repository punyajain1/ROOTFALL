import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { z } from "zod";
import { dispatchGuildA2A } from "./rf_agents_v2.ts";
import type { WorldSlotV2 } from "../shared/rf_types.ts";
import { runAction } from "../campaign/rules.ts";
import { lockPress } from "../campaign/workshop.ts";
export {
	evaluateTwoCupsProof,
	eligibleOrigins,
	advanceSimulationV2,
	deriveAvailableEndings,
} from "../campaign/rules.ts";

export function handleActionV2(
	s: WorldSlotV2,
	op: string,
	payload: Record<string, unknown>,
) {
	return runAction({ dispatchGuildA2A, executeWorkshopMcp }, s, op, payload);
}

/** Real MCP SDK scoped execution for the Gearwright Workshop press rights. */
async function executeWorkshopMcp(
	s: WorldSlotV2,
	requestedRights: number,
): Promise<{ allowed: boolean; receipt: string }> {
	const mcp = new McpServer({ name: "workshop-press", version: "2.0.0" });
	const client = new Client({ name: "rootfall-client", version: "2.0.0" });
	const [a, b] = InMemoryTransport.createLinkedPair();
	mcp.registerTool(
		"lock_press_rights",
		{
			inputSchema: z
				.object({ rights: z.number().int().min(0).max(7) })
				.strict(),
		},
		async ({ rights }) => ({
			content: [{ type: "text", text: lockPress(s, rights) }],
		}),
	);
	try {
		await mcp.connect(a);
		await client.connect(b);
		const res = await client.callTool({
			name: "lock_press_rights",
			arguments: { rights: requestedRights },
		});
		const text = z
			.string()
			.parse(Array.isArray(res.content) ? res.content[0]?.text : "");
		return { allowed: text.startsWith("Allowed"), receipt: text };
	} finally {
		await client.close();
		await mcp.close();
	}
}
