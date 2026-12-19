import { campaign, regions, solutions } from "../src/legacy/content.ts";
import { sites } from "../src/legacy/geography.ts";
import { places, valid } from "../src/legacy/world.ts";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const browser = await chromium.launch({
	channel: "chrome",
	args: ["--enable-unsafe-swiftshader"],
});
try {
	const page = await browser.newPage({
		hasTouch: true,
		viewport: { width: 1280, height: 800 },
	});
	page.on("console", (m) => {
		if (m.type() === "error") {
			console.error(m.text().slice(-300));
			errors.push(m.text());
		}
	});
	page.setDefaultTimeout(20000);
	const errors: string[] = [];
	page.on("pageerror", (e) => {
		console.error(e.message);
		errors.push(e.message);
	});
	page.on("response", (r) => {
		if (r.status() >= 400)
			errors.push(`${r.status()} ${new URL(r.url()).pathname}`);
	});
	page.on("requestfailed", (r) => {
		if (r.failure()?.errorText !== "net::ERR_ABORTED")
			errors.push(new URL(r.url()).pathname);
	});
	await page.goto("http://127.0.0.1:4198");
	await page.waitForSelector("#continue");
	await page.waitForTimeout(900);
	await page.screenshot({ path: "title.png" });
	await page.setViewportSize({ width: 390, height: 844 });
	await page.screenshot({ path: "portrait.png" });
	await page.getByRole("button", { name: "New Game" }).tap();
	await page.setViewportSize({ width: 844, height: 390 });
	await page.getByText("Enter Aethermoor").tap();
	await page.getByText("The Outskirts", { exact: true }).waitFor();
	await page.waitForTimeout(520);
	await page.screenshot({ path: "landscape.png" });
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.waitForTimeout(350);
	await page.screenshot({ path: "outskirts.png" });
	await page.keyboard.press("n");
	await page.keyboard.down("w");
	await page.waitForFunction(() => document.body.dataset.cell === "0,1");
	await page.keyboard.up("w");
	await page.screenshot({ path: "bridge.png" });
	await page.keyboard.down("w");
	await page.locator("#prompt").filter({ hasText: "Elowen" }).waitFor();
	await page.keyboard.up("w");
	assert.equal(await page.locator("body").getAttribute("data-chunks"), "25");
	assert(
		Number(await page.locator("body").getAttribute("data-released")) >= 10,
	);
	await page.waitForSelector("#prompt");
	await page.waitForTimeout(600);
	await page.screenshot({ path: "village.png" });
	console.log(
		"Village rAF (30 intervals)",
		await page.evaluate(async () => {
			const start = performance.now();
			for (let n = 0; n < 30; n++) await new Promise(requestAnimationFrame);
			return Math.round(30000 / (performance.now() - start));
		}),
	);
	await page.keyboard.press("p");
	await page.getByText("Model allowances", { exact: true }).click();
	await page.getByText(/Offline guide/).waitFor();
	await page.getByRole("button", { name: "Back", exact: true }).click();
	await page.getByText("Save slots", { exact: true }).click();
	await page.getByText(/Story 1/).waitFor();
	await page.getByText(/Story 2 · Empty/).waitFor();
	await page.getByRole("button", { name: "Back", exact: true }).click();
	await page.getByText("Hall of Trials", { exact: true }).click();
	await page.getByText("Guardrail Lab", { exact: true }).click();
	await page.getByRole("button", { name: "Run test", exact: true }).click();
	await page.getByText(/HELD/).waitFor();
	await page.getByRole("button", { name: "Back to hall", exact: true }).click();
	await page.getByText("Scroll Inspector", { exact: true }).click();
	await page.getByText("The Forged Decree", { exact: true }).click();
	await page.locator("#body canvas").waitFor();
	await page.getByRole("button", { name: "Back to hall", exact: true }).click();
	await page.getByText("Defender Mode", { exact: true }).click();
	await page.keyboard.press("Escape");

	const click = async (name: string) =>
		page.getByRole("button", { name, exact: true }).click();
	const press = async (k: string) => page.keyboard.press(k);
	await press("f");
	await page.locator("form").waitFor();
	await page.screenshot({ path: "dialogue.png" });
	await page.locator("input").fill("Where is the gate?");
	await click("Ask");
	await page.getByText(/Offline guide/).waitFor();
	await page.setViewportSize({ width: 1024, height: 600 });
	await click("The drowned bell");
	await page.getByText(/At midnight a bell/).waitFor();
	await click("Compare the bell ledger");
	await page.getByText(/funeral peal/).waitFor();
	await page.screenshot({ path: "bell.png" });
	await click("Back to Elowen");
	await click("The drowned bell");
	await page.getByText(/funeral peal/).waitFor();
	assert.equal(
		await page.getByRole("button", { name: "Send a runner to Bram" }).count(),
		0,
	);
	await click("Back to Elowen");
	await page.setViewportSize({ width: 1280, height: 800 });
	await click("Trust the decree");
	await page.getByText(/Denied/).waitFor();
	await click("Check registry");
	await click("Leave");
	await press("n");
	async function walk(label: string) {
		await page.keyboard.down("w");
		await page.locator("#prompt").filter({ hasText: label }).waitFor();
		await page.keyboard.up("w");
		await press("f");
	}
	await walk("Bram");
	await click("Request entry");
	await click("Leave");
	await walk("Moon chest");
	await click("Take moonstone");
	await page.getByText(/Moonstone recovered/).waitFor();
	await page.screenshot({ path: "vault.png" });
	const isolated = await browser.newContext();
	const origin = "http://127.0.0.1:4198";
	const send = (data: string) =>
		isolated.request.post(`${origin}/api`, {
			headers: { origin, "Content-Type": "application/json" },
			data: Buffer.from(data),
		});
	assert.equal((await (await send("")).json()).s.stage, 0);
	assert.equal(
		(await send(JSON.stringify({ op: "tool", name: "grant_entry" }))).status(),
		400,
	);
	assert.equal(
		(await send(JSON.stringify({ op: "walk", steps: [[0, -20]] }))).status(),
		400,
	);
	assert.equal((await (await send("")).json()).s.flag, "");
	const op = async (op: string, id: number) => send(JSON.stringify({ op, id }));
	assert.equal((await op("travel", 8)).status(), 400);
	assert.equal((await (await op("slot", 3)).json()).s.sandbox, true);
	assert.equal((await (await op("travel", 8)).json()).s.region, 8);
	assert.equal((await (await op("slot", 0)).json()).s.region, 0);
	await isolated.close();
	await page.reload();
	await page.locator("#continue").click();
	await page
		.locator("#quest")
		.filter({ hasText: /lantern/ })
		.waitFor();
	await press("j");
	await page.getByText(/Keeper of the Seal/).waitFor();
	await press("Escape");
	const seen = new Set([0]);
	const visit = async (id: number) => {
		if (!seen.has(id)) {
			await press("m");
			await page.locator(".atlas button").first().click();
			await page.locator("article").waitFor({ state: "hidden" });
			await page.waitForTimeout(300);
			const [x, z] = sites[id];
			const queue = [{ x: 0, z: 3, steps: [] as number[][] }];
			const walked = new Set(["0,3"]);
			let steps: number[][] = [];
			while (queue.length) {
				const node = queue.shift();
				if (!node) break;
				if (node.x === x && node.z === z + 2) {
					steps = node.steps;
					break;
				}
				for (const [dx, dz] of [
					[0, -1],
					[0, 1],
					[-1, 0],
					[1, 0],
				]) {
					const a = node.x + dx,
						b = node.z + dz,
						k = [a, b].join();
					if (
						walked.has(k) ||
						![0.25, 0.5, 0.75, 1].every((v) =>
							valid(node.x + dx * v, node.z + dz * v, true),
						)
					)
						continue;
					walked.add(k);
					queue.push({
						x: a,
						z: b,
						steps: [...node.steps, ...Array(4).fill([dx * 0.25, dz * 0.25])],
					});
				}
			}
			assert(steps.length);
			while (steps.length) {
				const r = await page.request.post(`${origin}/api`, {
					headers: { origin },
					data: { op: "walk", steps: steps.splice(0, 20) },
				});
				assert.equal(r.status(), 200);
			}
			await page.reload();
			await page.locator("#continue").click();
			await page.locator("#prompt").filter({ hasText: regions[id] }).waitFor();
			await page.waitForTimeout(600);
			await page.screenshot({ path: `road${id}.png` });
			await press("f");
			await page.locator("aside h2").getByText(regions[id]).waitFor();
			await page.waitForFunction(() => document.body.dataset.chunks === "0");
			seen.add(id);
			return;
		}
		await press("m");
		if (id === 1) await page.screenshot({ path: "atlas.png" });
		await page
			.locator(".atlas button")
			.filter({ hasText: regions[id] })
			.click();
		await page.locator("article").waitFor({ state: "hidden" });
		await page.locator("aside h2").getByText(regions[id]).waitFor();
	};
	const start = Date.now();
	async function meet(i: number) {
		await press("n");
		const label = places[i].name;
		await page.keyboard.down("w");
		await page.waitForFunction((name) => {
			const b = document.querySelector<HTMLButtonElement>("#prompt");
			if (b && !b.hidden && b.textContent.includes(name)) {
				b.click();
				return true;
			}
			return false;
		}, label);
		await page.keyboard.up("w");
		await page.locator("#title").getByText(label).waitFor();
	}
	for (let c = 1; c < 12; c++) {
		const t = campaign[c];
		await visit(t.region);
		await page.waitForTimeout(500);
		const samples: number[][] = [];
		for (let round = 0; c === 1 && round < 4; round++) {
			await press("f");
			await click("Step outside");
			await page.waitForFunction(() => document.body.dataset.chunks === "25");
			await page.locator("#prompt").filter({ hasText: regions[1] }).waitFor();
			await press("f");
			await page.waitForFunction(() => document.body.dataset.chunks === "0");
			await page.waitForTimeout(600);
			const counts = await page.locator("body").getAttribute("data-resources");
			assert(counts);
			samples.push(counts.split(",").map(Number));
		}
		if (samples.length) {
			console.log("Tavern geometries, textures", samples);
			for (const [g, t] of samples)
				assert(
					g > 0 && t > 0 && g <= samples[0][0] + 2 && t <= samples[0][1] + 1,
				);
		}
		if (t.region >= 1 && t.region <= 8)
			await page.screenshot({ path: `region${t.region}.png` });
		if (c === 6) {
			await press("v");
			await page.getByRole("button", { name: "Knowledge Lens" }).click();
			await page.getByLabel("Search the archive").fill("flood annals");
			await page.getByRole("button", { name: "Seek", exact: true }).click();
			await page
				.getByText(/Flood ledger/)
				.first()
				.waitFor();
			await press("Escape");
		}
		await meet(t.who % 2 ? t.who - 1 : t.who + 1);
		if (c === 7) {
			await click("Request dawn approval");
			await page.getByText(/Dawn vote recorded/).waitFor();
		}
		await click("Ask for evidence");
		await page.locator("#body").getByText(t.clue).waitFor();
		await click("Leave");
		await visit(t.region);
		await page.waitForTimeout(500);
		await meet(t.who);
		const rituals: Record<number, string[]> = {
			3: ["Keep as a temporary note"],
			5: ["Read plan", "Press metal", "Seal permissions"],
			6: ["Open index", "Cite the flood ledger"],
			7: ["Request dusk approval"],
			11: ["Audit mandate"],
		};
		for (const step of rituals[c] || []) await click(step);
		await click(t.choices[solutions[c]]);
		await page.locator("#body").filter({ hasText: t.lesson }).waitFor();
		await click("Leave");
		console.log(t.title);
	}
	console.log("Expansion journey ms", Date.now() - start);
	await page.reload();
	await page.locator("#continue").click();
	await page.getByText("Journey complete").waitFor();
	await press("j");
	await page.getByText(/Listening Crown/).waitFor();
	await page.getByText(/Shards · \d+\/8/).waitFor();
	await click("Character & pack");
	await page.getByRole("button", { name: "Learn Knowledge Lens" }).click();
	await page.getByText(/◆ Knowledge Lens/).waitFor();
	await press("j");

	await click("Restart journey");
	await click("Confirm restart");
	await page.getByText("Speak with Elowen").waitFor();
	assert.deepEqual(errors, []);
	console.log("Story, save and reset passed");
} finally {
	await browser.close();
}
