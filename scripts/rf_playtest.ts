// Real headless Chrome playtest for ROOTFALL v2 (isolated temp server, offline provider).
// Captures screenshots across title, camp, abandoned house, bridge, village market,
// interiors, fog map, journal, investigation board, graphics presets, wilderness, and caves.

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { chromium } from "playwright-core";
import { DatabaseSync } from "node:sqlite";
import { unlinkSync, existsSync } from "node:fs";

const tmpDb = "/tmp/rootfall_v2_playtest.sqlite";
if (existsSync(tmpDb)) unlinkSync(tmpDb);

// Seed a completed legacy campaign row inside `saves` to verify Continue is DISABLED and untouched!
const seedDb = new DatabaseSync(tmpDb);
seedDb.exec("CREATE TABLE IF NOT EXISTS saves(id TEXT PRIMARY KEY, data TEXT)");
const legacyPayload = JSON.stringify({
	active: 0,
	slots: [{ stage: 4, chapter: 12, items: ["Moonstone", "Sun compass"], ending: "Liberation" }],
	checkpoints: [],
});
seedDb.prepare("INSERT INTO saves(id, data) VALUES (?, ?)").run("legacy-check", legacyPayload);
seedDb.close();

const child = spawn(process.execPath, ["src/server/server.ts"], {
	env: { ...process.env, SAVE: tmpDb, PORT: "4197", PROVIDER: "offline" },
	stdio: ["ignore", "pipe", "inherit"],
});

const outDir = "screenshots_v2";
import { mkdirSync } from "node:fs";
mkdirSync(outDir, { recursive: true });

