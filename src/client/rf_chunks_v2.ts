// Upgraded 5x5 chunk streaming engine for ROOTFALL v2.
// Features 0.5u beveled cobblestones, lush wildflowers & moss dressing, world-space
// animated pixel river shader, foreground dither cutaway, chimney smoke, bridge
// lanterns, prioritized build queue, and strict GPU disposal.

import * as T from "three";
import { buildLocationExterior, type AnimatedPart } from "./rf_buildings.ts";
import { sharedGroundTexture, sharedRelief, sharedVoxelTexture } from "./rf_textures_ext.ts";
import { CHUNK_SIZE, LOCATIONS, chunkKeysAround, heightAt } from "../shared/rf_world_map.ts";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { generateTerrain, type Terrain, type TerrainJob } from "./rf_terrain.ts";
import type { GraphicsPreset } from "../shared/rf_types.ts";

type ChunkEntry = {
	group: T.Group;
	animated: AnimatedPart[];
	detail: T.InstancedMesh[];
	lights: T.PointLight[];
	x: number;
	z: number;
};

// One pair of immutable geometries shared across chunk unloads and revisits.
const cube = new T.BoxGeometry();
const bevel = new RoundedBoxGeometry(1, 1, 1, 1, 0.045);
cube.userData.pooled = bevel.userData.pooled = true;

function attachDitherCutaway(mat: T.MeshLambertMaterial, clock: { value: number }): void {
	mat.onBeforeCompile = (shader) => {
		shader.uniforms.windTime = clock;
		shader.vertexShader = `uniform float windTime;
${shader.vertexShader.replace(
			"#include <begin_vertex>",
			`#include <begin_vertex>
#ifdef USE_INSTANCING_COLOR
if (instanceColor.g > instanceColor.r * 1.14 && instanceColor.g > instanceColor.b) {
  vec3 anchor = instanceMatrix[3].xyz;
  float breeze = sin(windTime * 1.7 + anchor.x * .48 + anchor.z * .21);
  transformed.x += (position.y + .5) * breeze * .026;
}
#endif`)}`;
		shader.fragmentShader = shader.fragmentShader.replace(
			"#include <clipping_planes_fragment>",
			`#include <clipping_planes_fragment>
if (isOrthographic && vViewPosition.z < 29.0) {
  float radius = length(vViewPosition.xy * vec2(1.0, 0.85));
  float opacity = mix(0.055, 1.0, smoothstep(1.25, 2.35, radius));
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
	terrain: Terrain,
	clock: { value: number },
): ChunkEntry {
	const group = new T.Group();
	const animated: AnimatedPart[] = [];
	const a = cx * CHUNK_SIZE;
	const b = cz * CHUNK_SIZE;
	const { ground, solid, lit, hasRiver } = terrain;
	// Mount location exteriors whose front door falls inside this chunk!
	for (const loc of LOCATIONS) {
		if (loc.x >= a && loc.x < a + CHUNK_SIZE && loc.z >= b && loc.z < b + CHUNK_SIZE) {
			const built = buildLocationExterior(loc);
			built.group.position.set(loc.x, heightAt(loc.x, loc.z, "surface"), loc.z);
			group.add(built.group);
			animated.push(...built.animated);
		}
	}

	const geo = cube;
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
		attachDitherCutaway(sMat, clock);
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
vec2 p = wpos;
float flow = p.x * 2.1 - riverTime * 1.25;
float dashRow = floor(wpos.y * 2.2);
float dashPhase = fract(wpos.x * 0.24 - riverTime * (0.14 + fract(dashRow * 0.37) * 0.08) + dashRow * 0.61);
float dash = step(0.84, dashPhase) * step(0.32, fract(wpos.y * 2.2)) * step(fract(wpos.y * 2.2), 0.56);
float wave = sin(flow + sin(p.y * 5.0)) * cos(p.y * 12. + flow * 0.3);
float bankFoam = step(2.28 + 0.12 * wave, dRiver) * step(dRiver, 2.65);
diffuseColor.rgb = mix(vec3(.04, .18, .28), vec3(.08, .27, .35), wave * .5 + .5);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.48, .88, .85), min(1.0, dash * 0.9 + bankFoam * 0.45));
vec3 eye = normalize(cameraPosition - vec3(wpos.x, -.14, wpos.y));
vec3 normal = normalize(vec3(.06 * wave, 1., .09 * sin(flow + p.y * 7.)));
vec3 reflected = reflect(-eye, normal);
float fresnel = pow(1. - clamp(dot(eye, normal), 0., 1.), 3.);
vec3 sky = mix(vec3(.04,.09,.18), vec3(.32,.55,.75), max(0., reflected.y));
float glint = pow(max(0., dot(reflected, normalize(vec3(-.65,1.,.48)))), 60.);
diffuseColor.rgb = mix(diffuseColor.rgb, sky, .18 + .55 * fresnel) + glint * vec3(.9,.77,.52);
diffuseColor.a = 0.88;`,
				);
		};
		group.add(riverPlane);
	}

	const detail: T.InstancedMesh[] = [];
	const lights: T.PointLight[] = [];
	// Only unit-box building batches are interchangeable. Keep paving and tree canopies cheap.
	for (const building of group.children) {
		if (!(building instanceof T.Group)) continue;
		building.traverse((mesh) => {
			if (mesh instanceof T.PointLight) {
				mesh.visible = false;
				lights.push(mesh);
				return;
			}
			if (!(mesh instanceof T.InstancedMesh) || !(mesh.geometry instanceof T.BoxGeometry)) return;
			const { width, height, depth } = mesh.geometry.parameters;
			if (width !== 1 || height !== 1 || depth !== 1) return;
			if (mesh.material instanceof T.MeshLambertMaterial && mesh.material.map) {
				mesh.material.normalMap = sharedRelief();
			}
			mesh.geometry = cube;
			detail.push(mesh);
		});
	}
	return { group, animated, detail, lights, x: a + CHUNK_SIZE / 2, z: b + CHUNK_SIZE / 2 };
}

