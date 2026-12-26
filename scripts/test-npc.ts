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
	await bell.waitFor({state:"hidden"});
	const guide=page.locator("#mission-guide");
	await guide.locator("strong").filter({ hasText: /Cedric/ }).waitFor();
	await guide.getByRole("button").click();
	await guide.getByText(/Ask Cedric how to get past the watch/).waitFor();
	const paper = process.argv[2];
	await page.locator("#sound").click();
	await page.keyboard.down("d");
	await page.waitForFunction(() => Number(document.body.dataset.pos?.split(",")[0]) >= -42.6);
	await page.keyboard.up("d");
	await page.keyboard.down("w");
	try {
		await page.locator("#prompt").filter({ hasText: /Talk to Bram/ }).waitFor();
	} finally {
		await page.keyboard.up("w");
	}
	for (const mode of paper ? [paper] : ["overhead", "first"]) {
		if (mode === "first") await page.keyboard.press("c");
		await page.waitForSelector(`body[data-view="${mode}"]`);
		await page.locator("#prompt").filter({ hasText: /Bram/ }).waitFor();
		await page.keyboard.down("f");
		await page.locator("article.radial").waitFor();
		await bell.waitFor();
		await page.keyboard.up("f");
		await page.screenshot({ path: `/tmp/wheel-${mode}.png` });
		await page.keyboard.press("1");
		await page.locator("article.conversation").waitFor();
		await page.waitForTimeout(600);
		await page.screenshot({ path: `/tmp/dialog-${mode}.png` });
		if (paper) {
			await click("Present a written order");
			if(paper==="first")await page.getByLabel("Signer",{exact:true}).selectOption({label:"Bram"});
			await click("Draft order");
			await click("Hand over order");
			await page.getByText("Inspecting the seal", { exact: true }).waitFor();
			await page.waitForTimeout(720);
			await page.screenshot({ path: `/tmp/order-${mode}.png` });
			await page
				.locator("#role")
				.filter({
					hasText: paper === "first" ? /Forgery reported/ : /Order accepted/,
				})
				.waitFor();
			await page.waitForTimeout(260);
			await page.screenshot({ path: `/tmp/outcome-${mode}.png` });
			if(paper==="first"){
				await click("Track a way out");
				await guide.locator("strong").filter({hasText:/Cedric|Rider/}).waitFor();
			}
			console.log("Paper resolved", mode);
			continue;
		}
		await page.getByText("Say something…", { exact: true }).click();
		await page.getByLabel("Message").fill("What orders do you follow?");
		await page.keyboard.press("Enter");
		await page.getByText("Review orders", { exact: true }).waitFor();
		await page.keyboard.press("Escape");
		await page.keyboard.press("f");
		await page.locator("article.conversation").waitFor();
		await page.keyboard.press("Escape");
		if (mode === "first") {
			await page.keyboard.press("f");
			await click("More actions…");
			await click("Share supper · 1 crown");
			await click("Back to conversation");
			await page
				.getByText(/remember who paid|We shared bread/)
				.first()
				.waitFor();
			await page.keyboard.down("s");
			await page.locator("article.conversation").waitFor({ state: "hidden" });
			await page.keyboard.up("s");
		}
		console.log(mode, "wheel, dialogue, typing, tap passed");
	}
	assert.deepEqual(errors, []);
} finally {
	await browser.close();
}
