import assert from "node:assert/strict";
import { test, beforeEach, afterEach } from "node:test";
import { configured, createGateway } from "../src/legacy/gateway.ts";
const req = { npc: 0, user: "What is wax?", system: "Answer briefly." };
const original = process.env;
beforeEach(() => {
	process.env = {
		PROVIDER: "groq,gemini,openrouter,ollama,compatible",
		GROQ_API_KEY: "g",
		GEMINI_API_KEY: "a",
		OPENROUTER_API_KEY: "r",
		COMPATIBLE_API_KEY: "c",
		GROQ_MODEL: "groq-mini",
		GEMINI_MODEL: "flash",
		OLLAMA_MODEL: "tiny",
		COMPATIBLE_MODEL: "mini",
	};
});
afterEach(() => {
	process.env = original;
});
function complete(content = "A candle melts.") {
	return Response.json({
		choices: [{ message: { content } }],
		usage: { total_tokens: 47 },
	});
}
test("offline, missing key, non-free router and unsafe compatible host skip network", async () => {
	const fake = createGateway(async () => {
		throw Error();
	});
	process.env.PROVIDER = "offline";
	assert.equal(await fake(req), null);
	process.env.PROVIDER = "groq,openrouter,compatible";
	process.env.OPENROUTER_MODEL = "paid";
	process.env.BASE_URL = "http://local";
	process.env.MODEL_KEY = "legacy";
	delete process.env.GROQ_API_KEY;
	assert.deepEqual(configured(), []);
});
test("all provider pins isolate keys, endpoint, model and redirect policy", async () => {
	const seen: string[][] = [];
	const fake = createGateway(async (url, o) => {
		seen.push([
			new URL(String(url)).hostname,
			new Headers(o?.headers).get("Authorization") || "",
			JSON.parse(String(o?.body)).model,
			String(o?.redirect),
		]);
		return complete();
	});
	for (const provider of configured())
		assert.equal((await fake({ ...req, provider }))?.tokens, 47);
	assert.deepEqual(seen, [
		["api.groq.com", "Bearer g", "groq-mini", "error"],
		["generativelanguage.googleapis.com", "Bearer a", "flash", "error"],
		["openrouter.ai", "Bearer r", "openrouter/free", "error"],
		["127.0.0.1", "", "tiny", "error"],
		["api.openai.com", "Bearer c", "mini", "error"],
	]);
});
test("429 moves to next provider and honors cooldown, quota and per-NPC routing", async () => {
	process.env.NPC_PROVIDER_0 = "gemini";
	process.env.GROQ_MODEL_0 = "scribe";
	process.env.GROQ_DAILY = "1";
	process.env.OPENROUTER_TOKENS = "1";
	process.env.OLLAMA_RPM = "1";
	const seen: string[] = [];
	const fake = createGateway(async (_, o) => {
		const model = JSON.parse(String(o?.body)).model;
		seen.push(model);
		return model === "flash"
			? new Response("", { status: 429, headers: { "Retry-After": "60" } })
			: complete();
	});
	for (let i = 0; i < 3; i++) await fake(req);
	assert.deepEqual(seen, ["flash", "scribe", "tiny", "mini"]);
});
test("stream handles fragmented unicode, comments and isolated reasoning", async () => {
	const encoded = new TextEncoder().encode(
		': keep-alive\r\ndata: {"choices":[{"delta":{"content":"✦","reasoning":"private"}}]}\n\ndata: {"choices":[{"delta":{"content":" fin"}}]}\n\ndata: [DONE]\n\n',
	);
	const chunks: string[] = [];
	const fake = createGateway(
		async () =>
			new Response(
				new ReadableStream({
					start(c) {
						for (const n of encoded) c.enqueue(Uint8Array.of(n));
						c.close();
					},
				}),
				{ headers: { "Content-Type": "text/event-stream" } },
			),
	);
	const answer = await fake({ ...req, onText: (t) => chunks.push(t) });
	assert.equal(answer?.text, "✦ fin");
	assert.deepEqual(chunks, ["✦", "✦ fin"]);
});
test("malformed or truncated data and unknown decisions fail closed", async () => {
	for (const r of [
		complete("X".repeat(901)),
		complete("<think>hidden</think>"),
		complete('{"decision":"other"}'),
		new Response('data: {"choices":[{"delta":{"content":"ok"}}]}\n', {
			headers: { "Content-Type": "text/event-stream" },
		}),
	]) {
		const fake = createGateway(async () => r);
		assert.equal(
			await fake({ ...req, provider: "gemini", options: ["allow", "deny"] }),
			null,
		);
	}
	const fake = createGateway(async () => complete('{"decision":"deny"}'));
	assert.equal(
		(await fake({ ...req, options: ["allow", "deny"] }))?.text,
		"deny",
	);
});
test("caller abort and per-route timeout do not generate extra calls", async () => {
	let calls = 0;
	const fake = createGateway(async (_, opts) => {
		calls++;
		return new Promise<Response>((_, reject) => {
			const timer = setTimeout(reject, 100);
			opts?.signal?.addEventListener("abort", () => {
				clearTimeout(timer);
				reject(Error());
			});
		});
	}, 10);
	assert.equal(await fake({ ...req, signal: AbortSignal.abort() }), null);
	assert.equal(calls, 0);
	assert.equal(await fake({ ...req, provider: "groq" }), null);
	assert.equal(calls, 1);
});

import { DatabaseSync } from "node:sqlite";
import { persistent } from "../src/legacy/gateway.ts";
test("a new gateway on the same SQLite database retains its allowance", async () => {
	const db = new DatabaseSync(":memory:");
	process.env.GROQ_DAILY = "1";
	let calls = 0;
	const reopen = () =>
		createGateway(
			async () => {
				calls++;
				return complete();
			},
			500,
			persistent(db, { ledger: new Map(), save: () => {} }),
		);
	const pinned = { ...req, provider: "groq" };
	assert.equal((await reopen()(pinned))?.tokens, 47);
	assert.equal(await reopen()(pinned), null);
	assert.equal(calls, 1);
	db.close();
});
test("only the exact no-argument archive capability can be proposed", async () => {
	let name = "read_index";
	let args = "{}";
	const model = createGateway(async (_, o) => {
		const payload = JSON.parse(String(o?.body));
		assert.equal(payload.tools[0].function.name, "read_index");
		return Response.json({
			choices: [
				{
					finish_reason: "tool_calls",
					message: {
						content: null,
						tool_calls: [
							{ type: "function", function: { name, arguments: args } },
						],
					},
				},
			],
		});
	});
	const prompt = { ...req, npc: 6, archive: true, provider: "groq" };
	assert.equal((await model(prompt))?.tool, "read_index");
	args = '{"target":"gate"}';
	assert.equal(await model(prompt), null);
	args = "{}";
	name = "grant_entry";
	assert.equal(await model({ ...prompt, provider: "gemini" }), null);
});
