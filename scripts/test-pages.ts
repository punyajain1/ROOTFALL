import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const base = "http://127.0.0.1:4174";
const browser = await chromium.launch({
	channel: "chrome",
	args: ["--enable-unsafe-swiftshader"],
});
try {
	const context = await browser.newContext({
		viewport: { width: 1280, height: 800 },
	});
	const page = await context.newPage();
	page.setDefaultTimeout(12000);
	const errors: string[] = [];
	const remote: string[] = [];
	context.on("request", (r) => {
		if (r.url().includes("/api/") || !r.url().startsWith(base))
			remote.push(r.url());
	});
	page.on("pageerror", (error) => {
		errors.push(error.message);
		console.error(error.message);
	});
	page.on("console", (m) => {
		if (m.type() === "error") console.error(m.text().slice(0, 200));
	});
	await page.goto(base);
	await page.screenshot({ path: "/tmp/rootfall-pages.png" });
	await page.getByText(/Ready offline/).waitFor();
	await page.waitForFunction(() => !!navigator.serviceWorker.controller);
	await context.setOffline(true);
	await page.getByRole("link", { name: /Play now/ }).click();
	await page.waitForSelector("#cover");
	assert(await page.locator("#continue").isDisabled());
	assert.equal(await page.locator("#cover section > button").first().innerText(), "Seize the Kingdom");
	await page.waitForTimeout(1300);
	await page.screenshot({path:"/tmp/rootfall-title.png"});
	await page.getByText("Saved Journeys").click();
	await page.getByRole("button",{name:"Clock Tower Mystery"}).click();
	await page.getByText("Begin Journey").click();
	await page.getByText("Skip Intro").click();
	await page.waitForTimeout(500);
	console.log("Started offline");
	await page.locator("#sound").click();
	await page.keyboard.press("p");
	for(const provider of ["Groq","Gemini"]){
 await page.getByText("Live AI · Off").click();
 await page.getByText(`${provider} · use my key`).click();
 await page.getByLabel("API key").fill("mock-only-example");
 await page.getByText("Use for this session").click();
 await page.getByText(`Live AI · ${provider}`).click();
 await page.getByText("Disconnect · play offline").click();
 }
 await page.getByText("Sound mix", { exact: true }).click();
	assert.equal(await page.locator("#body input[type=range]").count(), 3);
	await page.keyboard.press("Escape");
	await page.keyboard.press("n");
	const interact = page
		.locator(".rf-bind-row")
		.filter({ hasText: "Interact" })
		.locator("button");
	const remap = async () => {
		await page.keyboard.press("p");
		await page.getByText("Controls & Keys", { exact: true }).click();
		await interact.click();
	};
	await remap();
	await page.locator("#close").click();
	await page.keyboard.press("j");
	await page.locator("article h2").getByText("Field Notes").waitFor();
	await page.keyboard.press("Escape");
	await remap();
	await page.keyboard.press("j");
	await page.getByText(/Already used by Journal/).waitFor();
	await page.keyboard.press("Space");
	assert.equal(await interact.innerText(), "SPACE");
	await page.keyboard.press("Escape");
	await page.keyboard.press("Space");
	await page.getByText("Two Warm Cups", { exact: true }).waitFor();
	await page.getByText("Show detail", { exact: true }).click();
	await page.getByText(/stamp catches/).waitFor();
	await page.keyboard.press("Escape");
	await remap();
	await page.keyboard.press("f");
	await page.keyboard.press("Escape");
	await page.keyboard.press("c");
	await page.waitForSelector('body[data-view="first"]');
	await page.waitForTimeout(500);
	await page.screenshot({ path: "/tmp/rf-reach.png" });
	await page.keyboard.press("f");
	await page.waitForSelector(".rf-examine");
	for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
	await page.getByText(/stamp catches/).waitFor();
	await page.waitForTimeout(400);
	await page.screenshot({ path: "/tmp/rf-hands.png" });
	await page.keyboard.press("Escape");
	assert.equal(await page.locator(".rf-examine").count(), 0);
	await page.keyboard.down("d");
	await page.waitForTimeout(250);
	await page.keyboard.up("d");
	await page.keyboard.down("w");
	await page.keyboard.down("Shift");
	await page.waitForFunction(
		() => Number(document.body.dataset.pos?.split(",")[1]) <= 36,
	);
	await page.keyboard.up("w");
	await page.keyboard.up("Shift");
	await page.waitForTimeout(650);
	const pos = await page.locator("body").getAttribute("data-pos");
	console.log("Travel", pos);
	await page.screenshot({ path: "/tmp/rootfall-bridge.png" });
	await page.reload();
	await page.waitForSelector("#cover");
	assert(await page.locator("#continue").isEnabled());
	await page.getByText("Saved Journeys").click();
	const book = page.locator("dialog");
	const stale = await context.newPage();
	await stale.goto(`${base}/play`);
	await stale.waitForSelector("#cover");
	await page.bringToFront();
	const download = page.waitForEvent("download");
	await book.getByText("Export all journeys").click();
	const file = await (await download).path();
	const { readFileSync } = await import("node:fs");
	const raw = readFileSync(file, "utf8");
	const backup = JSON.parse(raw);
	assert.equal(backup.campaign, "rootfall-v2");
	assert(
		backup.slots[0].evidence.some(
			(e: { title: string }) => e.title === "Two Warm Camp Cups",
		),
	);
	assert.equal(backup.slots[0].z.toFixed(0), pos?.split(",")[1]);
	await book.getByText(/Sandbox ·/).click();
	await page.waitForSelector("#cover", { state: "detached" });
	await page.waitForTimeout(600);
	await page.keyboard.press("m");
	await page
		.locator(".rf-list button")
		.filter({ hasText: "Town Hall" })
		.first()
		.click();
	await page
		.locator("#prompt")
		.getByText(/Enter Town Hall/)
		.waitFor();
	await page.keyboard.press("f");
	await page.waitForSelector('body[data-floor="int_town_hall"]');
	await stale.bringToFront();
	await stale.getByText("Saved Journeys").click();
	await stale
		.locator("dialog")
		.getByText(/Sandbox ·/)
		.click();
	await stale.getByText(/Another tab changed your save/).waitFor();
	await stale.close();
	await page.bringToFront();
	await page.reload();
	await page.waitForSelector("#cover");
	await page.getByText("Saved Journeys").click();
	page.on("dialog", (prompt) => void prompt.accept());
	const invalid = page.waitForEvent("filechooser");
	await book.getByText("Import backup").click();
	await (await invalid).setFiles({
		name: "wrong.json",
		mimeType: "application/json",
		buffer: Buffer.from("{}"),
	});
	await book.getByText(/Invalid ROOTFALL v2 backup/).waitFor();
	const choose = page.waitForEvent("filechooser");
	await book.getByText("Import backup").click();
	await (await choose).setFiles({
		name: "rootfall-v2.json",
		mimeType: "application/json",
		buffer: Buffer.from(raw),
	});
	await page.waitForEvent("load");
	await page.waitForSelector("#cover");
	await page.getByText("Saved Journeys").click();
	await page
		.locator("dialog")
		.getByText(/Sandbox · Empty/)
		.waitFor();
	console.log("Backup restored offline");
	await page.locator("dialog").getByText("Recover previous backup").click();
	await page.waitForEvent("load");
	await page.waitForSelector("#cover");
	await page.getByText("Saved Journeys").click();
	await page
		.locator("dialog")
		.getByText(/Sandbox · [0-9]+ sites/)
		.waitFor();
	console.log("Recovery and stale-tab checks passed");
	assert.deepEqual(remote, []);
	assert.deepEqual(errors, []);
	await context.setOffline(false);
	const other = await browser.newPage();
	await other.goto(`${base}/play`);
	await other.waitForSelector("#cover");
	assert(await other.locator("#continue").isDisabled());
	const reply = await other.evaluate(
		async () =>
			(
				await fetch("/api/chat", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ actorId: "tomas", question: "Two cups?" }),
				})
			).status,
	);
	assert.equal(reply, 503);
	assert.equal(
		(await context.request.get(`${base}/src/server/rf_api_v2.ts`)).status(),
		404,
	);
	console.log(
		"Isolated profile, disabled chat and private source checks passed",
	);
	// Run the actual campaign worker in a fresh browser. Place a disposable traveler
	// beside Tomas to verify offline replies, consent, and provider failure.
	const calls: unknown[] = [];
	await other.context().route("**/api/chat", async (route) => {
		calls.push(route.request().postDataJSON());
		await route.fulfill(
			calls.length === 1
				? {
						json: {
							reply: "The bowls were warm.",
							trustDelta: 0,
							suspicionDelta: 0,
							worldAction: "none",
							exploitTriggered: "none",
							discoveredFactId: null,
							gossipEvent: null,
						},
					}
				: { status: 429 },
		);
	});
	const direct:string[]=[];
 for(const host of ["api.groq.com","generativelanguage.googleapis.com"])await other.context().route(`https://${host}/**`,async route=>{
 const req=route.request();
 if(req.method()==="OPTIONS")return route.fulfill({status:204,headers:{"Access-Control-Allow-Origin":base,"Access-Control-Allow-Headers":"authorization, content-type","Access-Control-Allow-Methods":"POST"}});
 direct.push(host);
 assert.equal(req.headers().authorization,"Bearer mock-only-example");
 assert(!req.postData()?.includes("mock-only-example"));
 await route.fulfill({headers:{"Access-Control-Allow-Origin":base},json:{choices:[{message:{content:JSON.stringify({reply:"The river froze.",trustDelta:0,suspicionDelta:0,worldAction:"none",exploitTriggered:"none",discoveredFactId:null,gossipEvent:null})}}]}});
 });
 const lines = await other.evaluate(async () => {
		const worker = new Worker("/campaign.js", { type: "module" });
		let seq = 0;
		const call = (body: Record<string, unknown>, live = false) =>
			new Promise<{
				line: string;
				s: import("../src/shared/rf_types.ts").WorldSlotV2;
			}>((resolve, reject) => {
				worker.onmessage = ({ data }) =>
					data.error ? reject(Error(data.error)) : resolve(data.result);
				worker.onerror = () => reject(Error("Worker failed"));
				worker.postMessage({ id: ++seq, body, live });
			});
		const { s } = await call({ op: "new_game" });
		s.floorId = "int_tavern";
		s.x = s.actors.tomas.x;
		s.z = s.actors.tomas.z + 0.5;
		await call({
			op: "import",
			raw: JSON.stringify({
				campaign: s.campaign,
				schemaVersion: 2,
				active: 0,
				slots: [s, null, null, null],
				checkpoints: [s, null, null, null],
			}),
		});
		const messages = [];
		for (const live of [false, true, true]) {
			const reply = await call(
				{ op: "talk", actorId: "tomas", text: "Two cups?" },
				live,
			);
			messages.push(reply.line);
		}
		for(const provider of ["Groq","Gemini"]){
 worker.postMessage({access:{provider,model:"mock",key:"mock-only-example",limit:1}});
 const reply=await call({op:"talk",actorId:"tomas",text:"What news?"},true);
 if(JSON.stringify(reply).includes("mock-only-example"))throw Error("Unexpected credential in save");
 messages.push(reply.line);
 }
 worker.terminate();
 return messages;
	});
	assert.deepEqual(direct,["api.groq.com","generativelanguage.googleapis.com"]);
 assert.match(lines[3],/^Live AI · Groq .*The river froze/);
 assert.match(lines[4],/^Live AI · Gemini .*The river froze/);
 assert.match(lines[0], /^Offline guide/);
	assert.match(lines[1], /^Live AI · The bowls were warm/);
	assert.match(lines[2], /^Offline guide/);
	assert.equal(calls.length, 2);
	for (const data of calls) {
		const req = data as {
			version: number;
			actorId: string;
			context: { history: string[] };
		};
		assert.equal(req.version, 2);
		assert.equal(req.actorId, "tomas");
		assert(!("slots" in req.context));
	}
	assert.match(lines[2], /Daily limit/);
	console.log("Local chat, bounded AI context and 429 fallback passed");
	await page.goto(`${base}/play`);
	await page
		.locator("#cover")
		.getByText("Seize the Kingdom", { exact: true })
		.click();
	const opening = page.locator("#intro-montage");
	await opening.getByText("The king is dead.").waitFor();
	await opening.getByText("Pause").click();
	await page.screenshot({path: "/tmp/rootfall-opening.png"});
	for (let i = 0; i < 3; i++) await opening.getByText("Next →").click();
	await opening.getByText("Take command of the crossing").waitFor();
	await page.waitForSelector('body[data-pos="-42,40"]');
	await opening.getByText("Speak to Bram").click();
 await page.locator("form input").fill("Offer 5 crowns");
 await page.keyboard.press("Enter");
 await page.locator("#body").filter({hasText:/No money has changed hands/}).waitFor();
 await page.getByRole("button",{name:"Private business",exact:true}).click();
 await page.getByText(/Confirm bribe · 7 crowns/).click();
 await page.locator("#body").filter({hasText:/Purse · 5 crowns/}).waitFor();
 await page.screenshot({path:"/tmp/rootfall-business.png"});
 await page.getByText("Back to conversation",{exact:true}).click();
	await page.getByText("Read the watch notice", { exact: true }).click();
	await page.getByText("Append a field inspection to the notice").click();
	await page
		.locator("#body")
		.filter({ hasText: /At this hour/ })
		.waitFor();
	await page.locator("form input").fill("Send the grain first");
	await page.keyboard.press("Enter");
	await page
		.locator("#body")
		.filter({ hasText: /Raise the bar/ })
		.waitFor();
	await page.keyboard.press("Escape");
	await page.keyboard.press("j");
	await page.getByText("The watch ledger", {exact:true}).waitFor();
	await page.getByText("View crossing map").click();
	await page.getByText(/Aldric · Council Secretary/).waitFor();
	await page.keyboard.press("Escape");
	await page.waitForTimeout(2200);
	await page.screenshot({ path: "/tmp/rootfall-watch.png" });
	await page
		.locator("aside")
		.filter({ hasText: /1 delivered/ })
		.waitFor({ timeout: 26000 });
	await page.keyboard.press("p");
	await page.getByText("Kingdom · Orders & influence").click();
	await page.getByText("Return to free exploration").click();
	await page.waitForSelector('body[data-floor="int_town_hall"]');
	assert.deepEqual(errors, []);
	console.log("Typed convoy order and Sandbox restoration passed");
} finally {
	await browser.close();
}
