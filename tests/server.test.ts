import { test } from "node:test";
import { once } from "node:events";
import assert from "node:assert/strict";

test("server enforces host/origin/content-type/size/walk/tool guards, slots and session isolation", {
	timeout: 10000,
}, async (t) => {
	const originalEnv = process.env;
	process.env = {
		...originalEnv,
		PORT: "0",
		SAVE: ":memory:",
		PROVIDER: "offline",
	};
	t.after(() => {
		process.env = originalEnv;
	});
	const { server } = await import("../src/server/server.ts");
	t.after(() => {
		server.close();
		server.closeAllConnections();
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
	const addr = server.address();
	assert(addr && typeof addr === "object");
	const base = `http://127.0.0.1:${addr.port}`;
	const post = (
		body: string | object | undefined,
		headers: Record<string, string> = {},
	) =>
		fetch(`${base}/api`, {
			method: "POST",
			headers: {
				origin: base,
				"content-type": "application/json",
				...headers,
			},
			body: typeof body === "string" ? body : JSON.stringify(body),
		});

	// Origin & content-type guards + security headers + postprocessing asset
	assert.equal(
		(await post(undefined, { origin: "http://evil.example" })).status,
		403,
	);
	assert.equal(
		(await post(undefined, { "content-type": "text/plain" })).status,
		403,
	);
	assert.equal((await fetch(`${base}/nonexistent`)).status, 403);
	const bloomAsset = await fetch(
		`${base}/three/postprocessing/EffectComposer.js`,
	);
	assert.equal(bloomAsset.status, 200);
	assert.equal(bloomAsset.headers.get("x-content-type-options"), "nosniff");
	assert.equal(bloomAsset.headers.get("referrer-policy"), "no-referrer");
	assert.equal(
		bloomAsset.headers.get("permissions-policy"),
		"microphone=(self)",
	);

	// Create session A
	const aInit = await post(undefined);
	assert.equal(aInit.status, 200);
	const cookieA = aInit.headers.get("set-cookie")?.split(";")[0] || "";
	assert(cookieA);

	// Oversized body, invalid step, unknown tool
	assert.equal((await post("A".repeat(5000), { cookie: cookieA })).status, 400);
	assert.equal(
		(await post({ op: "walk", steps: [[0, -1]] }, { cookie: cookieA })).status,
		400,
	);
	assert.equal(
		(await post({ op: "tool", name: "not_a_tool" }, { cookie: cookieA }))
			.status,
		400,
	);

	// Query returns balances, edges, results, and 4 slot summaries
	const qRes = await (
		await post({ op: "query", q: "wax" }, { cookie: cookieA })
	).json();
	assert(Array.isArray(qRes.balances));
	assert(Array.isArray(qRes.edges));
	assert(Array.isArray(qRes.results));
	assert.equal(qRes.slots.length, 4);
	assert.equal(qRes.slots[0].empty, false);
	assert.equal(qRes.slots[1].empty, true);

	const bell = (id: number) => post({ op: "bell", id }, { cookie: cookieA });
	assert.equal((await bell(1)).status, 400);
	await post({ op: "tool", name: "read_letter" }, { cookie: cookieA });
	assert.equal((await bell(2)).status, 400);
	assert.equal((await (await bell(-1)).json()).choices.length, 2);
	assert.match((await (await bell(1)).json()).line, /runner comes back/);
	assert.equal((await bell(0)).status, 400);
	// Mutate session A and verify session B stays isolated
	await post(
		{ op: "talk", text: "Secret sapphire phrase" },
		{ cookie: cookieA },
	);
	const bInit = await post(undefined);
	const bData = await bInit.json();
	assert.deepEqual(bData.s.history[0], []);
	assert.equal(bData.s.bellChoice, -1);

	// Slot switching keeps story 1 and sandbox distinct
	const sandbox = await (
		await post({ op: "slot", id: 3 }, { cookie: cookieA })
	).json();
	assert.equal(sandbox.active, 3);
	assert.equal(sandbox.s.bellChoice, -1);
	assert.equal(sandbox.s.sandbox, true);
	const back = await (
		await post({ op: "slot", id: 0 }, { cookie: cookieA })
	).json();
	assert.equal(back.active, 0);
	assert.match(back.s.history[0][0], /sapphire/);
	assert.equal(back.s.customScrolls.length, 0);

	// Ingest stages synthetic scroll ONLY into Sandbox Slot 3.
	const staged = await (
		await post(
			{
				op: "ingest",
				title: "Amber harvest",
				body: "Limit grants to one named visitor.",
				links: ["Mira"],
			},
			{ cookie: cookieA },
		)
	).json();
	assert.equal(staged.active, 3);
	assert.equal(staged.s.sandbox, true);
	assert.equal(staged.s.customScrolls[0].title, "Amber harvest");
	const storyCheck = await (
		await post({ op: "slot", id: 0 }, { cookie: cookieA })
	).json();
	assert.equal(storyCheck.s.customScrolls.length, 0);
	assert.equal(storyCheck.s.bellChoice, 1);
});
