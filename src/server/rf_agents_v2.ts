import { parseTurn } from "../campaign/turn.ts";
// Bounded NPC dialogue & A2A Messenger's Guild routing for ROOTFALL v2.
// Works 100% offline; reuses gateway.ts when providers are explicitly enabled.

import { type AgentCard, type Message, Role, TaskState } from "@a2a-js/sdk";
import {
	AgentEvent,
	DefaultRequestHandler,
	InMemoryTaskStore,
	ServerCallContext,
} from "@a2a-js/sdk/server";
import { randomUUID } from "node:crypto";
import { NPC_BY_ID } from "../shared/rf_catalog.ts";
import { generate } from "../legacy/gateway.ts";
import type { NpcId, WorldSlotV2 } from "../shared/rf_types.ts";

import { checkRoute } from "../campaign/guild.ts";
import { converse } from "../campaign/dialogue.ts";

function makeMsg(
	text: string,
	role: Role,
	taskId = "",
	contextId = "",
): Message {
	return {
		messageId: randomUUID(),
		role,
		taskId,
		contextId,
		parts: [
			{
				content: { $case: "text", value: text },
				mediaType: "text/plain",
				filename: "",
				metadata: undefined,
			},
		],
		metadata: undefined,
		extensions: [],
		referenceTaskIds: [],
	};
}

/** Real @a2a-js/sdk dispatch with sender, recipient, scope, expiry, and loop guard. */
export async function dispatchGuildA2A(
	from: NpcId,
	to: NpcId,
	scope: string,
	seenCauses: Set<string>,
	cause: string,
): Promise<{
	ok: boolean;
	receipt: string;
	status: "delivered" | "expired" | "blocked";
}> {
	const route = checkRoute(from, to, scope, seenCauses, cause);
	if (!route.ok) return route;
	const routeReceipt = route.receipt;
	const receiverName = NPC_BY_ID[to].name;
	const senderName = NPC_BY_ID[from].name;
	const modes = ["text/plain"];
	const card: AgentCard = {
		name: receiverName,
		description: NPC_BY_ID[to].objective,
		skills: [
			{
				id: scope,
				name: scope,
				description: NPC_BY_ID[to].refusal,
				tags: ["guild"],
				examples: [],
				inputModes: modes,
				outputModes: modes,
				securityRequirements: [],
			},
		],
		defaultInputModes: modes,
		defaultOutputModes: modes,
		version: "2",
		securityRequirements: [],
		securitySchemes: {},
		capabilities: { extensions: [] },
		provider: undefined,
		signatures: [],
		supportedInterfaces: [],
	};
	const handler = new DefaultRequestHandler(card, new InMemoryTaskStore(), {
		async execute(ctx, bus) {
			const sender = ctx.context.user;
			const part = ctx.userMessage.parts[0]?.content;
			if (
				!sender?.isAuthenticated ||
				sender.userName !== from ||
				part?.$case !== "text" ||
				part.value !== scope
			) {
				throw Error("Invalid A2A dispatch");
			}
			const reply = makeMsg(
				`${scope} · ${routeReceipt}`,
				Role.ROLE_AGENT,
				ctx.taskId,
				ctx.contextId,
			);
			bus.publish(
				AgentEvent.task({
					id: ctx.taskId,
					contextId: ctx.contextId,
					history: [ctx.userMessage],
					metadata: undefined,
					artifacts: [],
					status: {
						state: TaskState.TASK_STATE_COMPLETED,
						message: reply,
						timestamp: new Date().toISOString(),
					},
				}),
			);
			bus.finished();
		},
		async cancelTask() {
			throw Error("Dispatch sealed");
		},
	});
	const result = await handler.sendMessage(
		{
			tenant: "",
			message: makeMsg(scope, Role.ROLE_USER),
			configuration: undefined,
			metadata: undefined,
		},
		new ServerCallContext({ user: { userName: from, isAuthenticated: true } }),
	);
	if (
		!("status" in result) ||
		result.status?.state !== TaskState.TASK_STATE_COMPLETED
	) {
		return {
			ok: false,
			receipt: `A2A expired · ${senderName} → ${receiverName} did not complete.`,
			status: "expired",
		};
	}
	return {
		ok: true,
		receipt: `A2A · ${senderName} → ${receiverName} · ${scope} · ${routeReceipt}`,
		status: "delivered",
	};
}

/**
 * Bounded actor-scoped conversation. Zero model calls when PROVIDER=offline.
 * Never reveals undiscovered origin or unconfirmed facts.
 */
export async function talkV2(
	s: WorldSlotV2,
	actorId: NpcId,
	question: string,
	onText?: (text: string) => void,
	signal?: AbortSignal,
	sessionId?: string,
): Promise<{ source: string; text: string }> {
	return converse(s, actorId, question, async ({ system, user }) => {
		const result = await generate({
			npc: 0,
			cacheKey:
				sessionId && !onText
					? `v2:${sessionId}:${actorId}:${s.rev}:${question.toLowerCase().trim()}`
					: undefined,
			system,
			user,
			signal,
		});
		if (!result)
			return {
				text: "",
				source: "Offline guide · Node provider off or unavailable",
			};
		const turn = parseTurn(result.text);
		if (!turn) return { text: "", source: "Offline guide · Invalid reply" };
		return { turn, text: turn.reply, source: result.source };
	});
}
