import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";

test("server /api/v2 enforces allowlist, guards, revision conflict, fast travel, and session isolation", async () => {
	const child = spawn(process.execPath, ["src/server/server.ts"], {
		env: { ...process.env, SAVE: ":memory:", PORT: "4199", PROVIDER: "offline" },
		stdio: ["ignore", "pipe", "inherit"],
	});
	try {
		const [chunk] = await once(child.stdout, "data");
		const baseUrl = String(chunk).trim();
		const headers = {
			Origin: baseUrl,
			"Content-Type": "application/json",
		};

		// Server-only modules MUST NOT be served to browsers!
		for (const priv of [
			"/src/server/rf_store.ts",
			"/src/server/rf_engine.ts",
			"/src/server/rf_api_v2.ts",
			"/src/server/rf_ink_v2.ts",
			"/src/server/rf_agents_v2.ts",
			"/rf_store.ts",
			"/rf_engine.ts",
			"/rf_api_v2.ts",
			"/rf_ink_v2.ts",
			"/rf_agents_v2.ts",
		]) {
			const r = await fetch(`${baseUrl}${priv}`);
			assert.notEqual(r.status, 200, `Private module leaked: ${priv}`);
		}

		// Public browser module IS served
		assert.equal((await fetch(`${baseUrl}/src/client/rf_game.ts`)).status, 200);

		// Missing Origin rejected
		assert.equal(
			(
				await fetch(`${baseUrl}/api/v2`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ op: "load" }),
				})
			).status,
			403,
		);

		// Fresh passive load keeps Continue disabled (hasV2Saves=false)
		const load1 = await fetch(`${baseUrl}/api/v2`, {
			method: "POST",
			headers,
			body: JSON.stringify({ op: "load" }),
		});
		const cookie1 = load1.headers.get("set-cookie")?.split(";")[0] || "";
		const j1 = (await load1.json()) as { hasV2Saves: boolean; s: { rev: number } };
		assert.equal(j1.hasV2Saves, false);

		// Start New Game in session 1
		const ng = await fetch(`${baseUrl}/api/v2`, {
			method: "POST",
			headers: { ...headers, Cookie: cookie1 },
			body: JSON.stringify({ op: "new_game", slotId: 0 }),
		});
		const jNg = (await ng.json()) as { hasV2Saves: boolean; s: { rev: number } };
		assert.equal(jNg.hasV2Saves, true);

		// Stale expectedRev rejected with 409 Conflict
		const stale = await fetch(`${baseUrl}/api/v2`, {
			method: "POST",
			headers: { ...headers, Cookie: cookie1 },
			body: JSON.stringify({
				op: "set_theory",
				theory: "forbidden_outsider",
				expectedRev: 999,
			}),
		});
		assert.equal(stale.status, 409);

		// Undiscovered fast travel denied in Story slot 0
		const ftDenied = await fetch(`${baseUrl}/api/v2`, {
			method: "POST",
			headers: { ...headers, Cookie: cookie1 },
			body: JSON.stringify({
				op: "fast_travel",
				locationId: "clock_tower",
				expectedRev: jNg.s.rev,
			}),
		});
		const jFt = (await ftDenied.json()) as { line: string };
		assert.match(jFt.line, /Denied/i);

		// Separate session 2 sees NO session 1 state!
		const s2 = await fetch(`${baseUrl}/api/v2`, {
			method: "POST",
			headers,
			body: JSON.stringify({ op: "load" }),
		});
		const j2 = (await s2.json()) as { hasV2Saves: boolean };
		assert.equal(j2.hasV2Saves, false);
	} finally {
		child.kill();
	}
});
