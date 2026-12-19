// Upgraded 5x5 chunk streaming engine for ROOTFALL v2.
// Features 0.5u beveled cobblestones, lush wildflowers & moss dressing, world-space
// animated pixel river shader, foreground dither cutaway, chimney smoke, bridge
// lanterns, prioritized build queue, and strict GPU disposal.

import * as T from "three";
import { buildLocationExterior, type AnimatedPart } from "./rf_buildings.ts";
import { seededRng } from "../shared/rf_seed.ts";
import { sharedGroundTexture, sharedVoxelTexture } from "./rf_textures_ext.ts";
import {
	BRIDGES,
	CHUNK_SIZE,
	LOCATIONS,
	WORLD_MAX_X,
	WORLD_MAX_Z,
	WORLD_MIN_X,
	WORLD_MIN_Z,
	chunkKeysAround,
	districtAt,
	heightAt,
	isWater,
	onBridge,
	onRoad,
	riverCenterZ,
} from "../shared/rf_world_map.ts";
import type { GraphicsPreset } from "../shared/rf_types.ts";

type ChunkEntry = {
	group: T.Group;
	animated: AnimatedPart[];
};

const PALETTES = {
	grassOpening: [0x2f4331, 0x263829, 0x354a34, 0x2b3e2e],
	grassVillage: [0x33472e, 0x3c4f33, 0x2b3e2b, 0x31442f],
	grassFields: [0x45532f, 0x3b4a2b, 0x525d33, 0x384628],
	grassWoods: [0x1b3227, 0x152922, 0x253e2e, 0x1f3628],
	grassMarsh: [0x253831, 0x1f302b, 0x2e4236, 0x23352f],
	grassFoothills: [0x373c41, 0x2e333a, 0x404448, 0x32373e],
	cobble: [0x5e5347, 0x6e6253, 0x4e483e, 0x736350, 0x584f44],
	water: [0x0f3b4f, 0x144355, 0x0a324b],
	wood: 0x4a2f22,
	plank: [0x78462b, 0x895638],
	pines: [0x0b1f1c, 0x142921, 0x1f3728, 0x2b432e, 0x374f35],
	elms: [0x243b2c, 0x2f432c, 0x3f5434, 0x525f36],
	flowers: [0xf3c65f, 0xf2dfc0, 0xc34937, 0x81ebdc],
};

function attachDitherCutaway(mat: T.MeshLambertMaterial): void {
	mat.onBeforeCompile = (shader) => {
		shader.fragmentShader = shader.fragmentShader.replace(
			"#include <clipping_planes_fragment>",
			`#include <clipping_planes_fragment>
if (vViewPosition.z < 29.0) {
  float radius = length(vViewPosition.xy * vec2(1.0, 0.85));
  float opacity = mix(0.14, 1.0, smoothstep(0.85, 1.85, radius));
  vec2 px = floor(gl_FragCoord.xy);
  float threshold = mod(dot(px, vec2(5., 3.)), 8.) / 8.;
  if (threshold >= opacity) discard;
}`,
		);
	};
}

