import type { ReadableSpan } from "@opentelemetry/sdk-trace-base";

/**
 * Optional dependency-free OTLP/HTTP JSON exporter (supports generic OTLP or
 * Langfuse OTEL ingestion when operator credentials are set in .env).
 * Never exports cookies, API keys, or prompt payloads.
 */
export function telemetryTarget(): { url: string; auth?: string } | null {
	const otlp = process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim();
	if (otlp) {
		try {
			const u = new URL(otlp);
			if (
				u.protocol === "https:" ||
				["127.0.0.1", "localhost"].includes(u.hostname)
			)
				return { url: `${u.href.replace(/\/+$/, "")}/v1/traces` };
		} catch {
			return null;
		}
	}
	const lfBase = process.env.LANGFUSE_BASE_URL?.trim();
	const pub = process.env.LANGFUSE_PUBLIC_KEY?.trim();
	const sec = process.env.LANGFUSE_SECRET_KEY?.trim();
	if (lfBase && pub && sec) {
		try {
			const u = new URL(lfBase);
			if (
				u.protocol === "https:" ||
				["127.0.0.1", "localhost"].includes(u.hostname)
			)
				return {
					url: `${u.href.replace(/\/+$/, "")}/api/public/otel/v1/traces`,
					auth: `Basic ${Buffer.from(`${pub}:${sec}`).toString("base64")}`,
				};
		} catch {
			return null;
		}
	}
	return null;
}

export function exportSpans(
	spans: ReadableSpan[],
	send: typeof fetch = fetch,
): boolean {
	const target = telemetryTarget();
	if (!target || !spans.length) return false;
	const payload = {
		resourceSpans: [
			{
				resource: {
					attributes: [
						{ key: "service.name", value: { stringValue: "rootfall" } },
					],
				},
				scopeSpans: [
					{
						scope: { name: "rootfall.mcp" },
						spans: spans.map((s) => ({
							traceId: s.spanContext().traceId,
							spanId: s.spanContext().spanId,
							name: s.name,
							startTimeUnixNano: String(
								s.startTime[0] * 1_000_000_000 + s.startTime[1],
							),
							endTimeUnixNano: String(
								s.endTime[0] * 1_000_000_000 + s.endTime[1],
							),
							attributes: Object.entries(s.attributes)
								.filter(([, v]) => typeof v === "string" || typeof v === "number")
								.map(([key, v]) => ({
									key,
									value:
										typeof v === "number"
											? { intValue: String(Math.round(v)) }
											: { stringValue: String(v).slice(0, 120) },
								})),
						})),
					},
				],
			},
		],
	};
	void send(target.url, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			...(target.auth ? { Authorization: target.auth } : {}),
		},
		body: JSON.stringify(payload),
		signal: AbortSignal.timeout(2000),
	}).catch(() => {});
	return true;
}
