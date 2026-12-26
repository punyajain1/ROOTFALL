import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { freshV2, createEmptyBookV2 } from "../src/campaign/book.ts";
import { startTrial, audience } from "../src/campaign/crossing.ts";
import { advanceSimulationV2 } from "../src/campaign/rules.ts";
import { offices, countSworn } from "../src/shared/rf_dominion.ts";

// Exercise the last succession in Chrome using an isolated, pre-played save.
const s = freshV2(3);
startTrial(s);
Object.assign(s, {
	floorId: s.actors.bram.floorId,
	x: s.actors.bram.x + 1,
	z: s.actors.bram.z,
});
audience(s, "bram", "watch");
audience(s, "bram", "notice");
for (const cargo of ["grain", "silver"]) {
	audience(s, "bram", cargo);
	advanceSimulationV2(s, 13);
}
// Earn the key through the inn before Sable can endorse Flint.
for (const id of ["tomas","flint"] as const) {
 const a=s.actors[id];
 Object.assign(s,{floorId:a.floorId,x:a.x,z:a.z});
 audience(s,id,id==="tomas"?"listen":"pay_tab");
}
audience(s,"flint","amend");
for (const id of [
	"lina",
	"ash",
	"sable",
	"vex",
	"seraph",
	"tomas",
	"iris",
	"elowen",
	"nyra",
	"maren",
	"rowan",
	"vale",
	"isolde",
] as const) {
	const a = s.actors[id];
	Object.assign(s, { floorId: a.floorId, x: a.x, z: a.z });
	audience(s, id, "study");
	audience(s, id, offices[id].method);
}
assert.equal(countSworn(s), 17);
Object.assign(s, { floorId: "surface", x: -38, z: 42 });
audience(s, "aldric", "agenda");
Object.assign(s, { floorId: "surface", x: 0, z: -22 });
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
 await page.locator("#mission-guide").filter({hasText:/Royal Council/}).waitFor();
	await page
		.locator("#prompt")
		.filter({ hasText: /Enter The Clock Tower/i })
		.waitFor();
	await page.keyboard.press("f");
	await page.waitForSelector('body[data-floor="int_clock_tower"]');
	await page.waitForTimeout(900);
	await page.keyboard.down("w");
	try {
		await page
			.locator("#prompt")
			.filter({ hasText: /Architect/ })
			.waitFor();
	} finally {
		await page.keyboard.up("w");
	}
	await page.keyboard.press("f");
	await click("Ask which rule binds this office");
	await click("Replace the king’s last command");
	await click("Wear the crown");
	await page
		.locator("#body")
		.filter({ hasText: /Fourteen voices/ })
		.waitFor();
	await click("Ratify the ROOT charter · six seats");
 await click("Private business · crowns and favors");
 await click("Trade tax · high");
 await click("Back to conversation");
 await click("Vote · Abolish guild fees");
 await page.locator("#body").filter({hasText:/vote in 20 seconds/}).waitFor();
 await page.keyboard.press("Escape");
 await page.keyboard.press("m");
	await page.locator(".rf-network button").filter({ hasText: /Tomas/ }).click();
	await page.waitForSelector('body[data-floor="surface"]');
	await page.waitForTimeout(1500);
	await page.screenshot({ path: "/tmp/rootfall-council.png" });
	await page.reload();
	await click("Resume the Kingdom");
	await page
		.locator("aside")
		.filter({ hasText: /18\/18 sworn/i })
		.waitFor();
	await page.keyboard.press("j");
	await page.getByText("Council of the Unbound", { exact: true }).waitFor();
	await page.locator("#body").filter({hasText:/ROOT ·/}).waitFor();
 await page.getByText(/Flint’s tab is settled/).waitFor();
 assert.equal(await page.locator(".rf-seats section").count(),8);
 assert.equal(await page.locator(".rf-seats summary").count(),18);
 await page.locator("summary").filter({hasText:/Royal ledger/}).click();
 await page.locator("#body").filter({hasText:/Tax high/}).waitFor();
 await page.screenshot({ path: "/tmp/rootfall-ledger.png" });
 await page.locator(".rf-seats summary").filter({hasText:/Gate Sentry/}).click();
 await page.getByText(/Trusts Vex · Doubts Aldric · Tells Bram/).waitFor();
	assert.deepEqual(errors, []);
	console.log("Offline tower, throne, assembly travel and reload passed");
} finally {
	await browser.close();
}