function buildChunk(
	cx: number,
	cz: number,
	seed: number,
	foliageDensity: number,
	clock: { value: number },
): ChunkEntry {
	const group = new T.Group();
	const animated: AnimatedPart[] = [];
	const a = cx * CHUNK_SIZE;
	const b = cz * CHUNK_SIZE;
	const rng = seededRng(seed, 1, `${cx},${cz}`, "terrain");
	const solid: number[][] = [];
	const ground: number[][] = [];
	const lit: number[][] = [];
	const push = (x: number, y: number, z: number, w: number, h: number, d: number, c: number) =>
		solid.push([x, y, z, w, h, d, c]);
	const pushG = (x: number, y: number, z: number, w: number, h: number, d: number, c: number) =>
		ground.push([x, y, z, w, h, d, c]);

	const pick = (arr: number[]) => arr[Math.floor(rng() * arr.length)];
	let hasRiver = false;

	const pineTree = (x: number, h0: number, z: number, th: number) => {
		push(x, h0 + th * 0.28, z, 0.4, th * 0.56, 0.4, PALETTES.wood);
		for (let k = 0; k < 5; k++) {
			const w = th * (0.48 - k * 0.072);
			const y = h0 + th * (0.34 + k * 0.15);
			const tc = PALETTES.pines[k];
			push(x, y, z, w, th * 0.21, w * 0.72, tc);
			push(x, y, z, w * 0.72, th * 0.22, w, tc);
		}
	};

	const elmTree = (x: number, h0: number, z: number, th: number) => {
		push(x, h0 + th * 0.34, z, 0.38, th * 0.68, 0.38, PALETTES.wood);
		for (let j = 0; j < 10; j++) {
			const u = rng() * Math.PI * 2;
			const r = 0.55 + rng() * 0.85;
			const dy = 0.56 + rng() * 0.42;
			push(
				x + Math.cos(u) * r,
				h0 + th * dy,
				z + Math.sin(u) * r,
				0.82 + rng() * 0.35,
				0.65,
				0.86,
				pick(PALETTES.elms),
			);
		}
	};

	for (let x = a + 0.5; x < a + CHUNK_SIZE; x += 1) {
		for (let z = b + 0.5; z < b + CHUNK_SIZE; z += 1) {
			const h = heightAt(x, z, "surface");
			const outOfBounds =
				x < WORLD_MIN_X || x > WORLD_MAX_X || z < WORLD_MIN_Z || z > WORLD_MAX_Z;
			const br = onBridge(x, z);
			const wet = isWater(x, z);

			if (br) {
				for (const oz of [-0.25, 0.25]) {
					push(x, 0.26, z + oz, 1.03, 0.22, 0.49, rng() > 0.5 ? PALETTES.plank[0] : PALETTES.plank[1]);
				}
				const bInfo = BRIDGES.find((item) => Math.abs(x - item.x) <= item.hw);
				if (bInfo) {
					const edgeDist = Math.abs(x - bInfo.x);
					if (edgeDist > bInfo.hw - 0.85) {
						const ex = x + Math.sign(x - bInfo.x) * 0.38;
						push(ex, 0.72, z, 0.18, 0.98, 0.18, PALETTES.wood);
						push(ex, 0.95, z, 0.15, 0.14, 1.02, PALETTES.plank[1]);
						if (Math.abs(Math.abs(z - riverCenterZ(x)) - 2.15) < 0.75) {
							push(ex, 1.65, z, 0.14, 1.25, 0.14, PALETTES.wood);
							push(ex, 2.38, z, 0.44, 0.12, 0.44, 0x2c2220);
							push(ex, 2.48, z, 0.24, 0.1, 0.24, 0x524034);
							lit.push([ex, 2.08, z, 0.3, 0.42, 0.3, 0xffcc68]);
						}
					}
				}
				continue;
			}
			if (wet && !outOfBounds) {
				hasRiver = true;
				pushG(x, -0.36, z, 1.02, 0.38, 1.02, pick(PALETTES.water));
				continue;
			}
			const dist = districtAt(x, z);
			const road = onRoad(x, z);
			if (road && !outOfBounds) {
				// Crisp 0.5u beveled cobblestones matching the handcrafted old screenshots!
				for (const ox of [-0.25, 0.25]) {
					for (const oz of [-0.25, 0.25]) {
						push(
							x + ox,
							h - 0.05 + rng() * 0.025,
							z + oz,
							0.485,
							0.14,
							0.485,
							pick(PALETTES.cobble),
						);
						if (rng() < 0.12) {
							push(x + ox, h + 0.032, z + oz, 0.18, 0.028, 0.12, 0xa89a78);
						}
					}
				}
				continue;
			}
			const pal = outOfBounds
				? [0x262932, 0x2c2f3a, 0x1f222c]
				: dist === "opening"
					? PALETTES.grassOpening
					: dist === "village"
						? PALETTES.grassVillage
						: dist === "south_fields"
							? PALETTES.grassFields
							: dist === "west_woods"
								? PALETTES.grassWoods
								: dist === "east_marsh"
									? PALETTES.grassMarsh
									: PALETTES.grassFoothills;
			const tileH = 0.5 + h + (outOfBounds ? 2.5 + rng() * 3.5 : 0);
			pushG(x, h - tileH * 0.5 + 0.02, z, 1.01, tileH, 1.01, pick(pal));
			if (outOfBounds) continue;

			const nearLoc = LOCATIONS.some(
				(l) => Math.abs(x - l.x) < Math.max(6.4, l.hx + 3.4) && z > l.z - l.depth - 3 && z < l.z + 4.8,
			);
			if (nearLoc) {
				// Delicate grounded garden flora & pebbles near buildings (no unlit LED dots!)
				if (rng() < 0.25) {
					pushG(x, h + 0.08, z, 0.12, 0.16, 0.12, pick(PALETTES.elms));
					if (rng() < 0.42) pushG(x, h + 0.19, z, 0.11, 0.11, 0.11, pick(PALETTES.flowers));
				}
				continue;
			}

			const baseChance =
				dist === "west_woods"
					? 0.16
					: dist === "east_marsh"
						? 0.075
						: dist === "opening"
							? 0.11
							: dist === "south_fields"
								? 0.04
								: dist === "northern_foothills"
									? 0.05
									: 0.032;
			if (rng() < baseChance * foliageDensity) {
				const th = (dist === "west_woods" ? 4.6 : 3.4) + rng() * 3.4;
				if (rng() > 0.65 && dist !== "west_woods") elmTree(x, h, z, th);
				else pineTree(x, h, z, th);
			} else if (rng() < 0.52 * foliageDensity) {
				if (dist === "south_fields" && rng() < 0.52) {
					push(x, h + 0.24, z, 0.44, 0.48, 0.44, 0xc9a845);
					push(x + 0.14, h + 0.16, z, 0.26, 0.3, 0.26, 0x9e7d2e);
				} else if (dist === "northern_foothills" && rng() < 0.55) {
					push(x, h + 0.18, z, 0.62, 0.36, 0.54, 0x5c6068);
				} else if (dist === "east_marsh" && rng() < 0.45) {
					push(x, h + 0.32, z, 0.09, 0.64, 0.09, 0x456144);
					push(x + 0.14, h + 0.24, z, 0.09, 0.48, 0.09, 0x5d7247);
				} else {
					const gh = 0.16 + rng() * 0.3;
					pushG(x, h + gh * 0.5, z, 0.4, gh, 0.4, 0x39583c);
					pushG(x + 0.18, h + gh * 0.35, z + 0.12, 0.28, gh * 0.72, 0.28, 0x537043);
					if (rng() < 0.36) {
						pushG(
							x + (rng() - 0.5) * 0.24,
							h + gh + 0.06,
							z + (rng() - 0.5) * 0.24,
							0.12,
							0.12,
							0.12,
							pick(PALETTES.flowers),
						);
					}
				}
			} else if (rng() < 0.22) {
				pushG(x, h + 0.09, z, 0.38 + rng() * 0.2, 0.2, 0.36, 0x626862);
			}
		}
	}

	// Mount location exteriors whose front door falls inside this chunk!
	for (const loc of LOCATIONS) {
		if (loc.x >= a && loc.x < a + CHUNK_SIZE && loc.z >= b && loc.z < b + CHUNK_SIZE) {
			const built = buildLocationExterior(loc);
			built.group.position.set(loc.x, heightAt(loc.x, loc.z, "surface"), loc.z);
			group.add(built.group);
			animated.push(...built.animated);
		}
	}

	// Warm iron streetlamps along main avenues so pools of honey light connect the camp to town
	if (a === -12 && b % 12 === 0 && b >= -24 && b <= 48 && Math.abs(b - 34) > 5) {
		for (const side of [-1, 1]) {
			if (b === 12 && side === 1) continue; // keep guild approach tidy
			const lx = side * 3.4;
			const lz = b + 5.5;
			if (!isWater(lx, lz)) {
				const lh = heightAt(lx, lz, "surface");
				push(lx, lh + 1.35, lz, 0.19, 2.7, 0.19, PALETTES.wood);
				push(lx - side * 0.3, lh + 2.65, lz, 0.85, 0.15, 0.19, 0x261e22);
				push(lx - side * 0.55, lh + 2.86, lz, 0.42, 0.12, 0.42, 0x261e22);
				lit.push([lx - side * 0.55, lh + 2.48, lz, 0.3, 0.42, 0.3, 0xffc663]);
			}
		}
	}

	const geo = new T.BoxGeometry();
	const m4 = new T.Matrix4();
	const col = new T.Color();
	if (ground.length) {
		const gMesh = new T.InstancedMesh(
			geo,
			new T.MeshLambertMaterial({ map: sharedGroundTexture() }),
			ground.length,
		);
		ground.forEach(([x, y, z, w, h, d, c], k) => {
			gMesh.setMatrixAt(k, m4.makeScale(w, h, d).setPosition(x, y, z));
			gMesh.setColorAt(k, col.setHex(c));
		});
		gMesh.receiveShadow = true;
		group.add(gMesh);
	}
	if (solid.length) {
		const sMat = new T.MeshLambertMaterial({ map: sharedVoxelTexture() });
		attachDitherCutaway(sMat);
		const mesh = new T.InstancedMesh(geo, sMat, solid.length);
		solid.forEach(([x, y, z, w, h, d, c], k) => {
			mesh.setMatrixAt(k, m4.makeScale(w, h, d).setPosition(x, y, z));
			mesh.setColorAt(k, col.setHex(c));
		});
		mesh.castShadow = mesh.receiveShadow = true;
		group.add(mesh);
	}
	if (lit.length) {
		const mesh = new T.InstancedMesh(geo, new T.MeshBasicMaterial(), lit.length);
		lit.forEach(([x, y, z, w, h, d, c], k) => {
			mesh.setMatrixAt(k, m4.makeScale(w, h, d).setPosition(x, y, z));
			mesh.setColorAt(k, col.setHex(c));
		});
		group.add(mesh);
	}

	// Ported animated world-space pixel river shader crossing chunk seams cleanly!
	if (hasRiver) {
		const riverPlane = new T.Mesh(
			new T.PlaneGeometry(CHUNK_SIZE, CHUNK_SIZE),
			new T.MeshBasicMaterial({
				color: 0x5db9b8,
				transparent: true,
				opacity: 0.45,
			}),
		);
		riverPlane.position.set(a + CHUNK_SIZE * 0.5, -0.14, b + CHUNK_SIZE * 0.5);
		riverPlane.rotation.x = -Math.PI / 2;
		const mat = riverPlane.material as T.MeshBasicMaterial;
		mat.onBeforeCompile = (shader) => {
			shader.uniforms.riverTime = clock;
			shader.vertexShader =
				"varying vec2 wpos;\n" +
				shader.vertexShader.replace(
					"#include <begin_vertex>",
					`#include <begin_vertex>
wpos = (modelMatrix * vec4(position, 1.)).xz;`,
				);
			shader.fragmentShader =
				"varying vec2 wpos; uniform float riverTime;\n" +
				shader.fragmentShader.replace(
					"#include <color_fragment>",
					`#include <color_fragment>
float rc = 34.0 + sin(wpos.x * 0.032) * 3.2 + cos(wpos.x * 0.075) * 1.1;
float dRiver = abs(wpos.y - rc);
float inPool = step(length(wpos - vec2(-104.0, 31.0)), 3.6) + step(length(wpos - vec2(102.0, 22.0)), 3.4) + step(length(wpos - vec2(110.0, 8.0)), 3.2) + step(length(wpos - vec2(90.0, 12.0)), 2.8);
if (dRiver > 2.6 && inPool < 0.5) discard;
vec2 p = floor(wpos * 6.) / 6.;
float flow = p.x * 2.1 - riverTime * 1.25;
float dashRow = floor(wpos.y * 2.2);
float dashPhase = fract(wpos.x * 0.24 - riverTime * (0.14 + fract(dashRow * 0.37) * 0.08) + dashRow * 0.61);
float dash = step(0.84, dashPhase) * step(0.32, fract(wpos.y * 2.2)) * step(fract(wpos.y * 2.2), 0.56);
float wave = sin(flow + sin(p.y * 5.0)) * cos(p.y * 12. + flow * 0.3);
float bankFoam = step(2.28 + 0.12 * wave, dRiver) * step(dRiver, 2.65);
diffuseColor.rgb = mix(vec3(.04, .18, .28), vec3(.08, .27, .35), wave * .5 + .5);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.48, .88, .85), min(1.0, dash * 0.9 + bankFoam * 0.45));
diffuseColor.a = 0.88;`,
				);
		};
		group.add(riverPlane);
	}

	return { group, animated };
}

