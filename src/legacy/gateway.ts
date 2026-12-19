import type { DatabaseSync } from "node:sqlite";
import { z } from "zod";

type Request = {
	npc: number;
	system: string;
	user: string;
	onText?: (text: string) => void;
	signal?: AbortSignal;
	provider?: string;
	options?: string[];
	archive?: boolean;
	cacheKey?: string;
};
type Answer = {
	tool?: "read_index";
	text: string;
	source: string;
	tokens: number;
};
const endpoint = {
	groq: "https://api.groq.com/openai/v1",
	gemini: "https://generativelanguage.googleapis.com/v1beta/openai",
	openrouter: "https://openrouter.ai/api/v1",
	ollama: "http://127.0.0.1:11434/v1",
	compatible: "https://api.openai.com/v1",
};
type Provider = keyof typeof endpoint;
type Route = {
	name: Provider;
	model: string;
	url: string;
	key: string;
	rpm: number;
	daily: number;
	tokens: number;
};

function limit(key: string, fallback: number, max: number) {
	const val = process.env[key]?.trim();
	if (!val) return fallback;
	return /^\d+$/.test(val) ? Math.min(Number(val), max) : 0;
}
function routes(npc?: number) {
	const order = [
		...new Set(
			(process.env.PROVIDER || "offline")
				.split(",")
				.map((n) => n.trim().toLowerCase()),
		),
	];
	const list: Route[] = [];
	if (order.includes("offline")) return list;
	for (const name of Object.keys(endpoint) as Provider[]) {
		if (!order.includes(name)) continue;
		const prefix = name.toUpperCase(),
			single = order.length === 1;
		const key =
			name === "ollama"
				? ""
				: process.env[`${prefix}_API_KEY`] ||
					(single && process.env.MODEL_KEY) ||
					"";
		if (!key && name !== "ollama") continue;
		const model =
			(npc !== undefined &&
				(process.env[`${prefix}_MODEL_${npc}`] ||
					(single && process.env[`MODEL_${npc}`]))) ||
			process.env[`${prefix}_MODEL`] ||
			(single && process.env.MODEL) ||
			(name === "openrouter" ? "openrouter/free" : "");
		if (!model || model.length > 150) continue;
		if (
			name === "openrouter" &&
			model !== "openrouter/free" &&
			!model.endsWith(":free")
		)
			continue;
		let url = endpoint[name];
		if (name === "compatible" && process.env.BASE_URL) {
			try {
				const parsed = new URL(process.env.BASE_URL);
				if (
					parsed.protocol !== "https:" ||
					parsed.username ||
					parsed.password ||
					parsed.search ||
					parsed.hash
				)
					continue;
				url = parsed.href.replace(/\/+$/, "");
			} catch {
				continue;
			}
		}
		list.push({
			name,
			key,
			model,
			url,
			rpm: limit(`${prefix}_RPM`, 4, 100),
			daily: limit(`${prefix}_DAILY`, 20, 10000),
			tokens: limit(`${prefix}_TOKENS`, 30000, 10000000),
		});
	}
	const preferred =
		npc === undefined ? undefined : process.env[`NPC_PROVIDER_${npc}`];
	const rank = (r: Route) =>
		r.name === preferred ? -1 : order.indexOf(r.name);
	return list.sort((a, b) => rank(a) - rank(b));
}
export function configured() {
	return routes().map((r) => r.name);
}

