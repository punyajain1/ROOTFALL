// Offline world journey against `npm run preview:pages`.
// Free exploration: fast travel, doors and interiors, chunk streaming and
// release, both cameras, graphics presets and the kingdom agents walking.
// Screenshots go to screenshots_v2/ (ignored by git).
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";

const base = "http://127.0.0.1:4174";
mkdirSync("screenshots_v2", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
try {
	const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
	page.setDefaultTimeout(20000);
	const errors: string[] = [];
	page.on("pageerror", (e) => errors.push(e.message));
	const shot = (name: string) => page.screenshot({ path: `screenshots_v2/${name}.png` });
	const data = async (key: string) => (await page.locator("body").getAttribute(`data-${key}`)) ?? "";
	await page.goto(base);
	await page.getByText(/Ready offline/).waitFor();
	await page.waitForFunction(() => !!navigator.serviceWorker.controller);
	await page.context().setOffline(true);
	await page.goto(`${base}/play`);
	await page.waitForSelector("#cover");
	await page.waitForTimeout(800);
	await shot("01_title");
	await page.getByText("Saved Journeys").click();
	await page.locator("dialog").getByText("Explore freely").click();
	await page.waitForSelector("#cover", { state: "detached" });
	await page.waitForFunction(() => Number(document.body.dataset.chunks) === 25);
	await shot("02_camp");
	const travel = async (name: string) => {
		await page.keyboard.press("m");
		await page.locator(".rf-list button").filter({ hasText: name }).first().click();
		await page.waitForTimeout(700);
	};
	for (const [name, floor, file] of [
		["Town Hall", "int_town_hall", "03_town_hall"],
		["Broken Lantern", "int_tavern", "04_tavern"],
		["Echo Caverns", "echo_caverns", "05_echo_caverns"],
	] as const) {
		await travel(name);
		await page.locator("#prompt").getByText(/Enter/).waitFor();
		await page.keyboard.press("f");
		await page.waitForSelector(`body[data-floor="${floor}"]`);
		assert.equal(await data("chunks"), "0");
		await page.waitForTimeout(500);
		await shot(file);
		await page.locator("#prompt").getByText(/Exit to/).waitFor();
		await page.keyboard.press("f");
		await page.waitForSelector('body[data-floor="surface"]');
		await page.waitForFunction(() => Number(document.body.dataset.chunks) === 25);
	}
	assert(Number(await data("released")) > 50, "chunks released");
	console.log("Doors, interiors and chunk release", await data("released"));
	// Walk on foot across a chunk boundary.
	await travel("Village Market");
	const start = (await data("pos")).split(",").map(Number);
	await page.keyboard.down("s");
	await page.keyboard.down("Shift");
	await page.waitForFunction((z) => Number(document.body.dataset.pos?.split(",")[1]) >= z + 14, start[1]);
	await page.keyboard.up("Shift");
	await page.keyboard.up("s");
	await shot("06_village_walk");
	// Both cameras and every graphics preset.
	await page.keyboard.press("c");
	await page.waitForSelector('body[data-view="first"]');
	await page.waitForTimeout(500);
	await shot("07_first_person");
	await page.keyboard.press("c");
	for (const preset of ["LOW", "ULTRA", "HIGH", "MEDIUM", "AUTO"]) {
		await page.keyboard.press("p");
		await page.getByText("Graphics & Display").click();
		await page.locator("#options button").filter({ hasText: new RegExp(`^(◆ )?${preset}`) }).first().click();
		await page.keyboard.press("Escape");
		await page.waitForTimeout(400);
		assert.match(await data("graphics"), new RegExp(`^${preset.toLowerCase()}`));
		if (preset === "LOW" || preset === "ULTRA") await shot(`08_preset_${preset.toLowerCase()}`);
	}
	assert.equal(await data("chunks"), "25");
	console.log("Cameras and presets");
	// The kingdom: agents walk by themselves.
	await page.keyboard.press("p");
	await page.getByText("Play · Seize the Kingdom").click();
	await page.getByText("Begin campaign").click();
	await page.waitForTimeout(600);
	const look = async () =>
		page.evaluate(
			() =>
				new Promise<string>((res) => {
					const w = new Worker("/campaign.js", { type: "module" });
					w.onmessage = ({ data }) => {
						w.terminate();
						res(data.result);
					};
					w.postMessage({ id: 1, body: { op: "export" } });
				}),
		);
	const before = JSON.parse(await look()).slots[3];
	await page.waitForTimeout(25000);
	const after = JSON.parse(await look()).slots[3];
	const moved = Object.keys(after.actors).filter(
		(id) => Math.hypot(after.actors[id].x - before.actors[id].x, after.actors[id].z - before.actors[id].z) > 1 || after.actors[id].floorId !== before.actors[id].floorId,
	);
	assert(moved.length >= 2, `agents moved: ${moved.join(",")}`);
	assert(after.trial.minds && Object.keys(after.trial.minds).length === 18);
	await shot("09_kingdom");
	console.log("Agents moved on their own:", moved.join(", "));
	assert.deepEqual(errors, []);
	console.log("World journey passed");
} finally {
	await browser.close();
}