export function disposeGroup(group: T.Object3D): void {
	group.removeFromParent();
	const set = new Set<{ dispose: () => void }>();
	group.traverse((o) => {
		if (o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points) {
			set.add(o.geometry);
			for (const mat of [o.material].flat()) set.add(mat);
			if (o instanceof T.InstancedMesh) set.add(o);
		}
	});
	for (const r of set) r.dispose();
	if (group instanceof T.Group || group instanceof T.Scene) group.clear();
}

export class WorldChunkStreamer {
	private parent: T.Scene;
	private chunks = new Map<string, ChunkEntry>();
	private queue: string[] = [];
	private lastCell = "";
	private clock = { value: 0 };
	releasedCount = 0;
	foliageDensity = 0.85;
	private seed = 20261219;

	constructor(parent: T.Scene) {
		this.parent = parent;
	}

	setSeed(seed: number): void {
		if (this.seed !== seed) {
			this.seed = seed;
			this.clearAll();
		}
	}

	setPreset(preset: GraphicsPreset): void {
		this.foliageDensity =
			preset === "low" ? 0.5 : preset === "medium" ? 0.85 : preset === "high" ? 1.05 : 1.25;
	}

	clearAll(): void {
		for (const [, entry] of this.chunks) {
			disposeGroup(entry.group);
			this.releasedCount++;
		}
		this.chunks.clear();
		this.queue = [];
		this.lastCell = "";
	}

