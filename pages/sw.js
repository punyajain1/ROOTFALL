// Build inserts a release ID and a complete list of public files.
const files = __FILES__;
const release = "__RELEASE__";
self.addEventListener("install", (event) => {
	event.waitUntil((async () => {
		const cache = await caches.open(release);
		await cache.addAll(files.map(path => new Request(path, {cache:"reload"})));
		await self.skipWaiting();
	})());
});
self.addEventListener("activate", (event) => {
	event.waitUntil((async () => {
		const previous = (await caches.keys()).filter(name => name.startsWith("rootfall-static-") && name !== release);
		await self.clients.claim();
		for (const name of previous) {
			await caches.delete(name);
		}
		// Old landing pages have no update listener. Never interrupt a game tab.
		if (previous.length) {
			for (const client of await self.clients.matchAll({type:"window"})) {
				if (new URL(client.url).pathname === "/") void client.navigate(client.url).catch(() => {});
			}
		}
	})());
});
self.addEventListener("fetch", (event) => {
	const url = new URL(event.request.url);
	const path = url.pathname === "/play/" ? "/play" : url.pathname;
	if (event.request.method !== "GET" || url.origin !== self.location.origin || !files.includes(path)) return;
	event.respondWith(caches.open(release).then(async cache => (await cache.match(path)) || fetch(event.request)));
});
