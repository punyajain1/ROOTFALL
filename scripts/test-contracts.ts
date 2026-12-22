import { economy } from "../src/campaign/ledger.ts";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { freshV2, createEmptyBookV2 } from "../src/campaign/book.ts";
import { startTrial } from "../src/campaign/crossing.ts";
const privateJob = process.argv.includes("--specialist");
const s = freshV2(3);
startTrial(s);
Object.assign(s, { x: 4.8, z: 7.1, floorId: "surface" });
if (privateJob) Object.assign(s, { x: 2, z: 10.7, clockHour: 16 });
const battle = process.argv.includes("--wolf")
	? "finn0"
	: process.argv.includes("--escort")
		? "dorian0"
		: "";
if (battle) {
	Object.assign(s, { x: 0, z: 30 });
	const e = economy(s);
	e.active = [
		{
			key: battle,
			step: 1,
			bonus: 0,
			fast: false,
			due: s.simTime + 180,
			battle: { distance: 0, hp: 5, guard: 5, turn: 0 },
		},
	];
	e.market -= battle === "finn0" ? 7 : 10;
}
const book = createEmptyBookV2();
book.active = 3;
book.slots[3] = s;
const browser = await chromium.launch({
	channel: "chrome",
	args: ["--enable-unsafe-swiftshader"],
});
try {
	const page = await browser.newPage({
		viewport: { width: 1280, height: 800 },
	});
	page.setDefaultTimeout(15000);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	await page.goto("http://127.0.0.1:4174/");
	await page.getByText(/Ready offline/).waitFor();
	await page.waitForFunction(() => !!navigator.serviceWorker.controller);
	await page.context().setOffline(true);
	await page.evaluate(
		(raw) =>
			new Promise<void>((resolve, reject) => {
				const worker = new Worker("/campaign.js", { type: "module" });
				worker.onmessage = ({ data }) => {
					worker.terminate();
					if (data.error) reject(Error(data.error));
					else resolve();
				};
				worker.onerror = () => reject(Error("Worker failed"));
				worker.postMessage({ id: 1, body: { op: "import", raw } });
			}),
		JSON.stringify(book),
	);
	await page.goto("http://127.0.0.1:4174/play");
	const click = async (name: string) =>
		page.getByText(name, { exact: true }).click();
	await page.locator("#cover").waitFor();

	await click("Resume the Kingdom");
	if (battle) {
		const wolf = battle === "finn0";
		await page.waitForTimeout(700);
		const first = wolf !== process.argv.includes("--swap");
		if (first) await page.keyboard.press("c");
		await page.waitForSelector(
			first ? 'body[data-view="first"]' : 'body[data-view="overhead"]',
		);
		await page.keyboard.down("w");
		const hud = page.locator("#skirmish");
		await hud.waitFor();
		await page.keyboard.up("w");
		await hud.filter({ hasText: /4 HP|3 HP|Exposed/ }).waitFor();
		await page.keyboard.press("1");
		await page.waitForTimeout(130);
		await page.screenshot({ path: `/tmp/strike-${battle}.png` });
		await hud.filter({ hasText: /2 HP/ }).waitFor();
		const defend = async () => {
			await hud
				.locator("div[aria-live]")
				.filter({ hasText: /Block|Dodge/ })
				.waitFor();
			await hud.locator("[data-timing=now]").waitFor();
			await page.keyboard.press(wolf ? "2" : "3");
		};
		await defend();
		await page.waitForTimeout(130);
		await page.screenshot({ path: `/tmp/rt-${battle}.png` });
		await hud.filter({ hasText: /1 HP/ }).waitFor();
		await hud.locator("button").first().click();
		await hud.waitFor({ state: "hidden" });
		assert.deepEqual(errors, []);
		console.log(
			battle,
			first ? "FPV" : "overhead",
			"offline real-time victory",
		);
	} else {
		await page
			.locator("#prompt")
			.filter({ hasText: privateJob ? /Mira · Merchant/i : /bounty board/i })
			.waitFor();
		if (privateJob) {
			await page.screenshot({ path: "/tmp/rf-mira.png" });
			await page.keyboard.down("f");
			await page.locator("article.radial").waitFor();
			await page.keyboard.up("f");
			await page.keyboard.press("1");
			await page.locator("article.conversation").waitFor();
			await page.keyboard.press("Escape");
			await page.keyboard.press("c");
			await page.waitForSelector('body[data-view="first"]');
			await page
				.locator("#prompt")
				.filter({ hasText: /Mira · Merchant/i })
				.waitFor();
			await page.screenshot({ path: "/tmp/rf-mira-first.png" });
		}
		await page.keyboard.press("f");
		if (privateJob) {
			await page.getByText(/Mira · A bolt of silk/).click();
		} else {
			await click("Bounty board · paid contracts");
			await page.getByText(/Vale · The last dispatch/).click();
		}
		await page.getByText(/Bargain for speed/).click();
		const objective = page.locator("#quest").filter({
			hasText: privateJob
				? /9 crowns.+Collect silk at the Messenger/
				: /8 crowns.+Collect orders at the Messenger/,
		});
		await objective.waitFor({ state: "attached" });
		await click("Close");
		await objective.waitFor();
		await page.reload();
		await click("Resume the Kingdom");
		await page
			.locator("#prompt")
			.filter({ hasText: privateJob ? /Mira · Merchant/i : /bounty board/i })
			.waitFor();
		await page.keyboard.press("j");
		await page.getByText(/Active contracts · 1/).waitFor();
		await page
			.locator("#paid-work")
			.getByText(
				privateJob
					? /Collect silk at the Messenger/
					: /Collect orders at the Messenger/,
			)
			.waitFor();
		if (privateJob) {
			await click("Find paid work · Six specialists");
			await page.getByText(/Garrick · Bounty Hunter/).waitFor();
		}
		await page.screenshot({ path: "/tmp/rootfall-contract.png" });
		assert.deepEqual(errors, []);
		console.log(
			privateJob
				? "Offline Mira in both views, acceptance and journal reload passed"
				: "Offline board, negotiation and journal reload passed",
		);
	}
} finally {
	await browser.close();
}