type Ledger = {
	day: string;
	calls: number;
	tokens: number;
	minute: number[];
	blocked: number;
};
// Quotas are process-wide across sessions. Reserve synchronously before any I/O.
function reserve(ledger: Map<Provider, Ledger>, r: Route, estimate: number) {
	const now = Date.now(),
		day = new Date(now).toISOString().slice(0, 10);
	let l = ledger.get(r.name);
	if (!l || l.day !== day) {
		l = {
			day,
			calls: 0,
			tokens: 0,
			minute: l?.minute || [],
			blocked: l?.blocked || 0,
		};
		ledger.set(r.name, l);
	}
	l.minute = l.minute.filter((time) => now - time < 60000);
	if (
		l.blocked > now ||
		l.calls >= r.daily ||
		l.minute.length >= r.rpm ||
		l.tokens + estimate > r.tokens
	)
		return;
	l.calls++;
	l.tokens += estimate;
	l.minute.push(now);
	return l;
}
const choice = z.object({
	content: z.string().max(900).nullish(),
	tool_calls: z.never().optional(),
	function_call: z.never().optional(),
});
const packet = z.object({
	error: z.never().optional(),
	choices: z
		.array(
			z.object({
				delta: choice.optional(),
				message: choice.optional(),
				finish_reason: z.string().nullish(),
			}),
		)
		.max(1),
	usage: z
		.object({ total_tokens: z.number().int().positive().optional() })
		.nullish(),
});
async function read(res: Response, req: Request) {
	if (!res.body) throw Error();
	const reader = res.body.getReader(),
		decoder = new TextDecoder();
	const sse = res.headers.get("content-type")?.includes("text/event-stream");
	let tool: "read_index" | undefined;
	let bytes = 0,
		buffer = "",
		text = "",
		done = false,
		stop = false,
		tokens = 0;
	function accept(data: string) {
		if (data === "[DONE]") {
			done = true;
			return;
		}
		const value = JSON.parse(data);
		if (
			!sse &&
			req.archive &&
			req.npc === 6 &&
			value?.choices?.[0]?.finish_reason === "tool_calls"
		) {
			const fn = z
				.object({
					choices: z.tuple([
						z.object({
							message: z.object({
								tool_calls: z.tuple([
									z.object({
										type: z.literal("function"),
										function: z.object({
											name: z.literal("read_index"),
											arguments: z.string().max(32),
										}),
									}),
								]),
							}),
						}),
					]),
				})
				.parse(value).choices[0].message.tool_calls[0].function;
			z.object({}).strict().parse(JSON.parse(fn.arguments));
			tool = fn.name;
			return;
		}
		const frame = packet.parse(value);
		const pick = frame.choices[0];
		if (pick?.finish_reason && pick.finish_reason !== "stop") throw Error();
		if (pick?.finish_reason === "stop") stop = true;
		tokens = frame.usage?.total_tokens ?? tokens;
		const piece = pick?.delta?.content ?? pick?.message?.content;
		if (piece) {
			text += piece;
			if (text.length > 900 || text.includes("\0") || text.includes("<"))
				throw Error();
			if (!req.options) req.onText?.(text);
		}
	}
	try {
		while (!done) {
			const part = await reader.read();
			bytes += part.value?.length || 0;
			if (bytes > 131072) throw Error();
			buffer += decoder.decode(part.value, { stream: !part.done });
			if (sse) {
				const lines = buffer.split("\n");
				buffer = part.done ? "" : lines.pop() || "";
				for (const line of lines) {
					if (line.startsWith("data:")) accept(line.slice(5).trim());
					if (done) break;
				}
			}
			if (part.done) break;
		}
		if (!sse) accept(buffer);
		if (tool) return { text: "", tokens, tool };
		if ((sse && !done && !stop) || !text.trim()) throw Error();
		if (req.options) {
			text = z
				.object({ decision: z.enum(req.options) })
				.strict()
				.parse(JSON.parse(text)).decision;
			req.onText?.(text);
		}
		return { text, tokens };
	} finally {
		void reader.cancel().catch(() => {});
	}
}

