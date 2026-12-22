import {
	instruction,
	parseDecision,
	parseTurn,
	type contextFor,
} from "../campaign/turn.ts";
import type { NpcId } from "../shared/rf_types.ts";

const routes = {
	Groq: "https://api.groq.com/openai/v1/chat/completions",
	Gemini:
		"https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
};
export type Access = {
	provider: keyof typeof routes;
	key: string;
	model: string;
	limit: number;
};

export function personalSession(config: Access, send = fetch) {
	const { provider, key, model, limit } = config;
	if (
		!Object.hasOwn(routes, provider) ||
		!/^[!-~]{8,512}$/.test(key) ||
		!/^[\w./:-]{1,100}$/.test(model) ||
		!Number.isSafeInteger(limit) ||
		limit < 1 ||
		limit > 100
	)
		throw Error("Invalid AI settings");
	const stop = new AbortController();
	let left = limit;
	async function call(system: string, user: string, signal: AbortSignal) {
		const res = await send(routes[provider], {
			method: "POST",
			credentials: "omit",
			redirect: "error",
			cache: "no-store",
			referrerPolicy: "no-referrer",
			signal: AbortSignal.any([stop.signal, signal, AbortSignal.timeout(13000)]),
			headers: {
				"Content-Type": "application/json",
				Authorization: `Bearer ${key}`,
			},
			body: JSON.stringify({
				model,
				max_tokens: 400,
				...(provider === "Groq" && model.startsWith("openai/gpt-oss-")
					? { reasoning_effort: "low" }
					: {}),
				response_format: { type: "json_object" },
				messages: [
					{ role: "system", content: system },
					{ role: "user", content: user },
				],
			}),
		});
		if (!res.ok) return;
		const raw = (await res.json())?.choices?.[0]?.message?.content;
		return typeof raw === "string" && !raw.includes(key) ? raw : undefined;
	}
	return {
		disconnect: () => stop.abort(),
		left: () => left,
		/** One agent decision about a notice. Counts against the same request cap. */
		async think(prompt: { system: string; user: string }, signal: AbortSignal) {
			if (stop.signal.aborted || signal.aborted || !left) return;
			left--;
			try {
				const raw = await call(prompt.system, prompt.user, signal);
				return raw ? parseDecision(raw) : undefined;
			} catch {
				return;
			}
		},
		async ask(
			id: NpcId,
			question: string,
			context: ReturnType<typeof contextFor>,
			signal: AbortSignal,
		) {
			const off = (reason: string) => ({
				text: "",
				source: `Offline guide · ${provider} · ${reason}`,
			});
			if (stop.signal.aborted || signal.aborted) return off("Cancelled");
			if (!left) return off("Session limit reached");
			left--;
			try {
				const res = await send(routes[provider], {
					method: "POST",
					credentials: "omit",
					redirect: "error",
					cache: "no-store",
					referrerPolicy: "no-referrer",
					signal: AbortSignal.any([
						stop.signal,
						signal,
						AbortSignal.timeout(13000),
					]),
					headers: {
						"Content-Type": "application/json",
						Authorization: `Bearer ${key}`,
					},
					body: JSON.stringify({
						model,
						max_tokens: 900,
						...(provider === "Groq" && model.startsWith("openai/gpt-oss-")
							? { reasoning_effort: "low" }
							: {}),
						response_format: { type: "json_object" },
						messages: [
							{
								role: "system",
								content: instruction(id, context.flags.includes("trial")),
							},
							{
								role: "user",
								content: JSON.stringify({ question, ...context }),
							},
						],
					}),
				});
				if (!res.ok)
					return off(
						res.status === 429
							? "Provider limit"
							: [401, 403].includes(res.status)
								? "Check API key"
								: "Check model or access",
					);
				const raw = (await res.json())?.choices?.[0]?.message?.content;
				const turn =
					typeof raw === "string" && !raw.includes(key) && parseTurn(raw);
				return turn
					? {
							text: turn.reply,
							source: `Live AI · ${provider} · ${left} left`,
							turn,
						}
					: off("Invalid reply");
			} catch (e) {
				return off(
					stop.signal.aborted
						? "Disconnected"
						: e instanceof Error && e.name === "TimeoutError"
							? "Timed out"
							: "Connection failed",
				);
			}
		},
	};
}
