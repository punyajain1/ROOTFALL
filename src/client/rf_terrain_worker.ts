import { generateTerrain, type TerrainJob } from "./rf_terrain.ts";

self.onmessage = ({ data }: MessageEvent<TerrainJob>) => {
	const [cx, cz] = data.key.split(",").map(Number);
	self.postMessage({
		...data,
		terrain: generateTerrain(cx, cz, data.seed, data.density),
	});
};
