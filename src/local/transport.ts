import type { ActionReplyV2 } from "../shared/rf_types.ts";
import type { Access } from "./personal.ts";

export type Device = {
	backups: (hasSave: boolean) => HTMLElement[];
	live: () => boolean;
	mode: () => string;
	configure: (access: Access | null) => void;
};

const worker = new Worker("/campaign.js", { type: "module" });
type Result = ActionReplyV2 | string;
const pending = new Map<
	number,
	{ resolve: (result: Result) => void; reject: (err: Error) => void }
>();
let next = 0;
let live = false;
let mode = "Off";
worker.onmessage = ({ data }) => {
	const call = pending.get(data.id);
	if (!call) return;
	pending.delete(data.id);
	if (data.error) call.reject(Error(data.error));
	else call.resolve(data.result);
};
worker.onerror = () => {
	for (const call of pending.values())
		call.reject(Error("The local game engine stopped. Reload ROOTFALL."));
	pending.clear();
};

async function send(body: Record<string, unknown>, signal?: AbortSignal) {
	signal?.throwIfAborted();
	const id = ++next;
	const cancel = () => worker.postMessage({ id, cancel: true });
	signal?.addEventListener("abort", cancel, { once: true });
	try {
		return await new Promise<Result>((resolve, reject) => {
			pending.set(id, { resolve, reject });
			worker.postMessage({ id, body, live });
		});
	} finally {
		signal?.removeEventListener("abort", cancel);
	}
}

export async function request(
	body: Record<string, unknown>,
	signal?: AbortSignal,
) {
	const result = await send(body, signal);
	if (typeof result === "string") throw Error("Unexpected campaign reply.");
	return result;
}
export function leave(steps: number[][]) {
	void send({ op: "walk", steps }).catch(() => undefined);
}

function backups(hasSave: boolean) {
	const status = document.createElement("p");
	status.setAttribute("role", "status");
	status.textContent =
		"Saved on this browser only. Export before clearing site data.";
	const actions: HTMLElement[] = [];
	const report = (err: unknown) => {
		status.textContent = err instanceof Error ? err.message : "Backup failed.";
	};
	function button(label: string, fn: () => Promise<void>) {
		const element = document.createElement("button");
		element.textContent = label;
		element.onclick = () => void fn().catch(report);
		actions.push(element);
	}
	if (hasSave)
		button("Export all journeys", async () => {
			const raw = await send({ op: "export" });
			if (typeof raw !== "string") return;
			const link = document.createElement("a");
			link.href = URL.createObjectURL(
				new Blob([raw], { type: "application/json" }),
			);
			link.download = "rootfall-kingdom.json";
			link.click();
			setTimeout(() => URL.revokeObjectURL(link.href), 10000);
		});
	button("Import backup", async () => {
		const picker = document.createElement("input");
		picker.type = "file";
		picker.accept = ".json";
		picker.onchange = () => {
			const file = picker.files?.[0];
			if (!file) return;
			if (file.size > 8 * 1024 * 1024)
				return report(Error("Backup exceeds 8 MB."));
			if (
				!confirm(
					"Replace all local journeys with this backup? Use only files you trust.",
				)
			)
				return;
			void file
				.text()
				.then((raw) => send({ op: "import", raw }))
				.then(() => location.reload())
				.catch(report);
		};
		picker.click();
	});
	if (hasSave)
		button("Recover previous backup", async () => {
			if (
				!confirm(
					"Restore all slots from before your last reset, replacement or import?",
				)
			)
				return;
			await send({ op: "recover" });
			location.reload();
		});
	return [status, ...actions];
}
export const device: Device = {
	backups,
	live: () => live,
	mode: () => mode,
	configure(access) {
		mode = access?.provider ?? "Off";
		live = !!access;
		worker.postMessage({ access });
	},
};
