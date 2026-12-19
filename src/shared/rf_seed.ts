// Deterministic PRNG streams derived from (worldSeed, generatorVersion, area, category).
// NEVER used to pick player origin, essential story facts, or proof sources.

export function hashStream(...parts: (string | number)[]): number {
	let h = 2166136261 >>> 0;
	for (const part of parts) {
		const s = String(part);
		for (let i = 0; i < s.length; i++) {
			h ^= s.charCodeAt(i);
			h = Math.imul(h, 16777619) >>> 0;
		}
		h ^= 0xff;
		h = Math.imul(h, 16777619) >>> 0;
	}
	return h === 0 ? 1 : h;
}

export function seededRng(
	worldSeed: number,
	generatorVersion: number,
	area: string,
	category: string,
): () => number {
	let state = hashStream(worldSeed, generatorVersion, area, category) >>> 0;
	return () => {
		// Mulberry32: fast, deterministic, good uniformity for scenery & ambient streams.
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

export function pickSeeded<T>(rng: () => number, items: readonly T[]): T {
	return items[Math.floor(rng() * items.length) % items.length];
}
