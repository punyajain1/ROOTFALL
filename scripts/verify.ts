import { spawn } from "node:child_process";
import { once } from "node:events";
const child = spawn(process.execPath, ["src/server/server.ts"], {
	env: { SAVE: ":memory:", PORT: "4198", PROVIDER: "offline" },
	stdio: ["ignore", "pipe", "inherit"],
});
try {
	await Promise.race([
		once(child.stdout, "data"),
		once(child, "exit").then(() => {
			throw Error("Test server exited");
		}),
	]);
	await import("./play.ts");
} finally {
	child.kill();
}
