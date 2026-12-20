// Build inserts a release ID and a complete list of public files.
const files = __FILES__;
const release = "__RELEASE__";
self.addEventListener("install", (event) => {
	event.waitUntil(caches.open(release).then(cache => cache.addAll(files.map(path => new Request(path, {cache:"reload"})))));
});
self.addEventListener("activate", (event) => {
	event.waitUntil((async () => {
		for (const name of await caches.keys()) {
			if (name.startsWith("rootfall-static-") && name !== release) await caches.delete(name);
		}
		await self.clients.claim();
	})());
});
self.addEventListener("fetch", (event) => {
	const url = new URL(event.request.url);
	const path = url.pathname === "/play/" ? "/play" : url.pathname;
	if (event.request.method !== "GET" || url.origin !== self.location.origin || !files.includes(path)) return;
	event.respondWith(caches.open(release).then(async cache => (await cache.match(path)) || fetch(event.request)));
});