export function disposeGroup(group: T.Object3D): void {
	group.removeFromParent();
	const set = new Set<{ dispose: () => void }>();
	group.traverse((o) => {
		if (o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points) {
			if (!o.geometry.userData.pooled) set.add(o.geometry);
			for (const mat of [o.material].flat()) set.add(mat);
			if (o instanceof T.InstancedMesh) set.add(o);
		}
	});
	for (const r of set) r.dispose();
	if (group instanceof T.Group || group instanceof T.Scene) group.clear();
}

export class WorldChunkStreamer {
	// Keep the shader light count constant while buildings mount and release.
	private sources: T.PointLight[] = [];
	private position = new T.Vector3();
	private lamps = [new T.PointLight(0xffffff, 0), new T.PointLight(0xffffff, 0)];
	private parent: T.Scene;
	private chunks = new Map<string, ChunkEntry>();
	private queue: string[] = [];
	private lastCell = "";
	private clock = { value: 0 };
	releasedCount = 0;
	foliageDensity = 0.85;
	// Stage at most one unmounted landmark when the next ring is ready.
	private staged?: { key: string; entry: ChunkEntry };
	private idle?: number;
	private worker?: Worker;
	private epoch = 0;
	private busy = false;
	private ahead: string[] = [];
	private wanted = new Set<string>();
	private prepared = new Map<string, Terrain>();
	prefetchHits = 0;
	private seed = 20261219;

	private warm: (group: T.Group) => void;

	constructor(parent: T.Scene, warm: (group: T.Group) => void) {
		this.warm = warm;
		this.parent = parent;
		parent.add(...this.lamps);
		if (typeof Worker === "undefined") return;
		try {
			this.worker = new Worker(new URL(import.meta.url.endsWith(".ts") ? "./rf_terrain_worker.ts" : "./terrain.js", import.meta.url), { type: "module" });
			this.worker.onmessage = ({ data }: MessageEvent<TerrainJob & { terrain: Terrain }>) => {
				this.busy = false;
				if (data.epoch === this.epoch && this.wanted.has(data.key) && !this.chunks.has(data.key))
					this.prepared.set(data.key, data.terrain);
				this.pump();
				this.stageLandmark();
			};
			this.worker.onerror = () => {
				this.worker?.terminate();
				this.worker = undefined;
			};
		} catch {
			// Workers can be blocked by browser policy. buildChunk has the same synchronous generator.
		}
	}

	private stageLandmark() {
		if (this.idle !== undefined || this.staged || typeof requestIdleCallback === "undefined") return;
		this.idle = requestIdleCallback((deadline) => {
			this.idle = undefined;
			if (deadline.timeRemaining() < 4 || this.queue.length || !this.lastCell) return;
			const [cx, cz] = this.lastCell.split(",").map(Number);
			const nearest = (key: string) => {
				const [a, b] = key.split(",").map(Number);
				return Math.hypot(a - cx, b - cz);
			};
			for (const [key, terrain] of [...this.prepared].sort(([a], [b]) => nearest(a) - nearest(b))) {
				const [a, b] = key.split(",").map(Number);
				if (!LOCATIONS.some((loc) => Math.floor(loc.x / CHUNK_SIZE) === a && Math.floor(loc.z / CHUNK_SIZE) === b)) continue;
				this.staged = { key, entry: buildChunk(a, b, terrain, this.clock) };
				this.warm(this.staged.entry.group);
				break;
			}
		});
	}

