import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const browser = await chromium.launch({
	channel: "chrome",
	args: ["--enable-unsafe-swiftshader"],
});
try {
	const context = await browser.newContext({
		viewport: { width: 1280, height: 800 },
	});
	const page = await context.newPage();
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.setDefaultTimeout(15000);
	await page.goto("http://127.0.0.1:4174/");
	await page.getByText(/Ready offline/).waitFor();
	await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
	await context.setOffline(true);
	await page.goto("http://127.0.0.1:4174/play");
	const click = (name: string) => page.getByText(name, { exact: true }).click();
	await click("Seize the Kingdom");
	await page.getByText("The king is dead.").waitFor();
	await click("Pause");
	for (let i = 0; i < 3; i++) await click("Next →");
	await click("Scout the bridge");
	const bell = page.locator("#first-bell");
	const guide = page.locator("#mission-guide");
	await bell.waitFor({ state: "hidden" });
	await guide.locator("strong").filter({ hasText: /Cedric/ }).waitFor();
	await page.keyboard.press("f");
	await page.locator("article.conversation").waitFor();
	await page.locator("article #title").filter({ hasText: "Cedric" }).waitFor();
	await page.locator("article #body").filter({ hasText: /Keep your head down/ }).waitFor();
	assert.equal(await bell.isHidden(), true);
	await click("Ask Cedric to vouch for you");
	await page.locator("article.conversation").waitFor({ state: "hidden" });
	await page.locator("#caption").filter({ hasText: /Cedric · I’ll put my name down/ }).waitFor();
	assert.equal(await bell.isHidden(), true);
	await page.locator("#quest").filter({ hasText: /Order Bram/ }).waitFor();
	await page.screenshot({ path: "/tmp/first-bell.png" });

	await page.keyboard.press("1");
	await page.locator(".rf-intel-pin").filter({ hasText: /Bram/ }).waitFor();
	await page.keyboard.press("1");
	await page.keyboard.down("d");
	await page.waitForFunction(() => Number(document.body.dataset.pos?.split(",")[0]) >= -42.6);
	await page.keyboard.up("d");
	await page.keyboard.down("w");
	try {
		await page.locator("#prompt").filter({ hasText: /Talk to Bram/ }).waitFor();
	} finally {
		await page.keyboard.up("w");
	}
	await page.keyboard.press("f");
	await page.locator("article.conversation").waitFor();
	await page.screenshot({ path: "/tmp/first-bell-bram.png" });
	await click("Send the grain wagon first");
	await page.locator("article.conversation").waitFor({ state: "hidden" });
	await page.locator("#caption").filter({ hasText: /Bram · Raise the bar/ }).waitFor();
	await page.screenshot({ path: "/tmp/rootfall-opening-wagons.png" });
	await page.locator("#quest").filter({ hasText: /Watch the convoy cross/ }).waitFor();
	await page.waitForTimeout(2500);
	await page.screenshot({ path: "/tmp/rootfall-opening-wagons-rolling.png" });
	await page.reload();
	await click("Resume the Kingdom");
	await page.locator("#quest").filter({ hasText: /Return to Bram · Send silver/ }).waitFor({ timeout: 25000 });
	assert.deepEqual(errors, []);

	// A fresh crossing: leaving the wagons is untimed, approaching Bram starts
	// the bell, and the dispatch tag interrupts the inspection.
	const second = await browser.newContext({ viewport: { width: 1280, height: 800 } });
	const tagPage = await second.newPage();
	const tagErrors: string[] = [];
	tagPage.setDefaultTimeout(15000);
	tagPage.on("pageerror", (e) => tagErrors.push(e.message));
	await tagPage.goto("http://127.0.0.1:4174/");
	await tagPage.getByText(/Ready offline/).waitFor();
	await tagPage.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
	await second.setOffline(true);
	await tagPage.goto("http://127.0.0.1:4174/play");
	const tagClick = (name: string) => tagPage.getByText(name, { exact: true }).click();
	await tagClick("Seize the Kingdom");
	await tagPage.getByText("The king is dead.").waitFor();
	await tagClick("Pause");
	for (let i = 0; i < 3; i++) await tagClick("Next →");
	await tagClick("Scout the bridge");
	const tagBell = tagPage.locator("#first-bell");
	await tagBell.waitFor({ state: "hidden" });
	await tagPage.keyboard.down("d");
	await tagPage.waitForFunction(() => Number(document.body.dataset.pos?.split(",")[0]) >= -42.6);
	await tagPage.keyboard.up("d");
	await tagPage.waitForTimeout(300);
	assert.equal(await tagBell.isHidden(), true);
	await tagPage.keyboard.down("w");
	try {
		await tagBell.waitFor();
	} finally {
		await tagPage.keyboard.up("w");
	}
	await tagPage.keyboard.down("a");
	try {
		await tagPage.locator("#prompt").filter({ hasText: /Steal dispatch/ }).waitFor();
	} finally {
		await tagPage.keyboard.up("a");
	}
	await tagPage.keyboard.press("f");
	await tagPage.getByText("Borrowed identity", { exact: true }).waitFor();
	await tagBell.waitFor({ state: "hidden" });
	await tagPage.keyboard.press("Escape");
	await tagPage.locator("#quest").filter({ hasText: /Order Bram/ }).waitFor();
	await second.close();
	assert.deepEqual(tagErrors, []);
	console.log("Offline opening, cover, dispatch theft, reload and grain wagon passed");
} finally {
	await browser.close();
}
