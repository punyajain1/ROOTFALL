import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { build } from "esbuild";

// Exercise the packaged Function in workerd. All outbound fetches terminate in this fixture.
const wrapper = await build({
	stdin: {
		contents:
			'import {onRequest} from "./dist/functions/api/chat.js"; export default {fetch(request,env){return onRequest({request,env})}}',
		resolveDir: process.cwd(),
	},
	bundle: true,
	format: "esm",
	platform: "browser",
	write: false,
});
const calls = [];
const mf = new Miniflare(
	convertV4MiniflareOptions({
		modules: true,
		compatibilityDate: "2026-05-01",
		host: "127.0.0.1",
		script: wrapper.outputFiles[0].text,
		bindings: {
			GROQ_API_KEY: "fixture",
			GROQ_MODEL: "test",
			GEMINI_API_KEY: "fixture",
			GEMINI_MODEL: "test",
		},
		d1Databases: ["AI_BUDGET"],
		outboundService: async (r) => {
			calls.push(new URL(r.url).hostname);
			return new Response(
				JSON.stringify({ choices: [{ message: { content: "Two meals." } }] }),
				{ status: calls.length === 1 ? 429 : 200 },
			);
		},
	}),
);
try {
	const db = await mf.getD1Database("AI_BUDGET");
	await db.prepare(readFileSync("dist/budget.sql", "utf8")).run();
	const invoke = () =>
		mf.dispatchFetch("https://rootfall.example/api/chat", {
			method: "POST",
			headers: {
				Origin: "https://rootfall.example",
				"CF-Connecting-IP": "192.0.2.1",
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ actorId: "tomas", question: "Cups?" }),
		});
	const res = await invoke();
	assert.deepEqual(await res.json(), { text: "Two meals." });
	assert.equal(res.status, 200);
	assert.deepEqual(calls, [
		"api.groq.com",
		"generativelanguage.googleapis.com",
	]);
	await db
		.prepare("UPDATE chat_budget SET used=30 WHERE bucket LIKE '%/ip/%'")
		.run();
	assert.equal((await invoke()).status, 429);
	assert.equal(calls.length, 2);
	console.log("workerd + local D1 OK");
} finally {
	await mf.dispose();
}
