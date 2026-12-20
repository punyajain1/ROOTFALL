// Cached procedural pixel-art textures for ROOTFALL v2 (shared globally, zero per-chunk leak).

import * as T from "three";

let cachedVoxel: T.CanvasTexture | undefined;
let cachedGround: T.CanvasTexture | undefined;

export function sharedVoxelTexture(): T.CanvasTexture {
	if (cachedVoxel) return cachedVoxel;
	const c = document.createElement("canvas");
	c.width = c.height = 16;
	const ctx = c.getContext("2d");
	if (ctx) {
		ctx.fillStyle = "#ececec";
		ctx.fillRect(0, 0, 16, 16);
		let seed = 419;
		const rand = () => {
			seed = (seed * 16807) % 2147483647;
			return seed / 2147483647;
		};
		for (let y = 0; y < 16; y++) {
			for (let x = 0; x < 16; x++) {
				const edge = x === 0 || y === 0 ? 12 : x === 15 || y === 15 ? -14 : 0;
				const grain = Math.round((rand() - 0.5) * 20);
				const v = Math.max(185, Math.min(255, 236 + edge + grain));
				ctx.fillStyle = `rgb(${v},${v},${v})`;
				ctx.fillRect(x, y, 1, 1);
			}
		}
	}
	const tex = new T.CanvasTexture(c);
	tex.magFilter = T.LinearFilter;
	tex.minFilter = T.LinearMipmapLinearFilter;
	tex.generateMipmaps = true;
	tex.anisotropy = 4;
	tex.colorSpace = T.SRGBColorSpace;
	cachedVoxel = tex;
	return tex;
}

/** Soft organic grain without harsh outer grid bevels for seamless ground & cobble tiles. */
export function sharedGroundTexture(): T.CanvasTexture {
	if (cachedGround) return cachedGround;
	const c = document.createElement("canvas");
	c.width = c.height = 16;
	const ctx = c.getContext("2d");
	if (ctx) {
		let seed = 911;
		const rand = () => {
			seed = (seed * 16807) % 2147483647;
			return seed / 2147483647;
		};
		for (let y = 0; y < 16; y++) {
			for (let x = 0; x < 16; x++) {
				const grain = Math.round((rand() - 0.5) * 24);
				const v = Math.max(205, Math.min(255, 240 + grain));
				ctx.fillStyle = `rgb(${v},${v},${v})`;
				ctx.fillRect(x, y, 1, 1);
			}
		}
	}
	const tex = new T.CanvasTexture(c);
	tex.magFilter = T.LinearFilter;
	tex.minFilter = T.LinearMipmapLinearFilter;
	tex.generateMipmaps = true;
	tex.anisotropy = 4;
	tex.colorSpace = T.SRGBColorSpace;
	cachedGround = tex;
	return tex;
}

let relief: T.DataTexture | undefined;

// Tile-safe tangent normals for softly worn masonry and timber edges.
export function sharedRelief() {
	if (relief) return relief;
	const size = 32;
	const pixels = new Uint8Array(size * size * 4);
	const slope = (i: number) => Math.exp(-i * 0.85) - Math.exp((i + 1 - size) * 0.85);
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			const offset = (y * size + x) * 4;
			pixels.set([128 - 45 * slope(x) + 3 * Math.sin(y * 1.7), 128 - 45 * slope(y), 255, 255], offset);
		}
	}
	relief = new T.DataTexture(pixels, size, size);
	relief.magFilter = T.LinearFilter;
	relief.minFilter = T.LinearMipmapLinearFilter;
	relief.generateMipmaps = true;
	relief.needsUpdate = true;
	return relief;
}