	update(
		x: number,
		z: number,
		t: number,
		active: boolean,
		instant = false,
	): { activeCount: number; traveling: boolean; animated: AnimatedPart[] } {
		this.clock.value = t;
		if (!active) {
			if (this.chunks.size) this.clearAll();
			return { activeCount: 0, traveling: false, animated: [] };
		}
		const cx = Math.floor(x / CHUNK_SIZE);
		const cz = Math.floor(z / CHUNK_SIZE);
		const cell = `${cx},${cz}`;
		if (cell !== this.lastCell) {
			this.lastCell = cell;
			const keep = chunkKeysAround(x, z, 2);
			for (const [key, entry] of this.chunks) {
				if (!keep.has(key)) {
					disposeGroup(entry.group);
					this.chunks.delete(key);
					this.releasedCount++;
				}
			}
			this.queue = [...keep]
				.filter((k) => !this.chunks.has(k))
				.sort((a, b) => {
					const [ax, az] = a.split(",").map(Number);
					const [bx, bz] = b.split(",").map(Number);
					return Math.hypot(ax - cx, az - cz) - Math.hypot(bx - cx, bz - cz);
				});
		}
		const budget = instant || this.chunks.size < 9 ? this.queue.length : 2;
		let builtNow = 0;
		while (builtNow < budget && this.queue.length) {
			const key = this.queue.shift() as string;
			if (this.chunks.has(key)) continue;
			const [a, b] = key.split(",").map(Number);
			const entry = buildChunk(a, b, this.seed, this.foliageDensity, this.clock);
			this.chunks.set(key, entry);
			this.parent.add(entry.group);
			builtNow++;
		}
		const animated: AnimatedPart[] = [];
		for (const entry of this.chunks.values()) {
			if (entry.animated.length) animated.push(...entry.animated);
		}
		return {
			activeCount: this.chunks.size,
			traveling: builtNow > 0 && !instant,
			animated,
		};
	}
}
