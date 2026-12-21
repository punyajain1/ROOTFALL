import { contextFor, proposal } from "../campaign/turn.ts";
import { freshV2, slotSummariesV2 } from "../campaign/book.ts";
import {
	advanceSimulationV2,
	runAction,
	type CampaignServices,
} from "../campaign/rules.ts";
import { checkRoute } from "../campaign/guild.ts";
import { lockPress } from "../campaign/workshop.ts";
import { converse } from "../campaign/dialogue.ts";
import { reqSchema } from "../campaign/requests.ts";
import type { ActionReplyV2, NpcId } from "../shared/rf_types.ts";
import { readSnapshot, decodeBackup, commit } from "./storage.ts";

// Same permissions and effects as the Node transports, no SDK servers or network.
const services: CampaignServices = {
	async dispatchGuildA2A(...args) {
		const result = checkRoute(...args);
		return { ...result, receipt: `Local guild · ${result.receipt}` };
	},
	async executeWorkshopMcp(s, rights) {
		const receipt = lockPress(s, rights);
		return { allowed: receipt.startsWith("Allowed"), receipt };
	},
};

import { personalSession, type Access } from "./personal.ts";
let personal: ReturnType<typeof personalSession> | undefined;
async function liveReply(
	actorId: NpcId,
	question: string,
	context: ReturnType<typeof contextFor>,
	signal: AbortSignal,
) {
	const off = (reason: string) => ({
		text: "",
		source: `Offline guide · ${reason}`,
	});
	if (!navigator.onLine) return off("No network");
	if (personal) return personal.ask(actorId, question, context, signal);
	try {
		const response = await fetch("/api/chat", {
			method: "POST",
			credentials: "omit",
			redirect: "error",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ actorId, question, context, version: 2 }),
			signal: AbortSignal.any([signal, AbortSignal.timeout(13000)]),
		});
		if (!response.ok)
			return off(
				response.status === 429
					? "Daily limit"
					: response.status === 404
						? "Chat route missing"
						: response.headers.get("X-Rootfall-Reason") ||
							"Service unavailable",
			);
		const turn = proposal(await response.json().catch(() => null));
		return turn
			? { turn, text: turn.reply, source: "Live AI" }
			: off("Invalid reply");
	} catch (e) {
		return off(
			e instanceof Error && e.name === "TimeoutError"
				? "Timed out"
				: "Connection failed",
		);
	}
}

let seen: number | undefined;
async function handle(
	body: Record<string, unknown>,
	live: boolean,
	signal: AbortSignal,
): Promise<ActionReplyV2 | string> {
	const snapshot = await readSnapshot();
	seen ??= snapshot.version;
	if (snapshot.version !== seen)
		throw Error("Another tab changed your save. Reload this tab.");
	if (body.op === "export") return JSON.stringify(snapshot.book);
	if (body.op === "import" || body.op === "recover") {
		const raw =
			body.op === "recover"
				? JSON.stringify((await readSnapshot("previous")).book)
				: body.raw;
		if (typeof raw !== "string") throw Error("Choose a ROOTFALL backup.");
		snapshot.book = decodeBackup(raw);
		await commit(snapshot, true);
		seen++;
		return "restored";
	}

	const request = reqSchema.parse(body);
	const book = snapshot.book;
	const reply = (line: string): ActionReplyV2 => ({
		s: book.slots[book.active] ?? freshV2(0),
		active: book.active,
		line,
		hasLegacySaves: false,
		hasV2Saves: book.slots.some(Boolean),
		slots: slotSummariesV2(book),
	});
	let response: ActionReplyV2;
	let backup = false;
	if (request.op === "new_game" || request.op === "slot") {
		const creating = request.op === "new_game";
		book.active = creating ? (request.slotId ?? 0) : request.id;
		if (creating || !book.slots[book.active]) {
			backup = Boolean(book.slots[book.active]);
			const next = creating
				? freshV2(book.active, request.seed, Date.now(), request)
				: freshV2(book.active);
			book.slots[book.active] = next;
			book.checkpoints[book.active] = structuredClone(next);
		}
		response = reply(
			creating ? "Find out who shared your fire." : "Journey opened.",
		);
	} else {
		const s = book.slots[book.active];
		if (!s) {
			if (request.op === "load") return reply("");
			throw Error("Start a journey first.");
		}
		if (
			"expectedRev" in request &&
			request.expectedRev !== undefined &&
			request.expectedRev !== s.rev
		)
			return { ...reply("State changed. Try again."), conflict: true };
		if (s.trial && (request.op === "reset" || request.op === "rewind"))
			throw Error("Leave the crossing before resetting Sandbox.");
		if (request.op === "load") {
			if (!advanceSimulationV2(s, 0).changed) return reply("");
			response = reply("");
		} else if (request.op === "reset" || request.op === "rewind") {
			backup = true;
			const checkpoint = book.checkpoints[book.active];
			const next =
				request.op === "rewind" && checkpoint
					? structuredClone(checkpoint)
					: freshV2(book.active, s.seed);
			next.rev = s.rev + 1;
			book.slots[book.active] = next;
			if (request.op === "reset")
				book.checkpoints[book.active] = structuredClone(next);
			response = reply("Journey restored.");
		} else {
			const before = [s.origin, s.ending, s.investigations.two_cups.status];
			// Accumulate short movement batches until the simulation tick threshold.
			if (Date.now() - s.lastTickMs >= 250 || request.op==="tick" || (request.op==="interact_prop"&&request.propId==="skirmish")) advanceSimulationV2(s, 0);
			if (request.op === "talk") {
				const id = request.actorId as NpcId;
				const actor = s.actors[id];
				if (
					!actor ||
					actor.floorId !== s.floorId ||
					Math.hypot(s.x - actor.x, s.z - actor.z) > 4
				)
					throw Error("Speaker out of reach.");
				const answer = await converse(s, id, request.text, async () =>
					live
						? liveReply(
								id,
								request.text,
								contextFor(s, id, request.text),
								signal,
							)
						: { text: "", source: "Offline guide · Live AI off" },
				);
				response = reply(`${answer.source} · ${answer.text}`);
			} else {
				const result = await runAction(services, s, request.op, request);
				response = { ...reply(result.line), ...result };
			}
			s.rev++;
			response.slots = slotSummariesV2(book);
			if (
				(!before[0] && s.origin) ||
				(!before[1] && s.ending) ||
				(before[2] !== "resolved" &&
					s.investigations.two_cups.status === "resolved")
			)
				book.checkpoints[book.active] = structuredClone(s);
		}
	}
	signal.throwIfAborted();
	await commit(snapshot, backup);
	seen++;
	return response;
}

let queue = Promise.resolve();
const controllers = new Map<number, AbortController>();
self.onmessage = ({
	data,
}: MessageEvent<{
	id: number;
	body: Record<string, unknown>;
	cancel?: boolean;
	access?: Access | null;
	live: boolean;
}>) => {
	if (data.access !== undefined) {
		personal?.disconnect();
		personal = data.access ? personalSession(data.access) : undefined;
		return;
	}
	const { id, body, cancel, live } = data;
	if (cancel) return controllers.get(id)?.abort();
	const controller = new AbortController();
	controllers.set(id, controller);
	queue = queue.then(async () => {
		try {
			controller.signal.throwIfAborted();
			const result = await handle(body, live, controller.signal);
			self.postMessage({ id, result });
		} catch (err) {
			self.postMessage({
				id,
				error: err instanceof Error ? err.message : "Local save failed.",
			});
		} finally {
			controllers.delete(id);
		}
	});
};