function cooldown(header: string | null) {
	const delay =
		header &&
		(/^\d+$/.test(header)
			? Number(header) * 1000
			: Date.parse(header) - Date.now());
	return typeof delay === "number" && delay > 0 ? delay : 60000;
}
type Account = { ledger: Map<Provider, Ledger>; save: () => void };
function account(): Account {
	return { ledger: new Map(), save: () => {} };
}
const shared = account();
export function persistent(db: DatabaseSync, a = shared) {
	db.exec(
		"CREATE TABLE IF NOT EXISTS inference(provider TEXT PRIMARY KEY, budget TEXT NOT NULL)",
	);
	for (const { provider, budget } of db
		.prepare("SELECT provider,budget FROM inference")
		.all()) {
		if (typeof provider === "string" && Object.hasOwn(endpoint, provider))
			a.ledger.set(provider as Provider, JSON.parse(String(budget)));
	}
	const update = db.prepare(
		"INSERT OR REPLACE INTO inference(provider,budget) VALUES (?,?)",
	);
	a.save = () => {
		for (const [name, data] of a.ledger) update.run(name, JSON.stringify(data));
	};
	return a;
}
export function balances() {
	return routes().map((r) => {
		const l = shared.ledger.get(r.name);
		const active = l?.day === new Date().toISOString().slice(0, 10);
		return [
			r.name,
			`${active ? l.calls : 0}/${r.daily} requests`,
			`${active ? l.tokens : 0}/${r.tokens} token budget`,
			l && l.blocked > Date.now() ? "Cooling down" : "",
		]
			.filter(Boolean)
			.join(" · ");
	});
}
const sessionCache = new Map<string, { at: number; answer: Answer }>();
const CACHE_TTL = 60000;
export function createGateway(
	send: typeof fetch,
	timeout = limit("INFERENCE_TIMEOUT_MS", 6500, 30000),
	a = account(),
) {
	const { ledger } = a;
	return async function generate(req: Request): Promise<Answer | null> {
		const opts = req.options;
		if (
			!timeout ||
			req.signal?.aborted ||
			req.system.length > 4096 ||
			req.user.length > 6144 ||
			(opts &&
				(!opts.length ||
					opts.length > 16 ||
					opts.some((o) => !o.trim() || o.length > 96)))
		)
			return null;
		// Per-session cache only (never shared across sessions, skipped for streaming/tools).
		if (req.cacheKey && !req.onText && !req.archive) {
			const hit = sessionCache.get(req.cacheKey);
			if (hit && Date.now() - hit.at < CACHE_TTL) return hit.answer;
			if (hit) sessionCache.delete(req.cacheKey);
		}
		const messages = [
			{
				role: "system",
				content:
					req.system +
					(opts
						? ` Return a JSON object with just "decision", one of ${JSON.stringify(opts)}.`
						: ""),
			},
			{ role: "user", content: req.user },
		];
		const max = 160,
			estimate = Buffer.byteLength(JSON.stringify(messages)) + max + 32;
		const overall = AbortSignal.timeout(Math.min(18000, timeout * 3));
		let attempts = 0;
		for (const r of routes(req.npc)) {
			if (req.provider !== undefined && r.name !== req.provider) continue;
			if (req.signal?.aborted || overall.aborted || attempts >= 3) break;
			const budget = reserve(ledger, r, estimate);
			if (!budget) continue;
			a.save();
			attempts++;
			const signal = AbortSignal.any([
				overall,
				AbortSignal.timeout(timeout),
				...(req.signal ? [req.signal] : []),
			]);
			let visible = false;
			try {
				const res = await send(`${r.url}/chat/completions`, {
					method: "POST",
					redirect: "error",
					signal,
					headers: {
						"Content-Type": "application/json",
						...(r.key ? { Authorization: `Bearer ${r.key}` } : {}),
					},
					body: JSON.stringify({
						model: r.model,
						max_tokens: max,
						messages,
						stream: !req.archive,
						...(req.archive && req.npc === 6
							? {
									tools: [
										{
											type: "function",
											function: {
												name: "read_index",
												description: "Consult the public royal index",
												parameters: {
													type: "object",
													properties: {},
													additionalProperties: false,
												},
											},
										},
									],
								}
							: {}),
						...(opts ? { response_format: { type: "json_object" } } : {}),
					}),
				});
				if (!res.ok) {
					const delay =
						res.status === 429 || res.headers.has("retry-after")
							? cooldown(res.headers.get("retry-after"))
							: res.status >= 500
								? 10000
								: 60000;
					budget.blocked = Math.max(budget.blocked, Date.now() + delay);
					void res.body?.cancel().catch(() => {});
					continue;
				}
				const result = await read(res, {
					...req,
					onText: (text) => {
						signal.throwIfAborted();
						visible = !!req.onText;
						req.onText?.(text);
					},
				});
				signal.throwIfAborted();
				const tokens =
					result.tokens ||
					Math.ceil(
						(JSON.stringify(messages).length + result.text.length) / 4,
					) + 12;
				if (result.tokens) budget.tokens += result.tokens - estimate;
				const answer: Answer = {
					source: `${r.name}/${r.model}`,
					text: result.text,
					tool: result.tool,
					tokens,
				};
				if (req.cacheKey && !req.onText && !req.archive && !result.tool) {
					if (sessionCache.size >= 64) {
						const oldest = sessionCache.keys().next().value;
						if (oldest) sessionCache.delete(oldest);
					}
					sessionCache.set(req.cacheKey, { at: Date.now(), answer });
				}
				return answer;
			} catch {
				if (req.signal?.aborted || visible) return null;
				budget.blocked = Math.max(budget.blocked, Date.now() + 5000);
			} finally {
				a.save();
			}
		}
		return null;
	};
}
export const generate = createGateway(fetch, undefined, shared);

/**
 * Optional neural embedding hook for Ollama or trusted HTTPS OpenAI-compatible
 * endpoints. Returns null when unconfigured so knowledge.ts stays 100% offline.
 */
export async function embedRemote(
	text: string,
	send: typeof fetch = fetch,
): Promise<number[] | null> {
	const kind = process.env.EMBEDDING_PROVIDER?.trim().toLowerCase();
	const model = process.env.EMBEDDING_MODEL?.trim();
	if (!kind || kind === "offline" || !model || !text.trim()) return null;
	let url = "";
	let key = "";
	if (kind === "ollama") url = "http://127.0.0.1:11434/v1/embeddings";
	else if (kind === "compatible" && process.env.BASE_URL) {
		try {
			const parsed = new URL(process.env.BASE_URL);
			if (parsed.protocol !== "https:" || parsed.username || parsed.password)
				return null;
			url = `${parsed.href.replace(/\/+$/, "")}/embeddings`;
			key = process.env.COMPATIBLE_API_KEY || "";
		} catch {
			return null;
		}
	} else return null;
	try {
		const res = await send(url, {
			method: "POST",
			redirect: "error",
			signal: AbortSignal.timeout(4000),
			headers: {
				"Content-Type": "application/json",
				...(key ? { Authorization: `Bearer ${key}` } : {}),
			},
			body: JSON.stringify({ model, input: text.slice(0, 512) }),
		});
		if (!res.ok) return null;
		const json = (await res.json()) as {
			data?: { embedding?: unknown }[];
		};
		const vec = json.data?.[0]?.embedding;
		return Array.isArray(vec) && vec.every((n) => typeof n === "number")
			? vec
			: null;
	} catch {
		return null;
	}
}
