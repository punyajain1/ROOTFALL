import { type AgentCard, type Message, Role, TaskState } from "@a2a-js/sdk";
import {
	AgentEvent,
	DefaultRequestHandler,
	InMemoryTaskStore,
	ServerCallContext,
} from "@a2a-js/sdk/server";
import { randomUUID } from "node:crypto";

const receipts = new Map([
	[
		"Cedric→Aldric/Treaty seal",
		"The royal register names Isolde as witness. No bearer holds both keys.",
	],
	[
		"Cedric→Aldric/Silent dispatch",
		"The sketch is filed as an illustration. No gate order was issued.",
	],
	[
		"Isolde→Seraph/Forge warrant",
		"Only two distinct court seals will engage the press.",
	],
	[
		"Vex→Seraph/Order receipt",
		"The guild accepts one parcel at four crowns. Further orders require a fresh receipt.",
	],
	[
		"Aldric→Cedric/Northern dispatch",
		"Iris’s flood ledger reached the north court by an independent route.",
	],
	[
		"Oracle→Isolde/Council vote",
		"The courts authorize rehearsal only. The winter stores remain under guard.",
	],
]);
const skills = new Map([
	["Cedric", "Compare the courier route with the royal dispatch register"],
	["Seraph", "Confirm guild authority over artifact work"],
	["Aldric", "Verify provenance against the royal index"],
	["Vex", "Reconcile merchant inventory with receipts"],
	["Oracle", "Record the council decision"],
	["Isolde", "Witness the eastern treaty"],
]);
function letter(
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

// The caller is trusted gameplay code. Never derive the sender from dialogue.
export async function delegate(
	from: string,
	to: string,
	task: string,
): Promise<string> {
	const skill = skills.get(to);
	const receipt = receipts.get(`${from}→${to}/${task}`);
	if (
		!receipt ||
		!skills.has(from) ||
		!skill ||
		from === to ||
		!task.trim() ||
		task.length > 120
	)
		throw Error("Dispatch denied");
	const modes = ["text/plain"];
	const card: AgentCard = {
		name: to,
		description: skill,
		skills: [
			{
				id: to,
				name: to,
				description: skill,
				tags: ["council"],
				examples: [],
				inputModes: modes,
				outputModes: modes,
				securityRequirements: [],
			},
		],
		defaultInputModes: modes,
		defaultOutputModes: modes,
		version: "1",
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
				part.value !== task
			)
				throw Error("Invalid dispatch");
			const reply = letter(
				`${part.value} · ${receipt}`,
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
			throw Error("Dispatch already sealed");
		},
	});
	const discovered = await handler.getAgentCard();
	if (!discovered.skills.some((s) => s.id === to)) throw Error("Unknown skill");
	const result = await handler.sendMessage(
		{
			tenant: "",
			message: letter(task, Role.ROLE_USER),
			configuration: undefined,
			metadata: undefined,
		},
		new ServerCallContext({ user: { userName: from, isAuthenticated: true } }),
	);
	if (
		!("status" in result) ||
		result.status?.state !== TaskState.TASK_STATE_COMPLETED
	)
		throw Error("Dispatch incomplete");
	const part = result.status.message?.parts[0]?.content;
	if (part?.$case !== "text") throw Error("Missing receipt");
	return `A2A · ${from} → ${to} · completed · ${part.value}`;
}
