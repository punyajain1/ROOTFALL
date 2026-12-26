import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { once } from "node:events";
import assert from "node:assert/strict";

// Reproduce an already controlled origin without touching the player's profile.
let old = true;
const server = createServer((req, res) => {
	const path = new URL(req.url, "http://localhost").pathname;
	if (!/^\/[a-z0-9._-]*$/i.test(path)) return res.writeHead(404).end();
	const file =
		path === "/"
			? "index.html"
			: path === "/play"
				? "play.html"
				: path.slice(1);
	res.setHeader("Cache-Control", "no-cache");
	res.setHeader(
		"Content-Type",
		file.endsWith(".js") ? "text/javascript" : "text/html",
	);
	if (old && path === "/")
		return res.end(
			'<title>The Clock Tower Mystery</title><script src="/install.js"></script>',
		);
	if (old && path === "/sw.js")
		return res.end(`
		self.oninstall = e => e.waitUntil(caches.open("rootfall-static-old").then(c => c.add("/")));
		self.onactivate = e => e.waitUntil(clients.claim());
		self.onfetch = e => e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
	`);
	try {
		res.end(readFileSync(`dist/rootfall/${file}`));
	} catch {
		res.writeHead(404).end();
	}
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const browser = await chromium.launch({ channel: "chrome" });
try {
	const page = await browser.newPage();
	page.setDefaultTimeout(12000);
	await page.goto(`http://127.0.0.1:${server.address().port}`);
	await page.waitForFunction(() => !!navigator.serviceWorker.controller);
	assert.equal(await page.title(), "The Clock Tower Mystery");
	await page.evaluate(async () => {
		await new Promise((resolve, reject) => {
			const request = indexedDB.open("upgrade-test", 1);
			request.onupgradeneeded = () =>
				request.result.createObjectStore("slots").put("kept", 3);
			request.onsuccess = () => {
				request.result.close();
				resolve();
			};
			request.onerror = reject;
		});
	});
	old = false;
	await page.evaluate(async () => {
		await (await navigator.serviceWorker.ready).update();
	});
	await page.getByText("The king is dead. His orders still stand.").waitFor();
	await page.context().setOffline(true);
	await page.reload();
	await page.getByText("The king is dead. His orders still stand.").waitFor();
	assert.equal(
		await page.evaluate(
			() =>
				new Promise((resolve) => {
					const req = indexedDB.open("upgrade-test");
					req.onsuccess = () => {
						const read = req.result
							.transaction("slots")
							.objectStore("slots")
							.get(3);
						read.onsuccess = () => resolve(read.result);
					};
				}),
		),
		"kept",
	);
	console.log(
		"Old landing upgraded in place, offline reload and IndexedDB marker passed",
	);
} finally {
	await browser.close();
	server.close();
}
