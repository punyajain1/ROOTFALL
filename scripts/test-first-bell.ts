import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const browser = await chromium.launch({
	channel: "chrome",
	args: ["--enable-unsafe-swiftshader"],
});
try {
	const page = await browser.newPage({
		viewport: { width: 1280, height: 800 },
	});
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	page.setDefaultTimeout(15000);
	await page.goto("http://127.0.0.1:4174/");
	await page.getByText(/Ready offline/).waitFor();
	await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
	await page.context().setOffline(true);
	await page.goto("http://127.0.0.1:4174/play");
	const click = (name: string) => page.getByText(name, { exact: true }).click();
	await click("Seize the Kingdom");
	await page.getByText("The king is dead.").waitFor();
	await click("Pause");
	for (let i = 0; i < 3; i++) await click("Next →");
	await click("Scout the bridge");
	const bell = page.locator("#first-bell");
	await bell.waitFor();
	await page.keyboard.press("1");
	await page.locator(".rf-intel-pin").filter({ hasText: /Bram/ }).waitFor();
	await page.waitForTimeout(500);
	await page.screenshot({ path: "/tmp/first-bell.png" });
	await page.keyboard.press("1");
	await page.keyboard.down("a");
	try {
		await page
			.locator("#prompt")
			.filter({ hasText: /Steal dispatch/ })
			.waitFor();
	} finally {
		await page.keyboard.up("a");
	}
	await page.keyboard.press("f");
	await page.getByText("Borrowed identity", { exact: true }).waitFor();
	await bell.waitFor({state:"hidden"});
	await page.keyboard.press("Escape");
	await page.reload();
	await click("Resume the Kingdom");
	await page
		.getByText(/Order Bram · Feed/)
		.first()
		.waitFor();
	assert.deepEqual(errors, []);
	console.log("Offline fresh start, sight, theft, reload passed");
} finally {
	await browser.close();
}
