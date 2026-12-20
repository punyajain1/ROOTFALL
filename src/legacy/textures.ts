import * as T from "three";

let cachedVoxel: T.CanvasTexture | undefined;

/**
 * Generates a crisp 16×16 nearest-filtered pixel-art bevel + grain texture.
 * Near-white values multiply cleanly against per-instance colors without
 * muddying region palettes.
 */
export function voxelTexture(): T.CanvasTexture {
	if (cachedVoxel) return cachedVoxel;
	const size = 16;
	const canvas = document.createElement("canvas");
	canvas.width = size;
	canvas.height = size;
	const ctx = canvas.getContext("2d");
	if (ctx) {
		let seed = 919;
		const rand = () => {
			seed = (seed * 16807) % 2147483647;
			return seed / 2147483647;
		};
		for (let y = 0; y < size; y++) {
			for (let x = 0; x < size; x++) {
				const border = x === 0 || y === 0 || x === size - 1 || y === size - 1;
				const topLeft = x === 1 || y === 1;
				const grain = (rand() - 0.5) * 14;
				const base = border ? 228 : topLeft ? 250 : 244;
				const v = Math.max(205, Math.min(255, Math.round(base + grain)));
				ctx.fillStyle = `rgb(${v},${v},${Math.max(200, v - 2)})`;
				ctx.fillRect(x, y, 1, 1);
			}
		}
	}
	const tex = new T.CanvasTexture(canvas);
	tex.magFilter = T.NearestFilter;
	tex.minFilter = T.LinearMipmapLinearFilter;
	tex.generateMipmaps = true;
	tex.anisotropy = 4;
	tex.colorSpace = T.SRGBColorSpace;
	cachedVoxel = tex;
	return tex;
}
