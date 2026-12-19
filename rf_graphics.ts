// Adaptive laptop graphics manager: Auto + manual Low / Medium / High / Ultra.
// Clues, actors, collisions, and story outcomes stay 100% identical across presets.

import type { GraphicsMode, GraphicsPreset } from "./rf_types.ts";

export type PresetConfig = {
	id: GraphicsPreset;
	label: string;
	resolution: number;
	shadows: boolean;
	shadowSize: number;
	bloom: boolean;
	bloomStrength: number;
	particleRatio: number;
	foliageDensity: number;
	fogNear: number;
	fogFar: number;
	distantDetail: boolean;
};

export const GRAPHICS_PRESETS: Record<GraphicsPreset, PresetConfig> = {
	low: {
		id: "low",
		label: "Low",
		resolution: 0.5,
		shadows: false,
		shadowSize: 512,
		bloom: false,
		bloomStrength: 0,
		particleRatio: 0.35,
		foliageDensity: 0.45,
		fogNear: 28,
		fogFar: 58,
		distantDetail: false,
	},
	medium: {
		id: "medium",
		label: "Medium",
		resolution: 0.75,
		shadows: true,
		shadowSize: 1024,
		bloom: true,
		bloomStrength: 0.14,
		particleRatio: 0.65,
		foliageDensity: 0.75,
		fogNear: 34,
		fogFar: 68,
		distantDetail: true,
	},
	high: {
		id: "high",
		label: "High",
		resolution: 1.0,
		shadows: true,
		shadowSize: 2048,
		bloom: true,
		bloomStrength: 0.2,
		particleRatio: 0.9,
		foliageDensity: 1.0,
		fogNear: 40,
		fogFar: 82,
		distantDetail: true,
	},
	ultra: {
		id: "ultra",
		label: "Ultra",
		resolution: 1.0,
		shadows: true,
		shadowSize: 2048,
		bloom: true,
		bloomStrength: 0.25,
		particleRatio: 1.0,
		foliageDensity: 1.25,
		fogNear: 46,
		fogFar: 98,
		distantDetail: true,
	},
};

const TIER_ORDER: readonly GraphicsPreset[] = ["low", "medium", "high", "ultra"];

export function percentile95(samples: readonly number[]): number {
	if (!samples.length) return 0;
	const sorted = [...samples].sort((a, b) => a - b);
	const idx = Math.min(
		sorted.length - 1,
		Math.max(0, Math.ceil(sorted.length * 0.95) - 1),
	);
	return sorted[idx];
}

export class AdaptiveGraphics {
	mode: GraphicsMode;
	effective: GraphicsPreset;
	private samples: number[] = [];
	private windowStartMs = 0;
	private slowWindows = 0;
	private fastElapsedMs = 0;
	private lastSwitchMs = -99999;
	private warmupMs = 2500;
	private totalPlayMs = 0;
	travelStalls = 0;
	lastP95Ms = 0;
	history: { atMs: number; from: GraphicsPreset; to: GraphicsPreset; p95: number }[] = [];

	constructor(initialMode: GraphicsMode = "auto", initialEffective: GraphicsPreset = "medium") {
		this.mode = initialMode;
		this.effective = initialMode === "auto" ? initialEffective : initialMode;
	}

	config(): PresetConfig {
		return GRAPHICS_PRESETS[this.effective];
	}

	setMode(mode: GraphicsMode, nowMs = 0): void {
		this.mode = mode;
		if (mode !== "auto") {
			this.effective = mode;
		}
		this.slowWindows = 0;
		this.fastElapsedMs = 0;
		this.samples = [];
		this.windowStartMs = nowMs;
	}

	/**
	 * Feed one visible gameplay frame duration.
	 * Excludes menus, pauses, hidden tabs, and initial warmup.
	 * Returns true if the effective tier changed.
	 */
	recordFrame(
		frameMs: number,
		nowMs: number,
		opts: { active: boolean; traveling?: boolean } = { active: true },
	): boolean {
		if (!opts.active || !Number.isFinite(frameMs) || frameMs <= 0) return false;
		if (opts.traveling && frameMs > 50) {
			this.travelStalls++;
			// Keep chunk-load stalls isolated from steady-state Auto downgrade.
			return false;
		}
		this.totalPlayMs += frameMs;
		if (this.totalPlayMs < this.warmupMs) return false;
		if (this.windowStartMs === 0) this.windowStartMs = nowMs;
		this.samples.push(Math.min(frameMs, 250));
		const elapsed = nowMs - this.windowStartMs;
		if (elapsed < 5000) return false;
		const p95 = percentile95(this.samples);
		this.lastP95Ms = Math.round(p95 * 10) / 10;
		this.samples = [];
		this.windowStartMs = nowMs;

		if (this.mode !== "auto") return false;
		const idx = TIER_ORDER.indexOf(this.effective);
		const cooldownOk = nowMs - this.lastSwitchMs >= 10000;

		if (p95 > 33) {
			this.slowWindows++;
			this.fastElapsedMs = 0;
			if (this.slowWindows >= 2 && idx > 0 && cooldownOk) {
				const prev = this.effective;
				this.effective = TIER_ORDER[idx - 1];
				this.slowWindows = 0;
				this.lastSwitchMs = nowMs;
				this.history.push({ atMs: nowMs, from: prev, to: this.effective, p95 });
				return true;
			}
		} else if (p95 < 22) {
			this.slowWindows = 0;
			this.fastElapsedMs += elapsed;
			if (this.fastElapsedMs >= 30000 && idx < TIER_ORDER.length - 1 && cooldownOk) {
				const prev = this.effective;
				this.effective = TIER_ORDER[idx + 1];
				this.fastElapsedMs = 0;
				this.lastSwitchMs = nowMs;
				this.history.push({ atMs: nowMs, from: prev, to: this.effective, p95 });
				return true;
			}
		} else {
			this.slowWindows = 0;
			this.fastElapsedMs = 0;
		}
		return false;
	}
}

export function loadGraphicsPreference(): GraphicsMode {
	try {
		const raw = localStorage.getItem("rootfall.v2.graphics");
		if (raw === "auto" || raw === "low" || raw === "medium" || raw === "high" || raw === "ultra") {
			return raw;
		}
		// Map legacy saved scale to manual preset cleanly.
		const legacy = localStorage.getItem("rootfall.settings");
		if (legacy) {
			const parsed = JSON.parse(legacy) as { resolution?: number };
			if (parsed.resolution === 0.5) return "low";
			if (parsed.resolution === 1) return "high";
			if (parsed.resolution === 0.75) return "medium";
		}
	} catch {
		/* Ignore storage access errors. */
	}
	return "auto";
}

export function saveGraphicsPreference(mode: GraphicsMode): void {
	try {
		localStorage.setItem("rootfall.v2.graphics", mode);
	} catch {
		/* Ignore storage access errors. */
	}
}
