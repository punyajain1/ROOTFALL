// Serve the static Pages build on 127.0.0.1:4174 with the same headers as
// production. No Wrangler, no Function, no access to project files outside dist.
import { createServer } from "node:http";
import { readFileSync, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";

const root = resolve("dist/rootfall");
const types: Record<string, string> = {
	".html": "text/html; charset=utf-8",
	".js": "text/javascript; charset=utf-8",
	".json": "application/json",
	".webmanifest": "application/manifest+json",
	".svg": "image/svg+xml",
	".png": "image/png",
	".jpg": "image/jpeg",
	".jpeg": "image/jpeg",
	".webp": "image/webp",
	".txt": "text/plain; charset=utf-8",
};
// Apply the `/*` block from _headers to every response.
const headers: Record<string, string> = {};
for (const line of readFileSync(join(root, "_headers"), "utf8").split("\n").slice(1)) {
	const m = line.match(/^\s+([A-Za-z-]+):\s*(.+)$/);
	if (m) headers[m[1]] = m[2];
}
function file(path: string) {
	const clean = normalize(decodeURIComponent(path)).replace(/^(\.\.[/\\])+/, "");
	const candidates = clean === "/" ? ["index.html"] : [clean, `${clean}.html`];
	for (const c of candidates) {
		const full = join(root, c);
		if (!full.startsWith(root)) continue;
		try {
			if (statSync(full).isFile()) return full;
		} catch {}
	}
}
const server = createServer((req, res) => {
	const url = new URL(req.url ?? "/", "http://127.0.0.1");
	if (req.method !== "GET" && req.method !== "HEAD") {
		res.writeHead(405).end();
		return;
	}
	const found = url.pathname.startsWith("/_") ? undefined : file(url.pathname);
	const target = found ?? join(root, "404.html");
	res.writeHead(found ? 200 : 404, {
		...headers,
		"Content-Type": types[extname(target)] ?? "application/octet-stream",
	});
	res.end(req.method === "HEAD" ? undefined : readFileSync(target));
});
server.listen(4174, "127.0.0.1", () =>
	console.log("ROOTFALL preview on http://127.0.0.1:4174 · Ctrl+C to stop"),
);
for (const signal of ["SIGINT", "SIGTERM"] as const)
	process.on(signal, () => server.close(() => process.exit(0)));