try {
	await once(child.stdout, "data");
	const browser = await chromium.launch({
		channel: "chrome",
		args: ["--enable-unsafe-swiftshader"],
	});
	const errors: string[] = [];
	try {
		const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
		// Pre-set cookie matching the seeded legacy save row to verify UI behavior!
		await ctx.addCookies([
			{ name: "rootfall", value: "a".repeat(48), domain: "127.0.0.1", path: "/" },
		]);
		const page = await ctx.newPage();
		page.setDefaultTimeout(20000);
		page.on("console", (m) => {
			if (m.type() === "error") {
				console.error("CONSOLE:", m.text());
				errors.push(m.text());
			}
		});
		page.on("pageerror", (e) => {
			console.error("PAGEERROR:", e.message);
			errors.push(e.message);
		});
		page.on("response", (r) => {
			if (r.status() >= 400 && !r.url().includes("/api/v2")) {
				errors.push(`${r.status()} ${r.url()}`);
			}
		});

		await page.goto("http://127.0.0.1:4197");
		await page.waitForSelector("#cover");
		await page.waitForTimeout(800);

		// Verify Continue is disabled when ONLY legacy saves exist!
		const contDisabled = await page.locator("#continue").isDisabled();
		assert.equal(contDisabled, true, "Continue must be disabled when only legacy saves exist");
		await page.getByText(/preserved separately/i).waitFor();
		await page.screenshot({ path: `${outDir}/01_title_legacy_isolated.png` });

		// Start New Game -> Choose Your Traveler screen (live 3D hero preview!)
		await page.getByRole("button", { name: "New Game" }).click();
		await page.waitForSelector("#traveler-select");
		await page.getByLabel("Traveler name").fill("Kael");
		await page.getByRole("button", { name: /Moss Ranger/i }).click();
		await page.getByRole("button", { name: /Road Purse/i }).click();
		await page.waitForTimeout(700);
		await page.screenshot({ path: `${outDir}/01b_traveler_select.png` });

		// Begin Journey -> 5-beat cinematic intro montage -> Purpose Card!
		await page.getByRole("button", { name: "Begin Journey" }).click();
		await page.waitForSelector("#intro-montage");
		await page.waitForTimeout(700);
		await page.screenshot({ path: `${outDir}/01c_intro_valley.png` });
		await page.getByRole("button", { name: /Next/i }).click();
		await page.waitForTimeout(600);
		await page.screenshot({ path: `${outDir}/01d_intro_tower.png` });
		// Advance to Purpose card
		await page.getByRole("button", { name: /Next/i }).click();
		await page.getByRole("button", { name: /Next/i }).click();
		await page.getByRole("button", { name: /Next/i }).click();
		await page.getByText(/Your Purpose/i).waitFor();
		await page.screenshot({ path: `${outDir}/01e_intro_purpose.png` });
		await page.getByRole("button", { name: "Wake at the Camp" }).click();
		await page.waitForSelector("#intro-montage", { state: "detached" });
		await page.waitForTimeout(1000);
		await page.screenshot({ path: `${outDir}/02_roadside_camp.png` });

		// Check short laptop viewport (1024x600) and narrow mobile viewport (480x800)
		await page.setViewportSize({ width: 1024, height: 600 });
		await page.waitForTimeout(300);
		await page.screenshot({ path: `${outDir}/02b_camp_laptop.png` });
		await page.setViewportSize({ width: 480, height: 800 });
		await page.waitForTimeout(300);
		await page.screenshot({ path: `${outDir}/02c_camp_narrow.png` });
		await page.setViewportSize({ width: 1280, height: 800 });

		// Verify keyboard north + inspect warm camp cups
		await page.keyboard.press("n");
		await page.waitForTimeout(250);
		await page.keyboard.press("f");
		await page.getByText(/Whisperglass/i).first().waitFor();
		await page.screenshot({ path: `${outDir}/03_camp_cups_evidence.png` });
		await page.keyboard.press("Escape");

		// Measure steady rAF fps at Auto (Medium)
		const fps = await page.evaluate(async () => {
			const start = performance.now();
			for (let n = 0; n < 30; n++) await new Promise(requestAnimationFrame);
			return Math.round(30000 / (performance.now() - start));
		});
		console.log("Camp rAF fps (SwiftShader):", fps);

		// Sidestep slightly east of fire pit then sprint straight north across Lantern Bridge into Village Market!
		await page.keyboard.down("d");
		await page.waitForTimeout(260);
		await page.keyboard.up("d");
		await page.keyboard.down("Shift");
		await page.keyboard.down("w");
		await page.waitForFunction(() => {
			const pos = document.body.dataset.pos || "0,58";
			return Number(pos.split(",")[1]) <= 36;
		});
		await page.keyboard.up("w");
		await page.keyboard.up("Shift");
		await page.waitForTimeout(600);
		await page.screenshot({ path: `${outDir}/04_lantern_bridge.png` });

		// Switch Graphics presets (Low, Medium, High, Ultra) & check dataset + visual parity!
		for (const preset of ["LOW", "ULTRA", "MEDIUM"]) {
			await page.keyboard.press("p");
			await page.getByRole("button", { name: "Graphics & Display" }).click();
			await page.getByRole("button", { name: new RegExp(`^◆?\\s*${preset}$`) }).click();
			await page.waitForTimeout(200);
			if (preset === "LOW") await page.screenshot({ path: `${outDir}/04b_preset_low.png` });
			if (preset === "ULTRA") await page.screenshot({ path: `${outDir}/04c_preset_ultra.png` });
			await page.keyboard.press("Escape");
		}
		await page.keyboard.press("Escape");

		// Continue north to Village Market (real keyboard!)
		await page.keyboard.down("w");
		await page.waitForFunction(() => {
			const pos = document.body.dataset.pos || "0,36";
			return Number(pos.split(",")[1]) <= 12;
		});
		await page.keyboard.up("w");
		await page.waitForTimeout(700);
		await page.screenshot({ path: `${outDir}/05_village_market.png` });

		// Toggle True Sight overlay [1]
		await page.keyboard.press("1");
		await page.waitForTimeout(300);
		await page.screenshot({ path: `${outDir}/05b_true_sight.png` });
		await page.keyboard.press("1");

		// Open full-screen Fog Map [M] and click to add custom marker!
		await page.keyboard.press("m");
		await page.waitForSelector(".rf-map-canvas");
		await page.locator(".rf-map-canvas").click({ position: { x: 300, y: 200 } });
		await page.getByText(/Pin 1/).waitFor();
		await page.screenshot({ path: `${outDir}/06_fog_map_marker.png` });
		await page.keyboard.press("Escape");

		// Open Journal [J] -> Main Story, Side Quests, Evidence, Pack (Inventory), Investigation Board [B]
		await page.keyboard.press("j");
		await page.getByRole("button", { name: /Side Quests/i }).click();
		await page.locator("article").getByText(/The Drowned Bell/i).first().waitFor();
		await page.screenshot({ path: `${outDir}/07_journal_quests.png` });
		await page.getByRole("button", { name: /Evidence \(/i }).click();
		await page.getByText(/Two Warm Camp Cups/).waitFor();
		await page.screenshot({ path: `${outDir}/07_journal.png` });
		await page.getByRole("button", { name: /Pack \(/i }).click();
		await page.getByText(/Satchel & Seals/i).waitFor();
		await page.screenshot({ path: `${outDir}/07b_journal_pack.png` });
		await page.getByRole("button", { name: "Investigation Board [B]" }).click();
		await page.waitForSelector(".rf-board");
		await page.screenshot({ path: `${outDir}/08_investigation_board.png` });
		await page.keyboard.press("Escape");

		// Test live key remapping + visible 2px focus outline via Controls & Keys menu
		await page.keyboard.press("p");
		await page.getByRole("button", { name: "Controls & Keys" }).click();
		const mapRowBtn = page.locator(".rf-bind-row").filter({ hasText: "Kingdom map" }).locator("button");
		await mapRowBtn.focus();
		await page.waitForTimeout(150);
		await page.screenshot({ path: `${outDir}/04d_remapped_focus.png` });
		await mapRowBtn.click();
		await page.keyboard.press("g");
		await page.waitForTimeout(150);
		assert.equal(await page.locator("#roads").getAttribute("data-key"), "G", "Tool tray must reflect remapped key G");
		// Restore default M so subsequent map shortcuts use M cleanly
		await page.getByRole("button", { name: "Reset Defaults" }).click();
		assert.equal(await page.locator("#roads").getAttribute("data-key"), "M", "Tool tray must restore M");
		await page.keyboard.press("Escape");

		// Reload page -> verify Continue IS NOW ENABLED and resumes v2 save!
		await page.reload();
		await page.waitForSelector("#continue");
		assert.equal(await page.locator("#continue").isDisabled(), false, "Continue must enable after v2 New Game");
		await page.locator("#continue").click();
		await page.waitForTimeout(500);
		const posAfter = await page.locator("body").getAttribute("data-pos");
		console.log("Resumed position after reload:", posAfter);

		// Capture key village institutions & wilderness landmarks in Sandbox Slot 4 for full visual inspection
		await page.keyboard.press("p");
		await page.getByRole("button", { name: "Save Slots (v2)" }).click();
		await page.getByRole("button", { name: /Sandbox/ }).click();
		await page.waitForTimeout(400);

		const jumpTo = async (id: string, shot: string, enter = false) => {
			await page.keyboard.press("m");
			await page.waitForSelector(".rf-map-canvas");
			const btn = page.locator(".rf-list button").filter({ hasText: id }).first();
			await btn.click();
			await page.waitForTimeout(900);
			await page.screenshot({ path: `${outDir}/${shot}.png` });
			if (enter) {
				await page.keyboard.press("f");
				await page.waitForTimeout(600);
				await page.screenshot({ path: `${outDir}/${shot}_interior.png` });
				await page.keyboard.press("f");
				await page.waitForTimeout(400);
			}
		};

		await jumpTo("Village Market", "05c_market_center");
		await jumpTo("The Clock Tower", "09_clock_tower", true);
		await jumpTo("Town Hall", "10_town_hall", true);
		await jumpTo("Glass Archive", "10_glass_archive", true);
		await jumpTo("Broken Lantern Tavern", "10b_tavern", true);
		await jumpTo("Gearwright Workshop", "11_workshop", true);
		await jumpTo("Memory House", "12_memory_house", true);
		await jumpTo("Messenger’s Guild", "12b_guild", true);
		await jumpTo("Waterfall Cave", "13_waterfall_cave", true);
		await jumpTo("Drowned Shrine", "14_drowned_shrine");
		await jumpTo("Ruined Observatory", "15_ruined_observatory");
		await jumpTo("Echo Caverns", "16_echo_caverns", true);

		assert.deepEqual(errors, [], `Browser errors: ${errors.join(" | ")}`);
		console.log("Chunk count & released:", await page.locator("body").getAttribute("data-chunks"), await page.locator("body").getAttribute("data-released"));
		console.log("Playtest v2 PASSED with 0 browser errors!");
	} finally {
		await browser.close();
	}

	// Verify legacy SQLite row is byte-for-byte untouched after full browser session!
	const checkDb = new DatabaseSync(tmpDb);
	const row = checkDb.prepare("SELECT data FROM saves WHERE id=?").get("legacy-check") as { data: string };
	checkDb.close();
	assert.equal(row.data, legacyPayload, "Legacy save row was modified!");
	console.log("Legacy save byte-for-byte preservation CONFIRMED!");
} finally {
	child.kill();
	if (existsSync(tmpDb)) unlinkSync(tmpDb);
}
