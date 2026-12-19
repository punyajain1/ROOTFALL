// /api/v2 HTTP router mounted inside server.ts.
// Strict same-origin, cookie, revision check, atomic SQLite saves_v2 commits,
// and complete isolation from legacy `saves` table.

import type { IncomingMessage, ServerResponse } from "node:http";
import type { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { balances } from "../legacy/gateway.ts";
import { talkV2 } from "./rf_agents_v2.ts";
import { advanceSimulationV2, handleActionV2 } from "./rf_engine.ts";
import {
	createEmptyBookV2,
	freshV2,
	hasLegacySaves,
	loadBookV2,
	saveBookV2Atomic,
	slotSummariesV2,
} from "./rf_store.ts";
import type { NpcId } from "../shared/rf_types.ts";

const reqSchema = z.discriminatedUnion("op", [
	z.object({ op: z.literal("load") }),
	z.object({
		op: z.literal("new_game"),
		seed: z.number().int().min(1).max(2000000000).optional(),
		slotId: z.number().int().min(0).max(3).optional(),
		travelerName: z.string().trim().min(1).max(28).optional(),
		appearanceId: z
			.enum(["oxblood_wayfarer", "moss_ranger", "slate_scholar", "amber_bearer"])
			.optional(),
		startingKnack: z.enum(["keen_eye", "road_purse", "steady_pack"]).optional(),
		introSeen: z.boolean().optional(),
	}),
	z.object({ op: z.literal("intro_seen") }),
	z.object({ op: z.literal("accept_quest"), expectedRev: z.number().int().min(0).optional(), questId: z.string().max(48) }),
	z.object({ op: z.literal("decline_quest"), expectedRev: z.number().int().min(0).optional(), questId: z.string().max(48) }),
	z.object({ op: z.literal("track_quest"), expectedRev: z.number().int().min(0).optional(), questId: z.string().max(48) }),
	z.object({ op: z.literal("slot"), id: z.number().int().min(0).max(3) }),
	z.object({ op: z.literal("reset") }),
	z.object({ op: z.literal("rewind") }),
	z.object({ op: z.literal("walk"), expectedRev: z.number().int().min(0).optional(), steps: z.array(z.tuple([z.number(), z.number()])).min(1).max(24) }),
	z.object({ op: z.literal("door"), expectedRev: z.number().int().min(0).optional() }),
	z.object({ op: z.literal("fast_travel"), expectedRev: z.number().int().min(0).optional(), locationId: z.string().max(40) }),
	z.object({ op: z.literal("collect_find"), expectedRev: z.number().int().min(0).optional(), findId: z.string().max(40) }),
	z.object({ op: z.literal("encounter"), expectedRev: z.number().int().min(0).optional(), encounterId: z.string().max(40), choiceId: z.string().max(40).optional() }),
	z.object({ op: z.literal("interact_prop"), expectedRev: z.number().int().min(0).optional(), propId: z.string().max(40), sub: z.string().max(40).optional() }),
	z.object({ op: z.literal("actor_action"), expectedRev: z.number().int().min(0).optional(), actorId: z.string().max(30), action: z.string().max(48).optional(), sub: z.string().max(30).optional() }),
	z.object({ op: z.literal("talk"), expectedRev: z.number().int().min(0).optional(), actorId: z.string().max(30), text: z.string().trim().min(1).max(240) }),
	z.object({ op: z.literal("set_theory"), expectedRev: z.number().int().min(0).optional(), theory: z.string().max(40) }),
	z.object({ op: z.literal("board_add_link"), expectedRev: z.number().int().min(0).optional(), from: z.string().max(48), to: z.string().max(48), note: z.string().max(120).optional() }),
	z.object({ op: z.literal("board_remove_link"), expectedRev: z.number().int().min(0).optional(), id: z.string().max(120) }),
	z.object({ op: z.literal("map_add_marker"), expectedRev: z.number().int().min(0).optional(), x: z.number(), z: z.number(), label: z.string().max(40), note: z.string().max(120).optional(), color: z.string().max(16).optional() }),
	z.object({ op: z.literal("map_remove_marker"), expectedRev: z.number().int().min(0).optional(), id: z.string().max(40) }),
	z.object({ op: z.literal("map_add_note"), expectedRev: z.number().int().min(0).optional(), note: z.string().max(160) }),
	z.object({ op: z.literal("track_investigation"), expectedRev: z.number().int().min(0).optional(), id: z.string().max(40) }),
	z.object({ op: z.literal("query_lens"), q: z.string().max(120) }),
	z.object({ op: z.literal("tick"), seconds: z.number().min(0).max(60).optional() }),
]);

const busyV2 = new Set<string>();
const rateV2 = new Map<string, number>();
let rateWindowStart = 0;

export async function handleApiV2(
	db: DatabaseSync,
	req: IncomingMessage,
	res: ServerResponse,
	host: string,
): Promise<void> {
	if (
		req.method !== "POST" ||
		req.headers.origin !== `http://${host}` ||
		req.headers["content-type"] !== "application/json"
	) {
		res.writeHead(403).end();
		return;
	}
	if (Date.now() - rateWindowStart > 60000) {
		rateWindowStart = Date.now();
		rateV2.clear();
	}
	let id =
		req.headers.cookie?.match(
			/(?:^|; )rootfall=([a-f0-9]{48})(?:;|$)/,
		)?.[1] || "";
	let isNewCookie = false;
	if (!id) {
		id = randomBytes(24).toString("hex");
		isNewCookie = true;
		res.setHeader(
			"Set-Cookie",
			`rootfall=${id}; HttpOnly; SameSite=Strict; Max-Age=31536000; Path=/`,
		);
	}
	const hits = (rateV2.get(id) || 0) + 1;
	rateV2.set(id, hits);
	if (hits > 1800) {
		res.writeHead(429).end();
		return;
	}
	if (busyV2.has(id)) {
		res.writeHead(409).end();
		return;
	}
	busyV2.add(id);
	try {
		let body = "";
		for await (const chunk of req) {
			body += chunk;
			if (body.length > 8192) throw Error("Body too large");
		}
		const parsed = body
			? reqSchema.parse(JSON.parse(body))
			: { op: "load" as const };
		const legacyExists = hasLegacySaves(db);
		let book = loadBookV2(db, id);
		const hasV2 = Boolean(book?.slots.some(Boolean));

		if (parsed.op === "load") {
			if (!book?.slots[book.active]) {
				// Do NOT persist an empty v2 row on passive load so Continue stays disabled until New Game!
				const preview = freshV2(0);
				res.writeHead(200, { "Content-Type": "application/json" }).end(
					JSON.stringify({
						s: preview,
						active: 0,
						line: "",
						hasLegacySaves: legacyExists,
						hasV2Saves: hasV2,
						slots: slotSummariesV2(book),
						balances: balances(),
					}),
				);
				return;
			}
			const s = book.slots[book.active] as NonNullable<(typeof book.slots)[number]>;
			const tick = advanceSimulationV2(s, 0);
			if (tick.changed) saveBookV2Atomic(db, id, book);
			res.writeHead(200, { "Content-Type": "application/json" }).end(
				JSON.stringify({
					s,
					active: book.active,
					line: "",
					hasLegacySaves: legacyExists,
					hasV2Saves: true,
					slots: slotSummariesV2(book),
					balances: balances(),
				}),
			);
			return;
		}

		if (isNewCookie || !book) {
			book = createEmptyBookV2();
		}

		if (parsed.op === "new_game") {
			const targetSlot = parsed.slotId ?? 0;
			const seed = parsed.seed ?? 20261219;
			book.active = targetSlot;
			const next = freshV2(targetSlot, seed, Date.now(), {
				travelerName: parsed.travelerName,
				appearanceId: parsed.appearanceId,
				startingKnack: parsed.startingKnack,
				introSeen: parsed.introSeen,
			});
			book.slots[targetSlot] = next;
			book.checkpoints[targetSlot] = structuredClone(next);
			saveBookV2Atomic(db, id, book);
			res.writeHead(200, { "Content-Type": "application/json" }).end(
				JSON.stringify({
					s: next,
					active: book.active,
					line: "Find out who shared your fire.",
					hasLegacySaves: legacyExists,
					hasV2Saves: true,
					slots: slotSummariesV2(book),
					balances: balances(),
				}),
			);
			return;
		}

		if (parsed.op === "slot") {
			book.active = parsed.id;
			if (!book.slots[parsed.id]) {
				const created = freshV2(parsed.id);
				book.slots[parsed.id] = created;
				book.checkpoints[parsed.id] = structuredClone(created);
			}
			saveBookV2Atomic(db, id, book);
			res.writeHead(200, { "Content-Type": "application/json" }).end(
				JSON.stringify({
					s: book.slots[parsed.id],
					active: book.active,
					line: parsed.id === 3 ? "Sandbox slot open." : `Loaded slot ${parsed.id + 1}.`,
					hasLegacySaves: legacyExists,
					hasV2Saves: true,
					slots: slotSummariesV2(book),
					balances: balances(),
				}),
			);
			return;
		}

		let s = book.slots[book.active];
		if (!s) {
			res.writeHead(400).end();
			return;
		}

		if (parsed.op === "reset") {
			s = freshV2(book.active, s.seed);
			book.slots[book.active] = s;
			book.checkpoints[book.active] = structuredClone(s);
			saveBookV2Atomic(db, id, book);
			res.writeHead(200, { "Content-Type": "application/json" }).end(
				JSON.stringify({
					s,
					active: book.active,
					line: "Journey reset cleanly. Original legacy saves remain untouched.",
					hasLegacySaves: legacyExists,
					hasV2Saves: true,
					slots: slotSummariesV2(book),
				}),
			);
			return;
		}

		if (parsed.op === "rewind") {
			const cp = book.checkpoints[book.active];
			s = cp ? structuredClone(cp) : freshV2(book.active, s.seed);
			s.rev = (book.slots[book.active]?.rev || 0) + 1;
			book.slots[book.active] = s;
			saveBookV2Atomic(db, id, book);
			res.writeHead(200, { "Content-Type": "application/json" }).end(
				JSON.stringify({
					s,
					active: book.active,
					line: "Rewound to the last milestone checkpoint.",
					hasLegacySaves: legacyExists,
					hasV2Saves: true,
					slots: slotSummariesV2(book),
				}),
			);
			return;
		}

		// Revision conflict guard on authoritative actions (skip for walk to keep streaming fluid).
		if (
			"expectedRev" in parsed &&
			typeof parsed.expectedRev === "number" &&
			parsed.op !== "walk" &&
			parsed.expectedRev !== s.rev
		) {
			res.writeHead(409, { "Content-Type": "application/json" }).end(
				JSON.stringify({
					s,
					active: book.active,
					conflict: true,
					line: "State changed elsewhere; refreshed your view.",
					hasLegacySaves: legacyExists,
					hasV2Saves: true,
					slots: slotSummariesV2(book),
				}),
			);
			return;
		}

		advanceSimulationV2(s, 0);

		if (parsed.op === "talk") {
			const actorId = parsed.actorId as NpcId;
			const actor = s.actors[actorId];
			if (
				!actor ||
				actor.floorId !== s.floorId ||
				Math.hypot(s.x - actor.x, s.z - actor.z) > 4.0
			) {
				throw Error("Speaker out of reach");
			}
			const startSlot = book.active;
			const startRev = s.rev;
			const abort = new AbortController();
			res.on("close", () => abort.abort());
			let streamed = false;
			const reply = await talkV2(
				s,
				actorId,
				parsed.text,
				(text) => {
					if (!streamed) {
						res.writeHead(200, { "Content-Type": "application/x-ndjson" });
						streamed = true;
					}
					res.write(`${JSON.stringify({ text })}\n`);
				},
				abort.signal,
				id,
			);
			if (abort.signal.aborted) return;
			// Re-verify slot & revision before committing after awaiting model output!
			const freshBook = loadBookV2(db, id);
			if (
				freshBook &&
				(freshBook.active !== startSlot ||
					(freshBook.slots[startSlot]?.rev ?? startRev) !== startRev)
			) {
				if (!streamed) res.writeHead(409, { "Content-Type": "application/json" });
				res.end(JSON.stringify({ s: freshBook.slots[freshBook.active], conflict: true, active: freshBook.active, line: "Late dialogue ignored after slot change." }));
				return;
			}
			s.rev++;
			book.slots[book.active] = s;
			saveBookV2Atomic(db, id, book);
			if (!streamed) res.writeHead(200, { "Content-Type": "application/json" });
			res.end(
				JSON.stringify({
					s,
					active: book.active,
					line: `${reply.source} · ${reply.text}`,
					hasLegacySaves: legacyExists,
					hasV2Saves: true,
					slots: slotSummariesV2(book),
				}),
			);
			return;
		}

		const prevOrigin = s.origin;
		const prevEnding = s.ending;
		const prevTwoCups = s.investigations.two_cups.status;
		const result = await handleActionV2(
			s,
			parsed.op,
			parsed as unknown as Record<string, unknown>,
		);
		s.rev++;
		book.slots[book.active] = s;
		// Checkpoint at key milestones automatically
		if (
			(!prevOrigin && s.origin) ||
			(!prevEnding && s.ending) ||
			(prevTwoCups !== "resolved" && s.investigations.two_cups.status === "resolved")
		) {
			book.checkpoints[book.active] = structuredClone(s);
		}
		saveBookV2Atomic(db, id, book);
		res.writeHead(200, { "Content-Type": "application/json" }).end(
			JSON.stringify({
				...result,
				active: book.active,
				hasLegacySaves: legacyExists,
				hasV2Saves: true,
				slots: slotSummariesV2(book),
				balances: balances(),
			}),
		);
	} catch (err) {
		if (!res.headersSent) {
			res.writeHead(400, { "Content-Type": "application/json" }).end(
				JSON.stringify({
					error: err instanceof Error ? err.message : "Bad request",
				}),
			);
		} else {
			res.end();
		}
	} finally {
		busyV2.delete(id);
	}
}
