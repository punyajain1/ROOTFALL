import type { ActionReplyV2 } from "../shared/rf_types.ts";

export type Device = {
	backups: (hasSave: boolean) => HTMLElement[];
	live: () => boolean;
	mode:()=>string;
 configure:(access:import("../local/personal.ts").Access|"shared"|null)=>void;
};

export const device: Device | undefined = undefined;

export async function request(
	body: Record<string, unknown>,
	signal: AbortSignal | undefined,
	bodyEl: HTMLElement,
): Promise<ActionReplyV2> {
	const res = await fetch("/api/v2", {
		method: "POST",
		signal,
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
	if (res.status === 409) {
		const data = (await res.json()) as ActionReplyV2;
		return data;
	}
	if (!res.ok) {
		const err = await res.json().catch(() => ({ error: "Request failed" }));
		throw Error(String((err as { error?: string }).error || "Save error"));
	}
	if (res.headers.get("Content-Type")?.includes("ndjson") && res.body) {
		const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
		let buf = "";
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			buf += value;
			const lines = buf.split("\n");
			buf = lines.pop() || "";
			for (const line of lines) {
				try {
					bodyEl.textContent = (JSON.parse(line) as { text: string }).text;
				} catch {
					/* ignore partial */
				}
			}
		}
		return JSON.parse(buf) as ActionReplyV2;
	}
	return (await res.json()) as ActionReplyV2;
}

export function leave(batch: number[][]) {
	void fetch("/api/v2", {
		method: "POST",
		keepalive: true,
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ op: "walk", steps: batch }),
	});
}
