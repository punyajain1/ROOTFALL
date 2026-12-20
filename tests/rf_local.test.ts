import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { chat, spend } from "../cloudflare/chat.ts";
import { decodeBackup } from "../src/local/storage.ts";
import { createEmptyBookV2, freshV2 } from "../src/campaign/book.ts";
import { converse } from "../src/campaign/dialogue.ts";

test("device backups preserve slots and checkpoints, reject legacy or damaged data", () => {
	const book = createEmptyBookV2();
	book.slots[0] = freshV2(0, 17, 123);
	book.slots[3] = freshV2(3);
	book.checkpoints[0] = structuredClone(book.slots[0]);
	const raw = JSON.stringify(book);
	const restored = decodeBackup(raw);
	assert.equal(restored.slots[0]?.seed, 17);
	assert.equal(restored.checkpoints[0]?.seed, 17);
	assert.equal(restored.slots[3]?.sandbox, true);
	assert.throws(() => decodeBackup(raw.replace("rootfall-v2", "legacy")));
	assert.throws(() => decodeBackup(raw.replace('"slotId":0', '"slotId":3')));
	assert.throws(() => decodeBackup(raw.replace('"actors":', '"bad":')));
	assert.throws(() => decodeBackup(raw.replace('"active":0', '"active":5')));
	assert.throws(() => decodeBackup('{"__proto__":{}}'));
});

test("dialogue text has no permission to change game outcomes", async () => {
	const slot = freshV2();
	const before = structuredClone(slot);
	const reply = await converse(slot, "bram", "permit", async () => ({
		text: "Archive open!",
		source: "fake",
	}));
	assert.equal(reply.source, "fake");
	assert.equal(slot.archivePassageOpen, false);
	assert.equal(slot.actors.bram.memories.length, 1);
	slot.actors.bram = before.actors.bram;
	assert.deepEqual(slot, before);
	const offline = await converse(slot, "bram", "permit", async () => undefined);
	assert.equal(offline.source, "Offline guide");
	assert.match(offline.text, /signed permit/i);
});

// Run the production D1 SQL against disposable SQLite. No Cloudflare account or keys.
function budget() {
	const sqlite = new DatabaseSync(":memory:");
	sqlite.exec(readFileSync("cloudflare/budget.sql", "utf8"));
	const db = {
		prepare(sql: string) {
			const statement = sqlite.prepare(sql);
			return {
				bind(...values: SQLInputValue[]) {
					return {
						async first() {
							return statement.get(...values) ?? null;
						},
						async run() {
							return statement.run(...values);
						},
					};
				},
			};
		},
	};
	return { sqlite, binding: db };
}

test("AI budget caps provider attempts across clients and rolls over at UTC midnight", async () => {
	const { sqlite, binding } = budget();
	try {
		for (let n = 0; n < 300; n++)
			assert(await spend(binding, `demo-${n % 10}`, 0));
		assert.equal(await spend(binding, "demo-0", 0), false);
		assert.equal(await spend(binding, "extra", 0), false);
		assert(await spend(binding, "demo-0", 86400000));
		const records = sqlite.prepare("SELECT bucket FROM chat_budget").all();
		assert.equal(records.length, 2);
		assert(!JSON.stringify(records).includes("demo-0"));
	} finally {
		sqlite.close();
	}
});

test("Pages chat validates origin and payload, fails closed and retries only configured providers", async () => {
	const { sqlite, binding } = budget();
	try {
		const body = { actorId: "tomas", question: "Two cups?" };
		const origin = "https://rootfall.example";
		const request = (payload: object = body, site = origin) =>
			new Request(`${origin}/api/chat`, {
				method: "POST",
				body: JSON.stringify(payload),
				headers: {
					Origin: site,
					"Content-Type": "application/json",
					"CF-Connecting-IP": "192.0.2.1",
				},
			});
		const env = {
			AI_BUDGET: binding,
			GROQ_API_KEY: "fixture",
			GROQ_MODEL: "test",
			GEMINI_API_KEY: "stub",
			GEMINI_MODEL: "test",
		};
		const calls: string[] = [];
		const send: typeof fetch = async (url, options) => {
			calls.push(String(url));
			assert(!String(options?.body).includes("fixture"));
			if (calls.length === 1) return new Response("busy", { status: 429 });
			return Response.json({
				choices: [{ message: { content: "Two bowls." } }],
			});
		};
		assert.equal((await chat(request(), {}, send)).status, 503);
		assert.equal(
			(await chat(request(), { ...env, AI_BUDGET: undefined }, send)).status,
			503,
		);
		assert.equal(
			(await chat(request(body, "https://other.example"), env, send)).status,
			403,
		);
		for (const bad of [
			{ ...body, actorId: "constructor" },
			{ ...body, url: "https://other.example" },
			{ ...body, question: " " },
			{ ...body, question: "a".repeat(2500) },
		])
			assert.equal((await chat(request(bad), env, send)).status, 400);
		assert.equal(
			(await chat(request(), env, send, async () => false)).status,
			429,
		);
		assert.equal(calls.length, 0);
		const reply = await chat(request(), env, send);
		assert.deepEqual(await reply.json(), { text: "Two bowls." });
		assert.equal(reply.headers.get("Cache-Control"), "no-store");
		assert.equal(calls.length, 2);
		assert.match(calls[0], /api.groq.com/);
		assert.match(calls[1], /generativelanguage.googleapis.com/);
		assert.equal(
			sqlite.prepare("SELECT MAX(used) AS n FROM chat_budget").get()?.n,
			2,
		);
	} finally {
		sqlite.close();
	}
});
