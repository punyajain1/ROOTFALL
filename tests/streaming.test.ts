import { test } from "node:test";
import { once } from "node:events";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";

test("server streams visible text across a 429 failover and persists usage and dialogue", {
	timeout: 12000,
}, async (t) => {
	const originalEnv = process.env;
	const local = globalThis.fetch;
	process.env = {
		PORT: "0",
		SAVE: ":memory:",
		PROVIDER: "groq,gemini",
		GROQ_MODEL: "first",
		GROQ_API_KEY: "dummy-groq",
		GEMINI_API_KEY: "dummy-gemini",
		GEMINI_MODEL: "second",
		GEMINI_DAILY: "1",
	};
	t.after(() => {
		process.env = originalEnv;
		globalThis.fetch = local;
	});
	const hosts: string[] = [];
	// Hold the second SSE frame until the HTTP client actually receives the first.
	let release: () => void = () => {};
	const hold = new Promise<void>((resolve) => {
		release = resolve;
	});
	t.after(() => release());
	globalThis.fetch = async (url) => {
		const host = new URL(String(url)).hostname;
		hosts.push(host);
		if (host === "api.groq.com")
			return new Response("", {
				status: 429,
				headers: { "retry-after": "300" },
			});
		const encoder = new TextEncoder();
		function frame(content: string) {
			return encoder.encode(
				`data: ${JSON.stringify({ choices: [{ delta: { content, reasoning: "hidden reasoning" } }] })}\n\n`,
			);
		}
		return new Response(
			new ReadableStream({
				async start(controller) {
					controller.enqueue(frame("Keep"));
					await hold;
					controller.enqueue(frame(" watch."));
					controller.enqueue(
						encoder.encode(
							'data: {"choices":[],"usage":{"total_tokens":29}}\n\ndata: [DONE]\n\n',
						),
					);
					controller.close();
				},
			}),
			{ headers: { "content-type": "text/event-stream" } },
		);
	};
	// Capture the in-memory handle during schema setup without exposing a DB API.
	let db: DatabaseSync | undefined;
	const exec = DatabaseSync.prototype.exec;
	const hook = t.mock.method(
		DatabaseSync.prototype,
		"exec",
		function (this: DatabaseSync, sql: string) {
			if (sql.includes("CREATE TABLE IF NOT EXISTS inference")) db = this;
			return exec.call(this, sql);
		},
	);
	const { server } = await import("../src/server/server.ts");
	hook.mock.restore();
	t.after(() => {
		server.close();
		server.closeAllConnections();
		db?.close();
	});
	try {
		if (!server.listening) await once(server, "listening");
	} catch (e) {
		if ((e as NodeJS.ErrnoException).code === "EPERM") {
			t.skip("Loopback sockets require sandbox permission");
			return;
		}
		throw e;
	}
	const address = server.address();
	assert(address && typeof address === "object");
	const origin = `http://127.0.0.1:${address.port}`;
	function post(body?: object, cookie = "") {
		return local(`${origin}/api`, {
			method: "POST",
			headers: { origin, "content-type": "application/json", cookie },
			body: JSON.stringify(body),
			redirect: "error",
			signal: AbortSignal.timeout(5000),
		});
	}
	const first = await post();
	assert.equal(first.status, 200);
	await first.json();
	const cookie = first.headers.get("set-cookie")?.split(";")[0];
	assert(cookie);
	const talk = { op: "talk", text: "What should I do?" };
	const r = await post(talk, cookie);
	assert.equal(r.headers.get("content-type"), "application/x-ndjson");
	assert(r.body);
	const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
	const firstChunk = (await reader.read()).value;
	assert(firstChunk);
	assert.deepEqual(JSON.parse(firstChunk), { text: "Keep" });
	release();
	let rest = "";
	while (true) {
		const part = await reader.read();
		if (part.done) break;
		rest += part.value;
	}
	assert.doesNotMatch(rest, /hidden reasoning|dummy-groq|dummy-gemini/);
	const records = rest.split("\n").map((line) => JSON.parse(line));
	assert.equal(records[0].text, "Keep watch.");
	assert.match(records[1].line, /gemini\/second.*Keep watch\./);
	const state = await (await post(undefined, cookie)).json();
	assert.deepEqual(state.s.history[0], [talk.text, "Keep watch."]);
	const offline = await (await post(talk, cookie)).json();
	assert.match(offline.line, /Offline guide/);
	assert.deepEqual(hosts, [
		"api.groq.com",
		"generativelanguage.googleapis.com",
	]);
	assert(db);
	const { persistent } = await import("../src/legacy/gateway.ts");
	const recovered = persistent(db, {
		ledger: new Map(),
		save: () => {},
	}).ledger;
	assert.equal(recovered.get("gemini")?.tokens, 29);
	assert.equal(recovered.get("gemini")?.calls, 1);
	assert(Number(recovered.get("groq")?.blocked) > Date.now());
});
