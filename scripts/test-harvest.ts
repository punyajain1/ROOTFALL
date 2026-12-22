import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { freshV2, createEmptyBookV2 } from "../src/campaign/book.ts";
import { startTrial } from "../src/campaign/crossing.ts";
import { economy } from "../src/campaign/ledger.ts";

const s = freshV2(3);
startTrial(s);
economy(s).stock = 1;
economy(s).price = 6;
Object.assign(s, { x: 4.8, z: 7.1 });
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
	const button = async (name: RegExp) =>
		page.getByRole("button", { name }).first().click();
	const ready = async () => page.locator("#quest").waitFor();
	const go = async (axis: number, n: number) => {
		await ready();
		const start = Number(
			(await page.locator("body").getAttribute("data-pos"))?.split(",")[axis],
		);
		if (start === n) return;
		const key = (axis ? ["w", "s"] : ["a", "d"])[Number(start < n)];
		await page.keyboard.down(key);
		try {
			await page.waitForFunction(
				([axis, n, sign]) =>
					(Number(document.body.dataset.pos?.split(",")[axis]) - n) * sign >= 0,
				[axis, n, Math.sign(n - start)],
			);
		} finally {
			await page.keyboard.up(key);
		}
		await page.waitForTimeout(180);
		console.log(
			await page.locator("body").getAttribute("data-pos"),
			await page.locator("#prompt").textContent(),
		);
	};
	const use = async (name?: RegExp) => {
		await ready();
		await page.waitForTimeout(350);
		await page.keyboard.press("f");
		if (name) await button(name);
	};
	await use(/Bounty board/);
	await button(/Bread before dawn/);
	await button(/Escort the grain/);
	await click("Close");
	await go(0, 0);
	await go(1, 45);
	await go(0, 25);
	await go(1, 68);
	await go(0, 42);
	await use();
	await page.waitForSelector('body[data-floor="int_farmstead"]');
	await go(1, -1);
	const field = async (next: RegExp) => {
		await page.locator("#prompt").filter({ hasText: /Shift/ }).waitFor();
		await page.keyboard.press("Shift+f");
		await page.locator("#quest").filter({ hasText: next }).waitFor();
	};
	await field(/broken axle/);
	await ready();
	await page.reload();
	await click("Resume the Kingdom");
	await go(0, -3);
	await go(1, 1);
	await use(/Splint/);
	await go(0, 3);
	await field(/Carry the grain/);
	await go(0, -3);
	await field(/road seal/);
	await go(0, 0);
	await go(1, 5);
	await use();
	await page.waitForSelector('body[data-floor="surface"]');
	await go(0, 25);
	await go(1, 45);
	await use(/Show the tally/);
	await go(0, 0);
	await go(1, 7);
	await go(0, 5);
	await use(/Deliver the reserve/);
	await page.getByText(/Earned 10 crowns/).waitFor();
	await page.screenshot({ path: "/tmp/grain-reward.png" });
	await click("Close");
	await page.reload();
	await click("Resume the Kingdom");
	await ready();
	await page
		.locator("aside small")
		.filter({ hasText: /21 crowns/i })
		.first()
		.waitFor();
	assert.doesNotMatch(
		await page.locator("#quest").innerText(),
		/Bread before dawn/,
	);
	assert.deepEqual(errors, []);
	console.log("Delivery passed");
} finally {
	await browser.close();
}
