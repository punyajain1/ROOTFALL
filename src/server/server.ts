import { hearBell } from "../legacy/bell.ts";
import { persistent, balances } from "../legacy/gateway.ts";
import { handleApiV2 } from "./rf_api_v2.ts";
import { initStoreV2 } from "./rf_store.ts";
import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { z } from "zod";
import { fresh, move, nearest, type State } from "../legacy/world.ts";
import { invoke } from "../legacy/quest.ts";
import { doorstep, investigate, travel, train, benchmark } from "../legacy/story.ts";
import { search, graph } from "../legacy/knowledge.ts";
import { restore, advance } from "../legacy/simulation.ts";
import { talk } from "../legacy/agents.ts";
const port = Number(process.env.PORT || 4173);
const db = new DatabaseSync(process.env.SAVE || "world.sqlite");
persistent(db);
initStoreV2(db);
db.exec("CREATE TABLE IF NOT EXISTS saves(id TEXT PRIMARY KEY, data TEXT)");
const files = new Map<string, [string, string]>();
files.set("/lantern.svg", [
	"image/svg+xml",
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#252021" d="M16 0 29 10v17L16 32 3 27V10Z"/><path fill="#ffc65a" d="M16 5 23 16 16 27 9 16Z"/></svg>',
]);
for (const path of [
	"index.html",
	"src/legacy/game.ts",
	"src/legacy/world.ts",
	"src/legacy/estates.ts",
	"src/legacy/chunks.ts",
	"src/legacy/geography.ts",
	"src/legacy/hud.ts",
	"src/legacy/art.ts",
	"src/legacy/textures.ts",
	"src/legacy/post.ts",
	"src/legacy/audio.ts",
	"src/legacy/controls.ts",
	"src/legacy/voice.ts",
	"src/legacy/scrolls.ts",
	"src/legacy/sandbox_lab.ts",
	"src/legacy/atlas.ts",
	"src/legacy/trials.ts",
	"src/legacy/relics.ts",
	"src/legacy/content.ts",
	"src/legacy/regions.ts",
	"src/legacy/modes.ts",
	"src/legacy/sight.ts",
	"src/legacy/interface.ts",
	"src/legacy/routines.ts",
	"src/shared/rf_types.ts",
	"src/shared/rf_seed.ts",
	"src/shared/rf_world_map.ts",
	"src/shared/rf_catalog.ts",
	"src/shared/rf_dominion.ts",
	"src/shared/rf_court.ts",
 "src/shared/rf_specialists.ts",
	"src/shared/rf_movement.ts",
	"src/shared/rf_npc_sim.ts",
	"src/shared/rf_graphics.ts",
	"src/client/rf_textures_ext.ts",
	"src/client/rf_buildings.ts",
	"src/client/rf_chunks_v2.ts",
	"src/client/rf_map_ui.ts",
	"src/client/rf_journal_ui.ts",
	"src/client/rf_character_select.ts",
	"src/client/rf_intro.ts",
	"src/client/rf_home.ts",
	"src/client/rf_inspect.ts",
	"src/client/rf_sky.ts",
	"src/client/rf_terrain.ts",
	"src/client/rf_terrain_worker.ts",
	"src/client/rf_transport.ts",
	"src/client/rf_game.ts",
	"three.module.js",
	"three.core.js",
]) {
	const data = readFileSync(
		(path.endsWith(".js") ? "node_modules/three/build/" : "") + path,
		"utf8",
	);
	files.set(path === "index.html" ? "/" : `/${path}`, [
		path.endsWith("html") ? "text/html" : "text/javascript",
		path.endsWith(".ts") ? stripTypeScriptTypes(data) : data,
	]);
}
for (const rel of [
	"geometries/RoundedBoxGeometry.js",
	"postprocessing/SMAAPass.js",
	"shaders/SMAAShader.js",
	"postprocessing/EffectComposer.js",
	"postprocessing/RenderPass.js",
	"postprocessing/UnrealBloomPass.js",
	"postprocessing/OutputPass.js",
	"postprocessing/ShaderPass.js",
	"postprocessing/MaskPass.js",
	"postprocessing/Pass.js",
	"shaders/CopyShader.js",
	"shaders/FXAAShader.js",
	"shaders/LuminosityHighPassShader.js",
	"shaders/OutputShader.js",
]) {
	files.set(`/three/${rel}`, [
		"text/javascript",
		readFileSync(`node_modules/three/examples/jsm/${rel}`, "utf8"),
	]);
}
files.set("/n8ao.js", ["text/javascript", readFileSync("node_modules/n8ao/dist/N8AO.js", "utf8")]);
files.set("/postprocessing.js", ["text/javascript", readFileSync("node_modules/postprocessing/build/index.js", "utf8")]);
const request = z.discriminatedUnion("op", [
	z.object({
		op: z.literal("walk"),
		steps: z
			.array(z.tuple([z.number(), z.number()]))
			.min(1)
			.max(20),
	}),
	z.object({
		op: z.literal("tool"),
		name: z.string().regex(/^[a-z0-9_]{1,28}$/),
	}),
	z.object({ op: z.literal("talk"), text: z.string().trim().min(1).max(240) }),
	z.object({ op: z.literal("bell"), id: z.number().int().min(-1).max(1) }),
	z.object({ op: z.literal("reset") }),
	z.object({ op: z.literal("outside") }),
	z.object({ op: z.literal("begin") }),
	z.object({
		op: z.literal("investigate"),
		id: z.number().int().min(9).max(10),
	}),
	z.object({ op: z.literal("rewind") }),
	z.object({ op: z.literal("slot"), id: z.number().int().min(0).max(3) }),
	z.object({ op: z.literal("travel"), id: z.number().int().min(0).max(8) }),
	z.object({ op: z.literal("skill"), id: z.number().int().min(0).max(6) }),
	z.object({ op: z.literal("query"), q: z.string().max(200) }),
	z.object({ op: z.literal("benchmark"), id: z.number().int().min(0).max(11) }),
	z.object({
		op: z.literal("ingest"),
		title: z.string().trim().min(1).max(70),
		body: z.string().trim().min(1).max(1024),
		links: z.array(z.string().trim().max(48)).max(6).default([]),
	}),
]);
const busy = new Set<string>();
let minute = 0,
	count = 0,
	calls = 0;
