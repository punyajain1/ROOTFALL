import { build } from "esbuild";
import {
	mkdirSync,
	readFileSync,
	writeFileSync,
	readdirSync,
	renameSync,
	rmSync,
	existsSync,
} from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { icon, valley } from "./pages-art.ts";

const out = "dist/rootfall";
const stage = `dist/.rootfall-${process.pid}`;
mkdirSync(stage, { recursive: true });
const write = (name: string, data: Buffer | string) =>
	writeFileSync(`${stage}/${name}`, data);
const result = await build({
	entryPoints: {
		game: "src/client/rf_game.ts",
		campaign: "src/local/campaign-worker.ts",
		terrain: "src/client/rf_terrain_worker.ts",
	},
	plugins: [
		{
			name: "device-transport",
			setup(b) {
				b.onResolve({ filter: /^\.\/rf_transport\.ts$/ }, () => ({
					path: resolve("src/local/transport.ts"),
				}));
			},
		},
	],
	format: "esm",
	platform: "browser",
	target: "es2022",
	minify: true,
	bundle: true,
	legalComments: "eof",
	metafile: true,
	outdir: stage,
});
for (const path of Object.keys(result.metafile.inputs)) {
	if (
		path.startsWith("src/server/") ||
		path.includes("gateway.ts") ||
		path.includes("rf_transport.ts")
	)
		throw Error(`Server dependency in web build: ${path}`);
}
for (const name of [
	"_headers",
	"_routes.json",
	"404.html",
	"index.html",
	"install.js",
	"manifest.webmanifest",
])
	write(name, readFileSync(`pages/${name}`));
const read = (p: string) => readFileSync(p, "utf8");
write(
	"play.html",
	read("index.html")
		.replace(/<script type="importmap">.*?<\/script>/, "")
		.replace("/src/client/rf_game.ts", "/game.js")
		.replace(
			"<head>",
			'<head><link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#091419"><script src="/install.js" defer></script>',
		),
);
write("valley.svg", valley());
write(
	"lantern.svg",
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#252021" d="M16 0 29 10v17L16 32 3 27V10Z"/><path fill="#ffc65a" d="M16 5 23 16 16 27 9 16Z"/></svg>',
);
for (const n of [192, 512]) write(`icon-${n}.png`, icon(n));
const licenses = ["three", "inkjs", "n8ao", "postprocessing", "zod"].map(
	(pkg) => {
		const dir = `node_modules/${pkg}/`;
		const file = readdirSync(dir).find((name) =>
			/^license(\..*)?$/i.test(name),
		);
		if (!file) throw Error(`Missing license for ${pkg}`);
		return `${pkg}\n${read(dir + file)}`;
	},
);
write("licenses.txt", licenses.join("\n\n"));
const sw = read("pages/sw.js");
const hash = createHash("sha256").update(sw);
const files: string[] = [];
for (const name of readdirSync(stage).sort()) {
	hash.update(name).update(readFileSync(`${stage}/${name}`));
	if (!name.startsWith("_") && name !== "404.html")
		files.push(
			name === "index.html" ? "/" : name === "play.html" ? "/play" : `/${name}`,
		);
}
write(
	"sw.js",
	sw
		.replace("__FILES__", JSON.stringify(files))
		.replace(
			"__RELEASE__",
			`rootfall-static-${hash.digest("hex").slice(0, 20)}`,
		),
);
// Keep the AI Function outside the public asset directory. The dist folder
// is an independently deployable Pages project with no Node server or .env.
await build({
	entryPoints: ["functions/api/chat.ts"],
	outfile: "dist/functions/api/chat.js",
	format: "esm",
	platform: "browser",
	target: "es2022",
	bundle: true,
	minify: true,
});
writeFileSync("dist/budget.sql", read("cloudflare/budget.sql"));
if (existsSync(out)) {
	if (!read(`${out}/sw.js`).includes("rootfall-static-"))
		throw Error("Unexpected output directory");
	rmSync(out, { recursive: true });
}
renameSync(stage, out);
console.log(`Pages build ready in ${out}`);