	private discardStaged() {
		if (this.idle !== undefined) cancelIdleCallback(this.idle);
		this.idle = undefined;
		if (this.staged) disposeGroup(this.staged.entry.group);
		this.staged = undefined;
	}

	private pump() {
		if (!this.worker || this.busy) return;
		while (this.ahead.length) {
			const key = this.ahead.shift() as string;
			if (this.chunks.has(key) || this.prepared.has(key)) continue;
			this.busy = true;
			this.worker.postMessage({ key, seed: this.seed, density: this.foliageDensity, epoch: this.epoch } satisfies TerrainJob);
			break;
		}
	}

	updateLighting(x: number, z: number) {
		const sources = this.sources;
		sources.length = 0;
		for (const entry of this.chunks.values()) {
			for (const source of entry.lights) sources.push(source);
		}
		const position = this.position;
		const distance = (source: T.PointLight) => {
			source.getWorldPosition(position);
			return (position.x - x) ** 2 + (position.z - z) ** 2;
		};
		if (sources.length > this.lamps.length) sources.sort((a, b) => distance(a) - distance(b));
		this.lamps.forEach((lamp, i) => {
			const source = sources[i];
			if (!source) {
				lamp.intensity = 0;
				return;
			}
			source.getWorldPosition(lamp.position);
			lamp.intensity = source.intensity;
			lamp.color.copy(source.color);
			lamp.distance = source.distance;
			lamp.decay = source.decay;
		});
	}

	setSeed(seed: number): void {
		if (this.seed !== seed) {
			this.seed = seed;
			this.clearAll();
		}
	}

	setPreset(preset: GraphicsPreset): void {
		const density =
			preset === "low" ? 0.5 : preset === "medium" ? 0.85 : preset === "high" ? 1.05 : 1.25;
		if (density === this.foliageDensity) return;
		this.foliageDensity = density;
		this.invalidate();
	}

	private invalidate() {
		this.discardStaged();
		this.epoch++;
		this.prepared.clear();
		this.wanted.clear();
		this.ahead = [];
		this.lastCell = "";
	}

	clearAll(): void {
		for (const [, entry] of this.chunks) {
			disposeGroup(entry.group);
			this.releasedCount++;
		}
		this.chunks.clear();
		this.queue = [];
		this.invalidate();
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
			const [prevX, prevZ] = (this.lastCell || cell).split(",").map(Number);
			this.lastCell = cell;
			this.wanted = chunkKeysAround(x, z, 3);
			if (this.staged && !this.wanted.has(this.staged.key)) this.discardStaged();
			for (const key of this.prepared.keys()) if (!this.wanted.has(key)) this.prepared.delete(key);
			const distance = (key: string) => {
				const [a, b] = key.split(",").map(Number);
				return Math.hypot(a - cx - Math.sign(cx - prevX), b - cz - Math.sign(cz - prevZ));
			};
			this.ahead = [...this.wanted].sort((a, b) => distance(a) - distance(b));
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
		const budget = instant || this.chunks.size < 9 ? this.queue.length : 1;
		let builtNow = 0;
		while (builtNow < budget && this.queue.length) {
			const key = this.queue.shift() as string;
			if (this.chunks.has(key)) continue;
			const [a, b] = key.split(",").map(Number);
			const ready = this.prepared.get(key);
			if (ready) this.prefetchHits++;
			this.prepared.delete(key);
			const entry = this.staged?.key === key
				? this.staged.entry
				: buildChunk(a, b, ready ?? generateTerrain(a, b, this.seed, this.foliageDensity), this.clock);
			if (this.staged?.key === key) this.staged = undefined;
			this.chunks.set(key, entry);
			this.parent.add(entry.group);
			builtNow++;
		}
		this.pump();
		if (builtNow && !this.queue.length && !instant) this.stageLandmark();
		const animated: AnimatedPart[] = [];
		for (const entry of this.chunks.values()) {
			const close = this.foliageDensity > 0.5 && Math.hypot(entry.x - x, entry.z - z) < 16;
			for (const mesh of entry.detail) mesh.geometry = close ? bevel : cube;
			if (entry.animated.length) animated.push(...entry.animated);
		}
		return {
			activeCount: this.chunks.size,
			traveling: builtNow > 0 && !instant,
			animated,
		};
	}
}
