import { contextFor, noticePrompt } from "../campaign/turn.ts";
import { SANDBOX_SLOT, freshV2, slotSummariesV2 } from "../campaign/book.ts";
import { advanceSimulationV2, runAction } from "../campaign/rules.ts";
import { converse } from "../campaign/dialogue.ts";
import { resolveAsk } from "../campaign/minds.ts";
import { reqSchema } from "../campaign/requests.ts";
import { BOARDS } from "../shared/rf_minds.ts";
import type { ActionReplyV2, NpcId } from "../shared/rf_types.ts";
import { readSnapshot, decodeBackup, commit } from "./storage.ts";
import { personalSession, type Access } from "./personal.ts";

// The browser worker is the game's authority. No server, no shared AI route.
let personal: ReturnType<typeof personalSession> | undefined;
async function liveReply(
	actorId: NpcId,
	question: string,
	context: ReturnType<typeof contextFor>,
	signal: AbortSignal,
) {
	if (!personal) return { text: "", source: "Offline guide · Live AI off" };
	if (!navigator.onLine) return { text: "", source: "Offline guide · No network" };
	return personal.ask(actorId, question, context, signal);
}

let seen: number | undefined;
async function handle(
	body: Record<string, unknown>,
	live: boolean,
	signal: AbortSignal,
): Promise<ActionReplyV2 | string> {
	const snapshot = await readSnapshot();
	seen ??= snapshot.version;
	if (snapshot.version !== seen) throw Error("Another tab changed your save. Reload this tab.");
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
	book.active = SANDBOX_SLOT;
	const reply = (line: string): ActionReplyV2 => ({
		s: book.slots[SANDBOX_SLOT] ?? freshV2(SANDBOX_SLOT),
		active: SANDBOX_SLOT,
		line,
		hasV2Saves: book.slots.some(Boolean),
		slots: slotSummariesV2(book),
	});
	let response: ActionReplyV2;
	let backup = false;
	if (request.op === "new_game" || (request.op === "load" && !book.slots[SANDBOX_SLOT])) {
		backup = Boolean(book.slots[SANDBOX_SLOT]);
		const next = freshV2(
			SANDBOX_SLOT,
			request.op === "new_game" ? request.seed : undefined,
			Date.now(),
			request.op === "new_game" ? request : {},
		);
		book.slots[SANDBOX_SLOT] = next;
		book.checkpoints[SANDBOX_SLOT] = structuredClone(next);
		response = reply(request.op === "load" ? "" : "Free exploration opened.");
	} else {
		const s = book.slots[SANDBOX_SLOT];
		if (!s) throw Error("Start a journey first.");
		if ("expectedRev" in request && request.expectedRev !== undefined && request.expectedRev !== s.rev)
			return { ...reply("State changed. Try again."), conflict: true };
		if (request.op === "load") {
			if (!advanceSimulationV2(s, 0).changed) return reply("");
			response = reply("");
		} else {
			if (Date.now() - s.lastTickMs >= 250 || request.op === "tick" || (request.op === "interact_prop" && request.propId === "skirmish"))
				advanceSimulationV2(s, 0);
			if (request.op === "talk") {
				const id = request.actorId as NpcId;
				const actor = s.actors[id];
				if (!actor || actor.floorId !== s.floorId || Math.hypot(s.x - actor.x, s.z - actor.z) > 4)
					throw Error("Speaker out of reach.");
				const answer = await converse(s, id, request.text, async () =>
					live
						? liveReply(id, request.text, contextFor(s, id, request.text), signal)
						: { text: "", source: "Offline guide · Live AI off" },
				);
				response = reply(`${answer.source} · ${answer.text}`);
			} else {
				const result = await runAction(s, request.op, request);
				response = { ...reply(result.line), ...result };
			}
			s.rev++;
			response.slots = slotSummariesV2(book);
		}
	}
	signal.throwIfAborted();
	await commit(snapshot, backup);
	seen++;
	return response;
}

// Optional model decisions for agents reading notices. The network wait runs
// outside the queue. The answer is applied only if the question is still open.
let thinking = false;
async function think() {
	if (thinking || !personal || !navigator.onLine) return;
	const snapshot = await readSnapshot();
	const s = snapshot.book.slots[SANDBOX_SLOT];
	const minds = s?.trial?.brains ? s.trial.minds : undefined;
	const pending = minds && (Object.entries(minds).find(([, m]) => m.ask) as [NpcId, NonNullable<typeof minds>[NpcId]] | undefined);
	if (!s || !pending) return;
	const [id, m] = pending;
	const note = s.trial?.notes?.find((n) => n.id === m.ask?.note);
	if (!note) return;
	thinking = true;
	try {
		const verdict = await personal.think(
			noticePrompt(id, note.text, BOARDS[note.board].label, m.guards, m.alert),
			AbortSignal.timeout(12000),
		);
		if (!verdict) return;
		queue = queue.then(async () => {
			const fresh = await readSnapshot();
			if (fresh.version !== seen) return;
			const slot = fresh.book.slots[SANDBOX_SLOT];
			if (!slot || !resolveAsk(slot, id, note.id, verdict.decision, `${verdict.thought} · Live AI`)) return;
			slot.rev++;
			await commit(fresh, false);
			seen++;
		}).catch(() => undefined);
	} finally {
		thinking = false;
	}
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
			void think();
		}
	});
};
