// Keep Wrangler isolated from the project's SQLite files, credentials and Node API.
import { spawn } from "node:child_process";
import { resolve } from "node:path";

const cwd = resolve("dist");
const child = spawn(
	process.execPath,
	[
		resolve("node_modules/wrangler/bin/wrangler.js"),
		"pages",
		"dev",
		resolve("dist/rootfall"),
		"--ip",
		"127.0.0.1",
		"--port",
		"4174",
		"--compatibility-date",
		"2026-05-01",
		"--local",
	],
	{
		cwd,
		stdio: "inherit",
		env: {
			HOME: process.env.HOME,
			PATH: process.env.PATH,
			TMPDIR: process.env.TMPDIR,
			WRANGLER_SEND_METRICS: "false",
			CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: "false",
		},
	},
);
for (const signal of ["SIGINT", "SIGTERM"] as const)
	process.on(signal, () => child.kill(signal));
child.on("exit", (code) => {
	process.exitCode = code ?? 0;
});
