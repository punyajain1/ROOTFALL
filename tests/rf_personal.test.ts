import { test } from "node:test";
import assert from "node:assert/strict";
import { personalSession } from "../src/local/personal.ts";
import { contextFor, emptyTurn } from "../src/campaign/turn.ts";
import { freshV2 } from "../src/campaign/book.ts";
const context = contextFor(freshV2(0), "ash");
const signal = new AbortController().signal;
const key = "mock-only-example";
for (const provider of ["Groq", "Gemini"] as const)
	test(
		`${provider} personal access is direct, limited and isolated`,
		async () => {
			let calls = 0;
			const session = personalSession(
				{ provider, model: "mock", key, limit: 2 },
				async (url, opts) => {
					calls++;
					assert.equal(
						new URL(String(url)).hostname,
						provider === "Groq"
							? "api.groq.com"
							: "generativelanguage.googleapis.com",
					);
					assert.equal(
						new Headers(opts?.headers).get("Authorization"),
						`Bearer ${key}`,
					);
					assert(!String(opts?.body).includes(key));
					assert.equal(opts?.redirect, "error");
					return calls === 1
						? Response.json({
								choices: [
									{
										message: {
											content: JSON.stringify({
												...emptyTurn,
												reply: "Welcome.",
											}),
										},
									},
								],
							})
						: new Response("", { status: 429 });
				},
			);
			const ask = () => session.ask("ash", "Hello", context, signal);
			assert.equal((await ask()).text, "Welcome.");
			assert.match((await ask()).source, /Provider limit/);
			assert.match((await ask()).source, /Session limit/);
			session.disconnect();
			assert.match((await ask()).source, /Cancelled/);
			assert.equal(calls, 2);
		},
	);