const budgets = new Map<string, number>();
export const server = createServer(
	{ requestTimeout: 5000 },
	async (req, res) => {
		const host = req.headers.host,
			localPort = req.socket.localPort;
		if (
			![`localhost:${localPort}`, `127.0.0.1:${localPort}`].includes(host || "")
		)
			return res.writeHead(403).end();
		res.setHeader("Cache-Control", "no-store");
		res.setHeader("X-Content-Type-Options", "nosniff");
		res.setHeader("Referrer-Policy", "no-referrer");
		res.setHeader("Permissions-Policy", "microphone=(self)");
		res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
		res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
		res.setHeader(
			"Content-Security-Policy",
			"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-ancestors 'none'",
		);
		const file = files.get(req.url || "");
		if (file)
			return res.writeHead(200, { "Content-Type": file[0] }).end(file[1]);
		if (req.url === "/api/v2")
			return handleApiV2(db, req, res, host || "");
		if (
			req.url !== "/api" ||
			req.method !== "POST" ||
			req.headers.origin !== `http://${host}` ||
			req.headers["content-type"] !== "application/json"
		)
			return res.writeHead(403).end();
		if (Date.now() - minute > 60000) {
			minute = Date.now();
			count = calls = 0;
			budgets.clear();
		}
		if (++count > 1800) return res.writeHead(429).end();
		let id =
			req.headers.cookie?.match(
				/(?:^|; )rootfall=([a-f0-9]{48})(?:;|$)/,
			)?.[1] || "";
		const row = db.prepare("SELECT data FROM saves WHERE id=?").get(id);
		if (!row) {
			if (Number(db.prepare("SELECT count(*) n FROM saves").get()?.n) >= 500)
				return res.writeHead(503).end();
			id = randomBytes(24).toString("hex");
			res.setHeader(
				"Set-Cookie",
				`rootfall=${id}; HttpOnly; SameSite=Strict; Max-Age=31536000; Path=/`,
			);
		}
		if (busy.has(id)) return res.writeHead(409).end();
		busy.add(id);
		try {
			let data = "";
			for await (const b of req) {
				data += b;
				if (data.length > 4096) throw Error();
			}
			const raw = row ? JSON.parse(String(row.data)) : fresh();
			const book: { active: number; slots: State[]; checkpoints?: State[] } =
				raw.slots ? raw : { active: 0, slots: [raw] };
			let s = restore(book.slots[book.active] ?? {}, fresh());
			let stream = false;
			let extra = {};
			book.checkpoints ??= [];
			const before = s.chapter;
			let dirty = !row || advance(s);
			let line = "";
			let parsedOp = "";
			if (data) {
				if (!row) throw Error();
				const r = request.parse(JSON.parse(data)),
					i = nearest(s);
				parsedOp = r.op;
				if (r.op === "walk") {
					dirty = true;
					for (const [x, z] of r.steps) {
						if (Math.hypot(x, z) > 0.321) throw Error();
						move(s, x, z, s.stage >= 3);
					}
				} else if (r.op === "bell") {
					const scene = hearBell(s, r.id);
					line = scene.line;
					extra = { choices: scene.choices };
					dirty ||= r.id !== -1;
				} else if (r.op === "outside") {
					dirty = true;
					doorstep(s);
				} else if (r.op === "investigate") {
					dirty = true;
					line = investigate(s, r.id);
				} else if (r.op === "begin") {
					if (s.stage || s.chapter || s.unbound || s.items.length || s.region)
						throw Error();
					dirty = true;
					s.unbound = true;
					s.x = 0;
					s.z = 33;
				} else if (r.op === "reset") {
					dirty = true;
					s = fresh();
					book.checkpoints[book.active] = fresh();
				} else if (r.op === "rewind") {
					dirty = true;
					s = restore(book.checkpoints[book.active] ?? {}, fresh());
				} else if (r.op === "slot") {
					dirty = true;
					book.active = r.id;
					s = restore(book.slots[r.id] ?? {}, fresh());
					if (!book.slots[r.id] && r.id !== 3) {
						s.z = 33;
						s.unbound = true;
					}
				} else if (r.op === "travel") {
					dirty = true;
					travel(s, r.id);
				} else if (r.op === "skill") {
					dirty = true;
					train(s, r.id);
				} else if (r.op === "ingest") {
					// Custom Creator Mode scrolls only enter Sandbox Slot 3.
					dirty = true;
					book.active = 3;
					s = restore(book.slots[3] ?? {}, fresh());
					s.sandbox = true;
					const filtered = s.customScrolls.filter((c) => c.title !== r.title);
					s.customScrolls = [
						{ title: r.title, body: r.body, links: r.links.filter(Boolean) },
						...filtered,
					].slice(0, 6);
					s.events = [`Scroll staged · ${r.title}`, ...s.events].slice(0, 96);
					line = `Staged “${r.title}” into Sandbox Knowledge Lens.`;
				} else if (r.op === "query")
					extra = {
						balances: balances(),
						edges: graph(s),
						results: search(s, r.q),
						slots: [0, 1, 2, 3].map((k) => {
							const slot = book.slots[k];
							if (!slot)
								return {
									id: k,
									empty: true,
									chapter: 0,
									region: 0,
									ending: "",
									sandbox: k === 3,
								};
							return {
								id: k,
								empty: false,
								chapter: slot.chapter || 0,
								region: slot.region || 0,
								ending: slot.ending || "",
								sandbox: k === 3,
							};
						}),
					};
				else if (r.op === "benchmark") {
					calls += 3;
					if (calls > 12) return res.writeHead(429).end();
					line = await benchmark(r.id);
				} else {
					const n = (budgets.get(id) || 0) + 1;
					budgets.set(id, n);
					if (n > 90) return res.writeHead(429).end();
					dirty = true;
					if (r.op === "talk") {
						const abort = new AbortController();
						res.on("close", () => abort.abort());
						line = await talk(
							s,
							i,
							r.text,
							(text) => {
								if (!stream) {
									res.writeHead(200, {
										"Content-Type": "application/x-ndjson",
									});
									stream = true;
								}
								res.write(`${JSON.stringify({ text })}\n`);
							},
							abort.signal,
							id,
						);
						if (abort.signal.aborted) return;
					} else line = await invoke(s, i, r.name);
				}
			}
			if (parsedOp === "tool" && s.chapter === before + 1)
				book.checkpoints[book.active] = s;
			s.sandbox = book.active === 3;
			if (dirty && parsedOp && parsedOp !== "query" && parsedOp !== "benchmark")
				s.rev = (s.rev || 0) + 1;
			book.slots[book.active] = s;
			if (dirty)
				db.prepare("INSERT OR REPLACE INTO saves VALUES (?,?)").run(
					id,
					JSON.stringify(book),
				);
			if (!stream) res.writeHead(200, { "Content-Type": "application/json" });
			res.end(JSON.stringify({ s, line, active: book.active, ...extra }));
		} catch {
			if (!res.headersSent) res.writeHead(400);
			res.end();
		} finally {
			busy.delete(id);
		}
	},
).listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port}`));
