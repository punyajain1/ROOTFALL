// High-detail modular 3D voxel architecture kit for all 22 ROOTFALL v2 locations,
// bespoke interiors/caves, 4 selectable Traveler rigs, NPC rigs with props,
// animated chimney smoke, well shimmer, and bespoke vignettes for all 20 encounters.

import * as T from "three";
import { lanternFrame } from "./rf_terrain.ts";
import { estate } from "./estates.ts";
import { regionScene } from "./regions.ts";
import {specialists,positionAt,type Specialist} from "../shared/rf_specialists.ts";
import { NPC_DEFS, TRAVELER_ARCHETYPES, type NpcDef } from "../shared/rf_catalog.ts";
import { sharedRelief, sharedVoxelTexture } from "./rf_textures_ext.ts";
import type { LocationDef } from "../shared/rf_world_map.ts";
import type { FloorId, TravelerAppearanceId, WorldSlotV2 } from "../shared/rf_types.ts";

type Block = [number, number, number, number, number, number, number, number?, number?];

const INK = 0x1d1924;
const TIMBER = 0x4f3226;
const OAK = 0x8f5633;
const BRASS = 0xd99a44;
const FIRE = 0xffad4f;
const WAX = 0xffe28f;
const SLATES = [0x2a3044, 0x363f54, 0x454b5e, 0x30374a];
const TILES = [0x8c3927, 0xb24e31, 0x762f25, 0x9c422c];
const STONES = [0x5e606b, 0x6b6c78, 0x525260, 0x767275];
const MOSS = [0x2b4a3e, 0x3b5d44, 0x496949, 0x203b35];
const FLOWERS = [0xd7374b, 0x507036, 0xffba28];

// One instanced flame mesh. The silhouette bends with height, leaving the roots on the logs.
function campfire(group: T.Group, animated: AnimatedPart[]) {
	const material = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending });
	const time = { value: 0 };
	material.onBeforeCompile = (shader) => {
		shader.uniforms.fireTime = time;
		shader.vertexShader = `uniform float fireTime;
varying float heat;
${shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
float phase = float(gl_InstanceID) * 2.39;
float age = position.y + .5;
float gust = fireTime * 5.3 + phase;
heat = age;
transformed.xz *= .87 + .16 * sin(age * 7. + gust);
transformed.x += age * (.11 * sin(gust - age * 4.) + .065 * sin(fireTime * 3.));
transformed.y = age * (.89 + .11 * sin(gust * 1.4)) - .5;`)}`;
		shader.fragmentShader = `varying float heat;
${shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
diffuseColor.rgb = mix(vec3(1.4,.64,.105), vec3(1.,.085,.012), smoothstep(.05,.78,heat));
diffuseColor.a = .72 * (1. - smoothstep(.3,1.,heat));`)}`;
	};
	const fire = new T.InstancedMesh(new T.CylinderGeometry(.012, .2, 1, 8, 7, true), material, 9);
	const matrix = new T.Matrix4();
	for (let i = 0; i < fire.count; i++) {
		const r = Math.sqrt(i) * .115;
		const h = 1.15 - r * 1.52;
		fire.setMatrixAt(i, matrix.makeScale(1, h, 1).setPosition(r * Math.cos(i * 2.39), .4 + h / 2, r * Math.sin(i * 2.39) - 1.54));
	}
	group.add(fire);
	const sparks = new T.InstancedMesh(new T.IcosahedronGeometry(.016), new T.MeshBasicMaterial({ color: 0xffbd66 }), 18);
	sparks.position.set(0, .6, -1.54);
	sparks.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.8);
	group.add(sparks);
	animated.push({ obj: sparks, kind: "embers", update: (t) => {
		time.value = t;
		for (let i = 0; i < sparks.count; i++) {
			const age = (i * .376 + t * (.41 + (i % 5) * .065)) % 1;
			const size = (1 - age) * .82;
			sparks.setMatrixAt(i, matrix.makeScale(size, size * 1.6, size).setPosition(
				.33 * Math.cos(i * 7.1 + age * 3) + age * .19, age * 1.9, .3 * Math.sin(i + age * 4)));
		}
		sparks.instanceMatrix.needsUpdate = true;
	} });
}

// Soft cone of dust catching light beneath the brass market lamps.
function lamplight(x: number, y: number, z: number) {
	const material = new T.MeshBasicMaterial({
		color: 0xffb957, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
	});
	material.onBeforeCompile = (shader) => {
		shader.vertexShader = `varying float falloff;
${shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
falloff = uv.y;`)}`;
		shader.fragmentShader = `varying float falloff;
${shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
diffuseColor.a *= .085 * falloff * falloff;`)}`;
	};
	const beam = new T.Mesh(new T.CylinderGeometry(.125, .76, 1.42, 20, 1, true), material);
	beam.position.set(x, y - .92, z);
	return beam;
}

function dressMarket(animated: AnimatedPart[], group: T.Group, solid: Block[], lit: Block[], random: () => number) {
	const positions: number[] = [];
	const colors: number[] = [];
	const fruit: Block[] = [];
	const shade = new T.Color();
	type Vertex = [number, number, number];
	function cloth(a: Vertex, b: Vertex, c: Vertex, d: Vertex, color: number) {
		positions.push(...a, ...b, ...c, ...a, ...c, ...d);
		shade.setHex(color);
		for (let i = 0; i < 6; i++) colors.push(shade.r, shade.g, shade.b);
	}
	for (const [sx, sz, dye] of [
		[-5.6, -0.4, 0x168378],
		[5.6, -0.4, 0xb12a3c],
		[-5.2, -5.2, 0x355491],
		[5.2, -5.2, 0x158076],
	]) {
		const board = (
			x: number,
			y: number,
			z: number,
			w: number,
			h: number,
			d: number,
			color: number,
			tilt = 0,
		) => solid.push([sx + x, y, sz + z, w, h, d, color, tilt]);
		// Scalloped, continuous strips of woven canvas with a double stitched hem.
		for (let i = 0; i < 9; i++) {
			const color = i % 2 ? 0xf2dbaa : dye;
			const edge = (u: number, v: number, drop = 0): Vertex => [
				sx - 1.8 + (i + u) * 0.4,
				3.05 - 0.52 * v - 0.09 * Math.sin(Math.PI * v) - 0.032 * Math.sin(Math.PI * u) - drop,
				sz - 1.12 + 2.17 * v + drop * 0.12,
			];
			for (let j = 0; j < 6; j++) {
				const u = j / 6,
					t = (j + 1) / 6;
				for (let k = 0; k < 6; k++) {
					const v = k / 6,
						q = (k + 1) / 6;
					cloth(edge(u, v), edge(u, q), edge(t, q), edge(t, v), color);
				}
				const fall = (n: number) => 0.15 + 0.11 * Math.sin(Math.PI * n);
				cloth(edge(u, 1), edge(u, 1, fall(u)), edge(t, 1, fall(t)), edge(t, 1), color);
				cloth(
					edge(u, 1, fall(u)),
					edge(u, 1, fall(u) + 0.025),
					edge(t, 1, fall(t) + 0.025),
					edge(t, 1, fall(t)),
					0xe2af57,
				);
			}
		}
		for (const side of [-1, 1]) {
			for (const back of [true, false]) {
				const h = back ? 3 : 2.52,
					z = back ? -0.98 : 0.82;
				board(side * 1.52, h / 2, z, 0.125, h, 0.125, TIMBER);
				board(side * 1.52, 0.19, z, 0.2, 0.38, 0.2, 0x372b2b);
				board(side * 1.52, h - 0.42, z, 0.158, 0.052, 0.158, BRASS);
				board(side * 1.32, h - 0.26, z, 0.085, 0.61, 0.095, OAK, -side * 0.79);
			}
			board(side * 1.52, 0.51, 0.45, 0.11, 0.84, 0.81, TIMBER);
		}
		board(0, 2.44, 0.82, 3.3, 0.1, 0.1, TIMBER);
		board(0, 2.92, -0.98, 3.3, 0.12, 0.12, TIMBER);
		for (let i = -6; i <= 6; i++)
			board(i * 0.229, 0.51, 0.81, 0.223, 0.85, 0.09, i % 2 ? 0x85452a : 0x9d5c33);
		for (const y of [0.16, 0.85]) {
			board(0, y, 0.88, 3.07, 0.095, 0.08, TIMBER);
			for (const x of [-1.34, -0.7, 0, 0.7, 1.34]) board(x, y, 0.925, 0.038, 0.038, 0.025, BRASS);
		}
		board(0, 0.51, 0.88, 0.46, 0.46, 0.052, BRASS, Math.PI / 4);
		board(0, 0.51, 0.914, 0.39, 0.39, 0.038, dye, Math.PI / 4);
		board(0, 0.51, 0.946, 0.13, 0.13, 0.032, WAX, Math.PI / 4);
		board(0, 0.95, 0.45, 3.28, 0.105, 1.01, 0xbd7941);
		for (let bin = -1; bin <= 1; bin++) {
			const center = bin * 0.94;
			for (const side of [-1, 1]) {
				board(center, 1.08, 0.45 + side * 0.39, 0.91, 0.18, 0.052, OAK);
				board(center + side * 0.432, 1.08, 0.45, 0.055, 0.18, 0.74, 0xab7043);
			}
			const palette = [
				[0x9ebc39, 0x799433],
				[0xc32b2a, 0xe1472c],
				[0xee9b31, 0xec7226],
			][bin + 1];
			for (let layer = 0; layer < 2; layer++)
				for (let row = 0; row < 3 - layer; row++)
					for (let col = 0; col < 4 - layer; col++) {
						const x = center + (col - 1.5 + layer * 0.5) * 0.193;
						const z = 0.45 + (row - 1 + layer * 0.5) * 0.202;
						const y = 1.107 + layer * 0.154 + random() * 0.025;
						fruit.push([
							sx + x,
							y,
							sz + z,
							0.11,
							0.102,
							0.11,
							palette[random() < 0.5 ? 0 : 1],
							random(),
							random(),
						]);
						if (layer) board(x, y + 0.104, z, 0.028, 0.056, 0.027, 0x52442b, random() - 0.5);
					}
		}
		board(0, 2.45, 0.22, 0.036, 0.49, 0.036, INK);
		lanternFrame(solid, lit, sx, 1.97, sz + 0.22);
		group.add(lamplight(sx, 1.97, sz + 0.22));
	}
	const clothGeo = new T.BufferGeometry();
	clothGeo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
	clothGeo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
	clothGeo.computeVertexNormals();
	const awnings = new T.Mesh(clothGeo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
	awnings.castShadow = awnings.receiveShadow = true;
	group.add(awnings);
    const hem=clothGeo.getAttribute("position");
    let last=-1;
    animated.push({obj:awnings,kind:"cloth",update(t){
        const frame=Math.floor(t*24);
        if(last===frame)return;
        last=frame;
        for(let i=0;i<hem.count;i++){
            const y=positions[3*i+1], edge=Math.max(0,2.56-y);
            hem.setZ(i,positions[3*i+2]+(t?edge*0.22*Math.sin(t*2.7+positions[i*3]*1.3):0));
        }
        hem.needsUpdate=true;
    }});
	const produce = new T.InstancedMesh(
		new T.IcosahedronGeometry(1, 0),
		new T.MeshLambertMaterial(),
		fruit.length,
	);
	const obj = new T.Object3D();
	fruit.forEach(([x, y, z, w, h, d, color, rz, ry], i) => {
		obj.position.set(x, y, z);
		obj.scale.set(w, h, d);
		obj.rotation.set(0, ry ?? 0, rz ?? 0);
		obj.updateMatrix();
		produce.setMatrixAt(i, obj.matrix);
		produce.setColorAt(i, shade.setHex(color));
	});
	produce.castShadow = produce.receiveShadow = true;
	group.add(produce);
	for (const x of [-5.6, 5.6]) {
		const pool = new T.PointLight(0xffcc92, 4.2, 5.6, 1.3);
		pool.position.set(x, 1.82, 1.57);
		group.add(pool);
	}
}

function makeBatch(solid: Block[], lit: Block[], parent: T.Group, shadow = true): T.InstancedMesh[] {
	const out: T.InstancedMesh[] = [];
	const geo = new T.BoxGeometry();
	const m4 = new T.Matrix4();
	const euler = new T.Euler();
	const scl = new T.Vector3();
	const col = new T.Color();
	if (solid.length) {
		const mat = new T.MeshStandardMaterial({ map: sharedVoxelTexture(), normalMap: sharedRelief(), roughness: 0.88 });
		const mesh = new T.InstancedMesh(geo, mat, solid.length);
		solid.forEach(([x, y, z, w, h, d, c, rz = 0, ry = 0], i) => {
			mesh.setMatrixAt(i, m4.makeRotationFromEuler(euler.set(0, ry, rz)).scale(scl.set(w, h, d)).setPosition(x, y, z));
			mesh.setColorAt(i, col.setHex(c));
		});
		mesh.castShadow = mesh.receiveShadow = shadow;
		parent.add(mesh);
		out.push(mesh);
	}
	if (lit.length) {
		const mat = new T.MeshBasicMaterial();
		const mesh = new T.InstancedMesh(geo, mat, lit.length);
		lit.forEach(([x, y, z, w, h, d, c, rz = 0, ry = 0], i) => {
			mesh.setMatrixAt(i, m4.makeRotationFromEuler(euler.set(0, ry, rz)).scale(scl.set(w, h, d)).setPosition(x, y, z));
			mesh.setColorAt(i, col.setHex(c));
		});
		parent.add(mesh);
		out.push(mesh);
	}
	return out;
}

export type AnimatedPart = {
	obj: T.Object3D;
	kind:
		| "cloth"
		| "wheel"
		| "windmill"
		| "hand_m"
		| "hand_h"
		| "lantern"
		| "embers"
		| "flame"
		| "waterfall"
		| "ring"
		| "barrier"
		| "smoke"
		| "camp_cup"
		| "camp_lamp"
		| "well";
	baseX?: number;
	baseY?: number;
	baseZ?: number;
	phase?: number;
	update?: (t: number) => void;
};

export function buildLocationExterior(
	loc: LocationDef,
): { group: T.Group; animated: AnimatedPart[] } {
	const group = new T.Group();
	const animated: AnimatedPart[] = [];
	const solid: Block[] = [];
	const lit: Block[] = [];
	const b = (x: number, y: number, z: number, w: number, h: number, d: number, c: number, rz = 0, ry = 0) => solid.push([x, y, z, w, h, d, c, rz, ry]);
	const g = (x: number, y: number, z: number, w: number, h: number, d: number, c: number) => lit.push([x, y, z, w, h, d, c]);
	let seed = 17;
	for (let i = 0; i < loc.id.length; i++) seed = (seed * 31 + loc.id.charCodeAt(i)) % 2147483647;
	const rand = () => {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	};
	const pick = (arr: number[]) => arr[Math.floor(rand() * arr.length)];

	const addSmoke = (x: number, y: number, z: number) => {
		const sMat = new T.MeshBasicMaterial({ color: 0xebe6dc, transparent: true, opacity: 0.42 });
		const sGeo = new T.BoxGeometry(1, 1, 1);
		for (let p = 0; p < 3; p++) {
			const puff = new T.Mesh(sGeo, sMat);
			puff.position.set(x, y, z);
			puff.scale.setScalar(0.28);
			group.add(puff);
			animated.push({ obj: puff, kind: "smoke", baseX: x, baseY: y, baseZ: z, phase: p * 1.1 + x * 0.2 });
		}
	};

	const addStonePlinth = (w: number, d: number, zCenter: number) => {
		const countX = Math.max(4, Math.round(w / 0.85));
		for (let i = 0; i < countX; i++) {
			const sx = -w * 0.5 + ((i + 0.5) * w) / countX;
			b(sx, 0.28, zCenter + d * 0.5 - 0.1, w / countX - 0.04, 0.56, 0.34, pick(STONES));
			b(sx, 0.28, zCenter - d * 0.5 + 0.1, w / countX - 0.04, 0.56, 0.34, pick(STONES));
		}
	};

	const addDoor = (w = 2.1, h = 2.6, glowTint = FIRE) => {
		b(0, 0.12, -0.45, w + 1.0, 0.24, 1.08, 0x7b7274);
		b(0, h * 0.5 + 0.12, -0.35, w + 0.38, h + 0.18, 0.32, INK);
		const start = solid.length;
		for (let i = -3; i <= 3; i++) {
			b(i * (w / 7.5), h * 0.5 + 0.12, -0.2, w / 7.8, h - Math.abs(i) * 0.07, 0.16, i % 2 ? TIMBER : 0x6c2d13);
		}
		g(0, h * 0.52, -0.1, 0.06, h * 0.85, 0.04, glowTint);
		b(-0.24, h * 0.45, -0.08, 0.11, 0.24, 0.1, BRASS);
		b(0.24, h * 0.45, -0.08, 0.11, 0.24, 0.1, BRASS);
		const pivot = new T.Group();
		pivot.name = "doorHinge";
		pivot.position.set(-w / 2, 0, -0.2);
		const [panel] = makeBatch(solid.splice(start), [], pivot);
		panel.position.copy(pivot.position).negate();
		group.add(pivot);
		b(0, h + 0.58, 0.14, 0.34, 0.1, 0.34, INK);
		g(0, h + 0.36, 0.14, 0.26, 0.34, 0.26, glowTint);
	};

	const addWindow = (x: number, y: number, z: number, w: number, h: number, tint = WAX, flowerBox = false) => {
		b(x, y, z - 0.05, w + 0.28, h + 0.28, 0.2, INK);
		for (const ox of [-w * 0.24, w * 0.24]) {
			for (const oy of [-h * 0.24, h * 0.24]) {
				g(x + ox, y + oy, z + 0.05, w * 0.42, h * 0.42, 0.05, oy > 0 ? tint : 0xffd785);
			}
		}
		b(x, y - h * 0.56, z + 0.12, w + 0.36, 0.16, 0.34, OAK);
		if (flowerBox) {
			for (let k = -2; k <= 2; k++) {
				b(x + k * (w * 0.2), y - h * 0.44, z + 0.18, 0.18, 0.22, 0.18, FLOWERS[(k + 3) % 3]);
			}
		}
	};

	// Staggered overlapping shingle roof courses (matching the legacy screenshots!)
	const addShingledRoof = (w: number, d: number, yBase: number, h: number, palette: number[], zCenter = -d * 0.5) => {
		const pitch = Math.atan2(h, w * 0.54);
		const rise = Math.tan(pitch);
		const courses = 8;
		const along = Math.max(8, Math.ceil(d / 0.52));
		for (const side of [-1, 1]) {
			b(side * (w * 0.27), yBase + w * 0.27 * rise, zCenter, (w * 0.58) / Math.cos(pitch), 0.16, d + 0.9, INK, -side * pitch);
			for (let j = 0; j < courses; j++) {
				const u = (w * 0.53) * (1 - j / courses);
				const y = yBase + (w * 0.54 - u) * rise + 0.12;
				const offset = j % 2 ? 0.24 : 0;
				for (let k = 0; k < along; k++) {
					const dz = zCenter - (d + 0.6) * 0.5 + ((k + 0.5) * (d + 0.6)) / along + (k === 0 ? 0 : offset * 0.4);
					b(side * u, y, dz, (w * 0.56) / courses / Math.cos(pitch), 0.13, (d + 0.6) / along - 0.03, pick(palette), -side * pitch + side * 0.05);
				}
			}
			// Gable bargeboard trim
			for (const end of [-1, 1]) {
				b(side * w * 0.27, yBase + w * 0.27 * rise, zCenter + end * (d * 0.5 + 0.42), (w * 0.6) / Math.cos(pitch), 0.24, 0.18, TIMBER, -side * pitch);
			}
		}
		// Ridge cap tiles
		for (let k = 0; k < along; k++) {
			const dz = zCenter - (d + 0.6) * 0.5 + ((k + 0.5) * (d + 0.6)) / along;
			b(0, yBase + w * 0.54 * rise + 0.18, dz, 0.48, 0.3, (d + 0.6) / along - 0.02, pick(palette));
		}
	};

	switch (loc.style) {
		case "camp": {
			estate(9, group, true);
			const [cup] = makeBatch([
				[1.1, 0.18, -0.72, 0.28, 0.34, 0.28, 0x9a6037],
				[1.1, 0.35, -0.72, 0.3, 0.05, 0.3, 0xefbe88],
				[1.1, 0.385, -0.72, 0.18, 0.03, 0.18, 0x3e211e],
				[1.29, 0.22, -0.72, 0.1, 0.16, 0.08, 0xe3ae67],
			], [], group);
			animated.push({obj:cup,kind:"camp_cup"});
			const campGlow = new T.PointLight(0xff9c3c, 18, 12);
			campGlow.position.set(0, 1.35, -1.54);
			group.add(campGlow);
			animated.push({ obj: campGlow, kind: "flame" });
			campfire(group, animated);
			// Camp lantern signpost to guide eyes north across Lantern Bridge
			b(3.45, 1.3, 0.2, 0.22, 2.6, 0.22, TIMBER);
			b(3.95, 2.15, 0.2, 1.3, 0.34, 0.12, OAK);
			const [lamp] = makeBatch([], [[3.45, 2.45, 0.52, 0.24, 0.34, 0.24, FIRE]], group);
			animated.push({obj:lamp,kind:"camp_lamp"});
			break;
		}
		case "abandoned_house": {
			estate(10, group);
			const houseGlow = new T.PointLight(0xffa44c, 10, 9);
			houseGlow.position.set(0, 2.0, -0.4);
			group.add(houseGlow);
			b(1.3, 0.12, 0.55, 0.26, 0.22, 0.26, 0x9b5a34);
			break;
		}
		case "clock_tower": {
			estate(8, group);
			// Soaring Clock Tower belfry & animated hands crowning the grand Aethermoor facade!
			b(0, 14.5, -5.44, 3.6, 6.2, 3.4, 0x3b3846);
			for (const y of [12.0, 17.5]) b(0, y, -5.44, 4.1, 0.28, 3.9, 0x807984);
			g(0, 14.9, -3.65, 2.8, 2.8, 0.16, 0xfff0bc);
			b(0, 14.9, -3.76, 3.4, 3.4, 0.14, BRASS);
			for (let k = 0; k < 12; k++) {
				const a = (k * Math.PI) / 6;
				b(Math.sin(a) * 1.08, 14.9 + Math.cos(a) * 1.08, -3.52, 0.14, 0.14, 0.12, INK);
			}
			const handM = new T.Mesh(new T.BoxGeometry(0.13, 1.1, 0.12), new T.MeshBasicMaterial({ color: INK }));
			handM.geometry.translate(0, 0.44, 0);
			handM.position.set(0, 14.9, -3.45);
			const handH = new T.Mesh(new T.BoxGeometry(0.17, 0.76, 0.14), new T.MeshBasicMaterial({ color: 0x6b2824 }));
			handH.geometry.translate(0, 0.3, 0);
			handH.position.set(0, 14.9, -3.42);
			group.add(handM, handH);
			animated.push({ obj: handM, kind: "hand_m" }, { obj: handH, kind: "hand_h" });
			addShingledRoof(4.2, 4.0, 17.7, 5.2, SLATES, -5.44);
			g(0, 23.3, -5.44, 0.56, 0.78, 0.56, 0xffec9c);
			break;
		}
		case "library": {
			estate(2, group);
			break;
		}
		case "workshop": {
			estate(3, group);
			addSmoke(2.84, 8.0, -4.5);
			addSmoke(-2.84, 8.0, -4.5);
			const wheel = new T.Group();
			wheel.position.set(4.55, 2.0, -3.3);
			const wMat = new T.MeshLambertMaterial({ color: OAK });
			for (let k = 0; k < 8; k++) {
				const a = (k * Math.PI) / 4;
				const spoke = new T.Mesh(new T.BoxGeometry(0.18, 3.6, 0.22), wMat);
				spoke.rotation.x = a;
				const paddle = new T.Mesh(new T.BoxGeometry(0.68, 0.22, 0.38), wMat);
				paddle.position.set(0, Math.sin(a) * 1.85, Math.cos(a) * 1.85);
				paddle.rotation.x = -a;
				wheel.add(spoke, paddle);
			}
			group.add(wheel);
			animated.push({ obj: wheel, kind: "wheel" });
			break;
		}
		case "memory_house": {
			estate(5, group);
			for (const [lx, ly, lz, c] of [[-2.4, 2.4, 0.9, 0x98f1d8], [2.4, 2.8, 0.85, 0x8bb9eb], [0, 4.9, 0.5, 0xf3d57e]] as const) {
				const lMesh = new T.Mesh(new T.BoxGeometry(0.32, 0.48, 0.32), new T.MeshBasicMaterial({ color: c }));
				lMesh.position.set(lx, ly, lz);
				group.add(lMesh);
				animated.push({ obj: lMesh, kind: "lantern", baseY: ly, phase: lx });
			}
			break;
		}
		case "guild": {
			estate(4, group);
			for (const [px, c] of [[-3.3, 0x791926], [3.3, 0x0f5f59]] as const) {
				b(px, 3.2, 0.2, 0.58, 1.8, 0.08, c);
				g(px, 2.55, 0.26, 0.24, 0.28, 0.05, 0xfbdb81);
			}
			break;
		}
		case "tavern": {
			estate(1, group);
			addSmoke(2.84, 6.9, -4.5);
			// Copper tankard hanging crest matching the original Broken Lantern Tavern!
			b(0, 3.12, 0.14, 1.56, 0.96, 0.16, INK);
			b(0, 3.12, 0.24, 0.56, 0.56, 0.08, BRASS);
			b(0, 3.42, 0.26, 0.62, 0.13, 0.1, 0xfff2ce);
			b(0.38, 3.12, 0.24, 0.22, 0.34, 0.07, FIRE);
			for (const bx of [-3.4, -2.7]) b(bx, 0.52, 0.35, 0.62, 1.0, 0.62, OAK);
			break;
		}
		case "town_hall": {
			estate(8, group);
			break;
		}
		case "guard_station": {
			estate(6, group);
			b(-3.4, 0.9, 0.4, 0.65, 1.8, 0.65, INK);
			g(-3.4, 2.05, 0.4, 0.55, 0.62, 0.55, 0xff7f2e);
			break;
		}
		case "market": {
			// Warm amber stone paving apron matching 02-market.png (flat & walkable!)
			for (let ix = -5; ix <= 5; ix++) {
				for (let iz = -5; iz <= 2; iz++) {
					if (Math.abs(ix) < 2 && Math.abs(iz) < 2) continue;
					b(ix * 1.15, 0.035, iz * 1.15, 1.135, 0.055, 1.135, pick([0x876348,0x926d53,0x85664e,0x896449]));
				}
			}
			// Cobbled well with shimmering animated water
			for (let k = 0; k < 12; k++) {
				const a = (k * Math.PI * 2) / 12;
				b(Math.cos(a) * 1.15, 0.48, Math.sin(a) * 1.15, 0.52, 0.96, 0.52, pick(STONES));
			}
			b(0, 0.62, 0, 1.9, 0.05, 1.9, 0x144355);
			const wellWater = new T.Mesh(
				new T.BoxGeometry(0.85, 0.06, 0.25),
				new T.MeshBasicMaterial({ color: 0x81ebdc, transparent: true, opacity: 0.78 }),
			);
			wellWater.position.set(0, 0.66, 0);
			group.add(wellWater);
			animated.push({ obj: wellWater, kind: "well" });
			for (const sx of [-1.25, 1.25]) b(sx, 1.55, 0, 0.18, 1.8, 0.18, TIMBER);
			b(0, 2.45, 0, 2.85, 0.22, 0.28, OAK);
			dressMarket(animated, group, solid, lit, rand);
			// Notice board at (4.8, 2.5) relative to market (0,4)
			b(4.3, 1.0, 2.5, 0.16, 2.0, 0.16, TIMBER);
			b(5.3, 1.0, 2.5, 0.16, 2.0, 0.16, TIMBER);
			b(4.8, 1.4, 2.5, 1.5, 1.1, 0.14, INK);
			b(4.8, 1.4, 2.56, 1.3, 0.9, 0.08, OAK);
			b(4.5, 1.5, 2.62, 0.42, 0.46, 0.03, 0xfff0cc);
			b(5.05, 1.3, 2.62, 0.42, 0.48, 0.03, 0xf2d194);
			lit.push([4.5, 1.7, 2.64, 0.1, 0.1, 0.04, 0xc34937], [5.05, 1.52, 2.64, 0.1, 0.1, 0.04, 0xf3d57e]);
			break;
		}
		case "farmstead": {
			b(0, 2.3, -3.1, 8.8, 4.6, 5.8, 0x8f4331);
			addStonePlinth(8.9, 5.9, -3.1);
			addDoor(2.3, 2.8, FIRE);
			addShingledRoof(9.2, 6.0, 4.6, 3.1, SLATES, -3.1);
			b(5.8, 3.8, -3.2, 2.4, 7.6, 2.4, 0xcab58a);
			addShingledRoof(2.8, 2.8, 7.6, 1.6, TILES, -3.2);
			const blades = new T.Group();
			blades.position.set(5.8, 6.4, -1.75);
			const bMat = new T.MeshLambertMaterial({ color: 0xf0e0bc });
			const sMat = new T.MeshLambertMaterial({ color: TIMBER });
			for (let k = 0; k < 4; k++) {
				const arm = new T.Group();
				arm.rotation.z = (k * Math.PI) / 2;
				const spar = new T.Mesh(new T.BoxGeometry(0.16, 4.0, 0.12), sMat);
				spar.position.y = 2.0;
				const cloth = new T.Mesh(new T.BoxGeometry(0.85, 3.1, 0.06), bMat);
				cloth.position.set(0.45, 2.2, 0.05);
				arm.add(spar, cloth);
				blades.add(arm);
			}
			group.add(blades);
			animated.push({ obj: blades, kind: "windmill" });
			for (let r = -3; r <= 3; r++) b(-7.8 + r * 0.72, 0.35, -1.8, 0.36, 0.7, 5.2, 0xd4ad4c);
			break;
		}
		case "crossing": {
			for (const sx of [-3.6, 3.6]) {
				b(sx, 2.4, -7.8, 2.3, 4.8, 2.4, pick(STONES));
				addShingledRoof(2.7, 2.7, 4.8, 1.8, SLATES, -7.8);
				g(sx, 2.6, -6.5, 0.5, 0.7, 0.2, FIRE);
			}
			const bar = new T.Mesh(new T.BoxGeometry(5.6, 0.24, 0.24), new T.MeshLambertMaterial({ color: 0xb83832 }));
			bar.position.set(0, 1.35, -7.8);
			group.add(bar);
			animated.push({ obj: bar, kind: "barrier" });
			break;
		}
		case "caravan": {
			for (const [wx, wz, c] of [[-4.2, -1.0, 0x9b353c], [3.6, -0.5, 0x2a6f75]] as const) {
				b(wx, 0.9, wz, 2.4, 1.0, 4.0, TIMBER);
				b(wx, 2.0, wz, 2.5, 1.5, 3.8, c);
				b(wx, 2.8, wz, 1.8, 0.5, 3.8, 0xe8d5ac);
				for (const a of [-1.25, 1.25]) for (const d of [-1.2, 1.2]) b(wx + a, 0.45, wz + d, 0.22, 0.9, 0.9, INK);
			}
			g(0, 0.55, 0.5, 0.7, 0.8, 0.7, FIRE);
			b(0, 0.16, 0.5, 1.3, 0.3, 1.3, pick(STONES));
			break;
		}
		case "hermit": {
			b(0, 1.7, -2.6, 6.8, 3.4, 4.8, 0x625a48);
			addStonePlinth(6.9, 4.9, -2.6);
			addDoor(1.8, 2.2, 0x8be29a);
			addWindow(-2.2, 1.8, -0.15, 0.95, 1.05, 0xffd078, true);
			addShingledRoof(7.4, 5.2, 3.4, 2.6, MOSS, -2.6);
			b(2.2, 4.8, -3.4, 0.8, 2.2, 0.8, pick(STONES));
			addSmoke(2.2, 6.2, -3.4);
			break;
		}
		case "watchtower": {
			b(0, 4.2, -2.5, 5.2, 8.4, 5.2, pick(STONES));
			b(-1.2, 9.2, -2.5, 2.4, 2.8, 2.4, 0x626570);
			b(1.5, 8.8, -1.8, 1.8, 1.6, 1.8, 0x525560);
			g(0, 6.2, 0.12, 0.8, 1.6, 0.15, 0xffcc70);
			break;
		}
		case "waterfall": {
			estate(7, group);
			const wf = new T.Group();
			wf.position.set(3.2, 0, -1.6);
			const wfBack = new T.Mesh(
				new T.BoxGeometry(2.1, 7.2, 0.25),
				new T.MeshBasicMaterial({ color: 0x1d6c82, transparent: true, opacity: 0.85 }),
			);
			wfBack.position.y = 3.6;
			wf.add(wfBack);
			const stripeMat = new T.MeshBasicMaterial({ color: 0x81ebdc, transparent: true, opacity: 0.78 });
			for (let k = -3; k <= 3; k++) {
				const bar = new T.Mesh(new T.BoxGeometry(0.18, 1.4 + (Math.abs(k) % 2) * 0.8, 0.3), stripeMat);
				bar.position.set(k * 0.27, 1.5 + ((k + 3) * 0.9) % 5.2, 0.06);
				wf.add(bar);
			}
			for (let k = -2; k <= 2; k++) {
				const mist = new T.Mesh(
					new T.BoxGeometry(0.55, 0.42, 0.55),
					new T.MeshBasicMaterial({ color: 0xbceef2, transparent: true, opacity: 0.58 }),
				);
				mist.position.set(k * 0.45, 0.22, 0.38);
				wf.add(mist);
			}
			group.add(wf);
			animated.push({ obj: wf, kind: "waterfall" });
			break;
		}
		case "cemetery": {
			for (let k = -4; k <= 4; k++) {
				b(k * 1.9, 0.8, -2.4, 0.18, 1.6, 0.18, INK);
				if (k % 2 === 0) b(k * 1.8 + 0.5, 0.7, -4.8, 0.8, 1.4, 0.25, pick(STONES), (rand() - 0.5) * 0.2);
				b(k * 1.8 - 0.4, 0.65, -7.2, 0.76, 1.2, 0.24, pick(STONES), (rand() - 0.5) * 0.18);
			}
			b(0, 1.2, -8.5, 3.2, 2.4, 2.4, 0x454958);
			g(0, 1.1, -7.2, 0.42, 0.7, 0.14, 0x81ebdc);
			break;
		}
		case "shrine": {
			// Lush mossy ivy rune arch over wet shrine dais with glowing mint monoliths!
			estate(5, group);
			for (const [ox, oz, h] of [[-4.2, -0.5, 4.4], [4.2, -0.5, 4.0]] as const) {
				b(ox, h * 0.5, oz, 1.0, h, 1.0, 0x3b4d52);
				g(ox, h + 0.3, oz, 0.5, 0.72, 0.5, 0x81ebdc);
			}
			b(0, 0.18, -1.0, 5.2, 0.36, 3.8, 0x324247);
			break;
		}
		case "settlement": {
			estate(10, group);
			break;
		}
		case "observatory": {
			estate(8, group);
			// Dramatic rotating brass astrolabe armillary ring crowning the spire!
			const ring = new T.Mesh(new T.TorusGeometry(3.4, 0.16, 6, 20), new T.MeshBasicMaterial({ color: WAX }));
			ring.position.set(0, 13.8, -5.2);
			group.add(ring);
			animated.push({ obj: ring, kind: "ring" });
			break;
		}
		case "caverns": {
			estate(7, group);
			break;
		}
	}

	makeBatch(solid, lit, group, true);
	return { group, animated };
}

export function buildDistantTower(): T.Group {
	const g = new T.Group();
	g.position.set(0, 0, -24);
	const body = new T.Mesh(new T.BoxGeometry(6.6, 20, 6.2), new T.MeshBasicMaterial({ color: 0x1b202e }));
	body.position.set(0, 10, -3.4);
	const spire = new T.Mesh(new T.ConeGeometry(4.8, 7.2, 4), new T.MeshBasicMaterial({ color: 0x181d2b }));
	spire.position.set(0, 23.2, -3.4);
	spire.rotation.y = Math.PI / 4;
	const face = new T.Mesh(new T.BoxGeometry(2.8, 2.8, 0.3), new T.MeshBasicMaterial({ color: 0xffd578 }));
	face.position.set(0, 12.6, -0.15);
	const crown = new T.Mesh(new T.BoxGeometry(0.9, 1.2, 0.9), new T.MeshBasicMaterial({ color: 0xffe89e }));
	crown.position.set(0, 27.2, -3.4);
	g.add(body, spire, face, crown);
	return g;
}

export type InteriorBuild = {
	group: T.Group;
	animated: AnimatedPart[];
	updateRegion?: (t: number, night: number, stage: number, angle: number) => void;
	isOutsideRegion: boolean;
	regionId: number;
};

const FLOOR_REGION_MAP: Record<Exclude<FloorId, "surface">, number> = {
	int_tavern: 1,
	int_abandoned_house: 1,
	int_library: 2,
	int_workshop: 3,
	int_market: 4,
	int_farmstead: 4,
	int_memory_house: 5,
	int_hermit_cottage: 5,
	int_guild: 6,
	waterfall_cave: 7,
	echo_caverns: 7,
	int_ruined_watchtower: 7,
	int_town_hall: 8,
	int_guard_station: 8,
	int_clock_tower: 8,
	int_ruined_observatory: 8,
};

/** Reuse the handcrafted dense theater-set dioramas from regions.ts for all v2 interiors & caves. */
export function buildInteriorScene(floorId: FloorId): InteriorBuild {
	if(floorId==="int_farmstead"){
 const group=new T.Group();
 const bins:Block[]=[];
 for(let i=0;i<24;i++)bins.push([-5.75+i*.5,-.12,0,.487,.24,12,i%3===0?0x795236:0x67422b]);
 for(let i=-6;i<=6;i++)bins.push([i,1.6,-5.9,.98,3.2,.2,OAK]);
 for(const x of [-5.8,-2,2,5.8])bins.push([x,1.8,-5.65,.25,3.6,.3,TIMBER]);
 for(const y of [.2,2.9])bins.push([0,y,-5.4,12,.2,.25,TIMBER]);
 for(const x of [-4,4])for(let i=0;i<3;i++){
 bins.push([x,.45+i*.85,-4,2,.8,1.3,0xc78c36]);
 for(const d of [-.6,.6])bins.push([x+d,.45+i*.85,-4,.09,.84,1.34,OAK]);
 }
 for(let i=0;i<5;i++)bins.push([3+(i%2)*.75,.38+Math.floor(i/2)*.74,1,.71,.73,.86,0xcca35d]);
 bins.push([0,1.3,-5.1,2.7,2.2,.25,TIMBER]);
 makeBatch(bins,[[-.65,1.35,-4.9,.95,1.6,.1,0xe9a555],[.65,1.35,-4.9,.95,1.6,.1,0xe9a555]],group);
 const desk=buildDispatchCrate();desk.position.set(0,0,-2.2);group.add(desk);
 return {group,animated:[],updateRegion:()=>{},isOutsideRegion:false,regionId:4};
 }
 const regionId = floorId === "surface" ? 1 : FLOOR_REGION_MAP[floorId] || 8;
	const tempScene = new T.Scene();
	const ctrl = regionScene(regionId, tempScene);
	const group = new T.Group();
	const animated: AnimatedPart[] = [];
	for (const child of [...tempScene.children]) group.add(child);

	// Targeted per-location handcrafted accents distinguishing shared diorama templates!
	if (floorId === "waterfall_cave") {
		const wf = new T.Group();
		wf.position.set(3.2, 0.2, -5.2);
		const pool = new T.Mesh(
			new T.BoxGeometry(2.8, 0.08, 2.2),
			new T.MeshBasicMaterial({ color: 0x1e6b82, transparent: true, opacity: 0.85 }),
		);
		pool.position.set(0, -0.14, 1.2);
		wf.add(pool);
		const mat = new T.MeshBasicMaterial({ color: 0x81ebdc, transparent: true, opacity: 0.72 });
		for (let k = -2; k <= 2; k++) {
			const bar = new T.Mesh(new T.BoxGeometry(0.24, 4.4, 0.2), mat);
			bar.position.set(k * 0.42, 2.1, 0);
			wf.add(bar);
		}
		group.add(wf);
		animated.push({ obj: wf, kind: "waterfall" });
	} else if (floorId === "int_clock_tower") {
		const gear = new T.Group();
		gear.position.set(-3.2, 2.6, -4.8);
		const rim = new T.Mesh(new T.TorusGeometry(1.3, 0.16, 6, 12), new T.MeshLambertMaterial({ color: BRASS }));
		const s1 = new T.Mesh(new T.BoxGeometry(2.6, 0.16, 0.16), new T.MeshLambertMaterial({ color: BRASS }));
		const s2 = new T.Mesh(new T.BoxGeometry(0.16, 2.6, 0.16), new T.MeshLambertMaterial({ color: BRASS }));
		gear.add(rim, s1, s2);
		group.add(gear);
		animated.push({ obj: gear, kind: "ring" });
	} else if (floorId === "int_ruined_observatory") {
		const astrolabe = new T.Group();
		astrolabe.position.set(0, 3.4, -2.5);
		astrolabe.add(
			new T.Mesh(new T.TorusGeometry(1.5, 0.1, 6, 20), new T.MeshBasicMaterial({ color: WAX })),
			new T.Mesh(new T.TorusGeometry(1.1, 0.08, 6, 16), new T.MeshBasicMaterial({ color: 0x8bb9eb })).rotateX(Math.PI / 3),
		);
		group.add(astrolabe);
		animated.push({ obj: astrolabe, kind: "ring" });
	} else if (floorId === "int_abandoned_house") {
		const stool = new T.Mesh(new T.BoxGeometry(0.9, 0.55, 0.9), new T.MeshLambertMaterial({ color: OAK }));
		stool.position.set(-1.4, 0.28, -1.2);
		const cup = new T.Mesh(new T.BoxGeometry(0.32, 0.34, 0.32), new T.MeshBasicMaterial({ color: WAX }));
		cup.position.set(-1.4, 0.72, -1.2);
		group.add(stool, cup);
	}

	const isOutsideRegion = regionId === 4 || regionId === 5 || regionId === 6;
	return {
		group,
		animated,
		updateRegion: (t, night, stage, angle) => ctrl.update(t, night, stage, angle),
		isOutsideRegion,
		regionId,
	};
}

/** Build detailed 2u voxel hero tailored to the chosen Traveler archetype! */
// A single batch in camera space. The wrist points toward the bottom right.
export function buildGlove() {
    const hand=new T.Group();
    const pieces:Block[]=[
        [0,0,.105,.102,.083,.155,0x882932],
        [0,.038,.115,.028,.014,.135,0x562237],
        [0,0,.037,.112,.09,.038,0x44252a],
        [0,0,.025,.114,.092,.009,BRASS],
        [0,0,.054,.114,.092,.006,BRASS],
        [0,.049,.04,.025,.01,.023,0xf2b557,.0,.78],
        [0,0,-.016,.094,.057,.081,0x844329],
        [0,.028,-.016,.076,.009,.059,0x683728],
        [-.053,-.008,-.039,.029,.037,.06,0x995333,0,.36],
    ];
    for(let i=0;i<4;i++){
        const x=.023*(i-1.5),z=-.083+Math.abs(i-1)*.009;
        pieces.push([x,.006,z+.014,.021,.031,.049,0x9b5734],
            [x,-.002,z-.015,.02,.027,.024,0x78402a],
            [x,.021,z+.02,.018,.006,.014,0xbd7945]);
    }
    const [mesh]=makeBatch(pieces,[],hand,false);
    const tint=new T.Color();
    return {hand, dress(id:TravelerAppearanceId){
        const arch=TRAVELER_ARCHETYPES.find(a=>a.id===id)??TRAVELER_ARCHETYPES[0];
        mesh.setColorAt(0,tint.setHex(arch.cloak));
        mesh.setColorAt(1,tint.setHex(arch.trim));
        if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    }};
}

export function buildHeroRig(appearanceId: TravelerAppearanceId = "oxblood_wayfarer"): T.Group {
	const arch =
		TRAVELER_ARCHETYPES.find((a) => a.id === appearanceId) ||
		TRAVELER_ARCHETYPES[0];
	const g = new T.Group();
	const body: Block[] = [];
	const lit: Block[] = [];
	const b = (x: number, y: number, z: number, w: number, h: number, d: number, c: number, rz = 0) => body.push([x, y, z, w, h, d, c, rz]);
	b(0, 0.8, 0, 0.62, 0.7, 0.42, arch.cloak);
	b(0, 0.84, 0.22, 0.6, 0.14, 0.07, TIMBER);
	b(0, 0.84, 0.27, 0.16, 0.14, 0.06, BRASS);
	b(0, 1.44, 0, 0.84, 0.8, 0.71, arch.cloak);
	b(0, 1.36, 0.36, 0.65, 0.47, 0.1, INK);
	lit.push([-0.15, 1.4, 0.425, 0.09, 0.14, 0.04, WAX]);
	lit.push([0.15, 1.4, 0.425, 0.09, 0.14, 0.04, WAX]);
	b(0, 1.71, 0.36, 0.67, 0.18, 0.14, arch.cowl);
	b(0, 0.8, -0.28, 0.76, 0.74, 0.19, arch.cloak);
	// Waxed leather satchel, shoulder chain & trim matching Screenshot 4!
	for (const a of [-1, 1]) {
		b(a * 0.37, 1.39, 0.34, 0.14, 0.52, 0.22, arch.trim);
		b(a * 0.38, 1.13, 0.14, 0.27, 0.16, 0.51, arch.cloak);
		b(a * 0.38, 1.05, 0.13, 0.28, 0.06, 0.52, BRASS);
		b(a * 0.27, 0.49, -0.25, 0.24, 0.21, 0.19, arch.trim);
	}
	b(0, 0.88, -0.4, 0.54, 0.47, 0.22, OAK);
	b(0, 0.98, -0.53, 0.58, 0.16, 0.08, TIMBER);
	b(0, 0.92, -0.58, 0.09, 0.14, 0.06, BRASS);
	b(0, 0.9, 0.31, 0.085, 0.55, 0.055, OAK, -0.74);
	// Archetype headgear
	if (arch.hat === "brim") {
		b(0, 1.9, 0, 1.25, 0.14, 1.1, arch.trim);
		b(0, 2.02, 0, 0.72, 0.24, 0.66, arch.cloak);
	} else if (arch.hat === "cap") {
		b(0, 1.92, 0, 0.78, 0.22, 0.72, arch.cloak);
		b(0, 1.88, 0.32, 0.6, 0.09, 0.24, BRASS);
	} else {
		b(0, 1.8, 0, 0.72, 0.32, 0.64, arch.cloak);
		b(0, 1.96, -0.14, 0.44, 0.2, 0.5, arch.cloak);
		b(0, 1.96, -0.4, 0.3, 0.14, 0.24, arch.trim);
	}
	makeBatch(body,lit,g,true);
 body.length=lit.length=0;
 // Archetype carried gear
	if (arch.prop === "sword") {
		b(0.56, 0.88, 0, 0.11, 1.05, 0.13, 0xd5e9ed);
		b(0.56, 0.6, 0, 0.43, 0.09, 0.18, BRASS);
		lit.push([-0.5, 0.92, 0.22, 0.18, 0.24, 0.18, 0xffd57b]);
	} else if (arch.prop === "staff") {
		b(0.56, 1.15, 0.05, 0.11, 2.1, 0.11, TIMBER);
		lit.push([0.56, 2.25, 0.05, 0.24, 0.24, 0.24, 0x8ef2a8]);
	} else if (arch.prop === "ledger") {
		b(0.54, 0.9, 0.2, 0.34, 0.44, 0.18, 0x5c3624);
		b(0.54, 0.9, 0.28, 0.28, 0.36, 0.05, 0xefe1be);
		lit.push([-0.52, 0.95, 0.2, 0.22, 0.3, 0.22, 0x72d2f0]);
	} else {
		lit.push([0.56, 1.0, 0.18, 0.28, 0.44, 0.28, 0xffd778]);
		b(0.56, 1.26, 0.18, 0.34, 0.08, 0.34, BRASS);
		b(0.56, 0.74, 0.18, 0.34, 0.08, 0.34, BRASS);
	}
	const carried=new T.Group();carried.name="carried";g.add(carried);
 makeBatch(body,lit,carried,true);
 // Iconic glowing golden relic crown halo arc above the traveler's cowl (matching reference shots!)
	const halo = new T.Group();
	halo.name = "relicHalo";
	const dotGeo = new T.BoxGeometry(0.11, 0.11, 0.11);
	const dotMat = new T.MeshBasicMaterial({ color: 0xffde7e });
	for (let k = 0; k < 7; k++) {
		const u = (k / 6) * Math.PI;
		const dot = new T.Mesh(dotGeo, dotMat);
		dot.position.set(Math.cos(u) * 0.54, 2.02 + Math.sin(u) * 0.34, -0.08);
		halo.add(dot);
	}
	g.add(halo);

	for (const sx of [-0.17, 0.17]) {
		const leg = new T.Group();
		makeBatch([[sx, 0.3, 0, 0.22, 0.5, 0.26, INK], [sx, 0.14, 0.05, 0.25, 0.22, 0.34, TIMBER]], [], leg, true);
		leg.name = sx < 0 ? "leftLeg" : "rightLeg";
		leg.position.y = 0.55;
		leg.children[0].position.y = -0.55;
		g.add(leg);
	}
	return g;
}

export function buildNpcRig(def: NpcDef|Specialist): T.Group {
	const g = new T.Group();
	const body: Block[] = [];
	const lit: Block[] = [];
	const b = (x: number, y: number, z: number, w: number, h: number, d: number, c: number) => body.push([x, y, z, w, h, d, c]);
	b(0, 0.8, 0, 0.62, 0.7, 0.42, def.color);
	b(0, 0.86, 0.23, 0.58, 0.12, 0.07, TIMBER);
	b(0, 0.86, 0.27, 0.16, 0.12, 0.06, BRASS);
	b(0, 1.44, 0, 0.82, 0.78, 0.68, def.color);
	b(0, 1.38, 0.35, 0.62, 0.48, 0.1, def.skin);
	b(-0.14, 1.42, 0.41, 0.08, 0.12, 0.04, INK);
	b(0.14, 1.42, 0.41, 0.08, 0.12, 0.04, INK);
	if (def.hat === "hood") b(0, 1.9, -0.02, 0.78, 0.24, 0.7, def.color);
	else if (def.hat === "helm") b(0, 1.9, 0, 0.86, 0.28, 0.74, 0x626b7a);
	else if (def.hat === "crown") b(0, 1.96, 0, 0.82, 0.32, 0.72, BRASS);
	else if (def.hat === "brim") b(0, 1.88, 0, 1.18, 0.14, 1.05, 0x3b2c2a);
	else if (def.hat === "turban") b(0, 1.92, 0, 0.9, 0.28, 0.82, 0xefe1bf);
	else b(0, 1.88, 0, 0.76, 0.18, 0.68, TIMBER);
	if (def.prop === "lantern") lit.push([0.52, 0.92, 0.2, 0.24, 0.34, 0.24, 0xa894f5]);
	else if (def.prop === "halberd") {
		b(0.56, 1.2, 0.1, 0.1, 2.2, 0.1, TIMBER);
		b(0.56, 2.1, 0.1, 0.36, 0.42, 0.1, 0xa5b6c4);
	} else if (def.prop === "hammer") {
		b(0.54, 0.95, 0.15, 0.1, 0.9, 0.1, TIMBER);
		b(0.54, 1.38, 0.15, 0.42, 0.24, 0.22, BRASS);
	} else if (def.prop === "scroll" || def.prop === "quill") b(0.5, 0.95, 0.22, 0.18, 0.56, 0.18, 0xf2dfc0);
	else if (def.prop === "ledger" || def.prop === "satchel") b(0.5, 0.82, 0.22, 0.36, 0.38, 0.14, 0x7b3b2a);
	else if (def.prop === "staff") {
		b(0.55, 1.15, 0.1, 0.12, 2.1, 0.12, TIMBER);
		lit.push([0.55, 2.25, 0.1, 0.22, 0.22, 0.22, 0x7de89d]);
	} else if (def.prop === "key") lit.push([0.54, 1.0, 0.2, 0.22, 0.65, 0.12, 0xffd978]);
	else if (def.prop === "scale") b(0.54, 1.1, 0.2, 0.52, 0.08, 0.08, BRASS);
	else if (def.prop === "tankard") b(0.5, 0.92, 0.24, 0.24, 0.3, 0.24, BRASS);
	else b(0.54, 0.95, 0.15, 0.12, 1.2, 0.12, TIMBER);
	makeBatch(body, lit, g, true);
	for (const sx of [-0.18, 0.18]) {
		const leg = new T.Group();
		makeBatch([[sx, 0.28, 0, 0.22, 0.5, 0.26, INK]], [], leg, true);
		leg.name = sx < 0 ? "leftLeg" : "rightLeg";
		leg.position.y = 0.55;
		leg.children[0].position.y = -0.55;
		g.add(leg);
	}
	const arm=new T.Group();
	arm.position.set(-.39,1.09,0);
	makeBatch([ [0,-.17,0,.19,.39,.22,def.color],[0,-.44,0,.17,.19,.18,def.skin] ],[],arm,true);
	g.add(arm);
	g.userData.arm=arm;
	if(def.id==="bram"||def.id==="ash"){
		const blade=new T.Group();
		makeBatch([[0,-.49,0,.38,.07,.09,BRASS],[0,-.89,0,.11,.75,.06,0xc7dbea]],[],blade,true);
		blade.visible=false;
		arm.add(blade);
		g.userData.blade=blade;
	}
	g.userData.npcId = def.id;
	return g;
}

/** Bespoke 3D voxel vignette for every encounter (no bare floating octahedrons!). */
export function buildEncounterVignette(encId: string): T.Group {
	const group = new T.Group();
	const solid: Block[] = [];
	const lit: Block[] = [];
	const b = (x: number, y: number, z: number, w: number, h: number, d: number, c: number, rz = 0) => solid.push([x, y, z, w, h, d, c, rz]);
	const g = (x: number, y: number, z: number, w: number, h: number, d: number, c: number) => lit.push([x, y, z, w, h, d, c]);

	if (encId === "enc_lost_traveler") {
		b(0, 0.55, 0, 0.72, 1.1, 0.65, 0x455863); // huddled hooded figure
		b(0, 1.25, 0, 0.62, 0.55, 0.55, 0x3b4d57);
		g(0.65, 0.35, 0.2, 0.28, 0.36, 0.28, FIRE);
	} else if (encId === "enc_abandoned_courier") {
		b(0, 0.24, 0, 0.9, 0.44, 0.6, 0x7b3b2a);
		b(0.55, 0.7, -0.2, 0.1, 1.4, 0.1, TIMBER);
		b(0.85, 1.1, -0.2, 0.6, 0.42, 0.08, 0xb53743);
		g(0, 0.5, 0.2, 0.22, 0.14, 0.14, BRASS);
	} else if (encId === "enc_doubled_footprints") {
		for (let i = 0; i < 4; i++) {
			g(-0.5 + i * 0.45, 0.06, -0.4 + (i % 2) * 0.55, 0.28, 0.05, 0.46, 0x62e8e0);
		}
	} else if (encId === "enc_runaway_ledger_cart") {
		b(0, 0.55, 0, 1.6, 0.55, 1.1, OAK, 0.22);
		b(-0.6, 0.32, 0.65, 0.2, 0.64, 0.64, INK);
		b(0.7, 0.32, -0.65, 0.2, 0.64, 0.64, INK);
		g(0.4, 0.12, 0.7, 0.5, 0.08, 0.4, 0xfff0cc);
		g(-0.3, 0.12, 0.85, 0.44, 0.08, 0.36, 0xf2d99b);
	} else if (encId === "enc_broken_automaton") {
		b(0, 0.85, 0, 0.82, 1.1, 0.6, 0x787e88);
		b(0, 1.6, 0, 0.55, 0.52, 0.5, 0x8f949e);
		g(0, 1.6, 0.28, 0.32, 0.14, 0.06, 0xff7b33);
	} else if (encId === "enc_flooded_ferry") {
		b(0, 0.2, 0, 2.2, 0.4, 1.2, TIMBER, 0.12);
		b(0.3, 0.52, 0, 0.52, 0.34, 0.45, 0x9b5a34);
		g(0.3, 0.72, 0, 0.2, 0.18, 0.2, BRASS);
	} else if (encId === "enc_silent_procession") {
		for (const sx of [-0.9, 0, 0.9]) {
			b(sx, 0.85, 0, 0.52, 1.4, 0.46, 0x262936);
			g(sx + 0.3, 1.0, 0.25, 0.22, 0.32, 0.22, 0x9beee8);
		}
	} else if (encId === "enc_bell_no_clapper") {
		for (const sx of [-0.8, 0.8]) b(sx, 1.1, 0, 0.2, 2.2, 0.2, TIMBER);
		b(0, 2.15, 0, 1.9, 0.22, 0.22, TIMBER);
		b(0, 1.45, 0, 0.82, 0.95, 0.82, BRASS);
	} else if (encId === "enc_watchfire_relay") {
		b(0, 0.9, 0, 0.9, 1.8, 0.9, 0x4f525c);
		g(0, 2.0, 0, 0.65, 0.55, 0.65, 0xff8233);
	} else if (encId === "enc_borrowed_gravestone") {
		b(0, 0.8, 0, 0.95, 1.5, 0.3, 0x7a8286, 0.1);
		g(0.55, 0.35, 0.25, 0.26, 0.36, 0.26, 0x8cf5dd);
	} else {
		// Generic handsome crate / lantern / signet vignette
		b(0, 0.36, 0, 0.8, 0.68, 0.72, OAK);
		b(0, 0.72, 0, 0.84, 0.08, 0.76, BRASS);
		g(0, 1.08, 0, 0.28, 0.4, 0.28, 0x6ce8dc);
	}
	makeBatch(solid, lit, group, true);
	return group;
}

export function populateFloorNpcs(parent: T.Group, s: WorldSlotV2): Map<string, T.Group> {
	const map = new Map<string, T.Group>();
 if(s.trial&&s.floorId==="surface")for(const person of specialists){
 const point=positionAt(person,s.clockHour,s.trial?.court?.economy),rig=buildNpcRig(person);
 rig.position.set(point.x,0,point.z);
 rig.userData.specialist=person;
 parent.add(rig);
 map.set(person.id,rig);
 }
	for (const def of NPC_DEFS) {
		const a = s.actors[def.id];
		if (!a || a.floorId !== s.floorId) continue;
		const rig = buildNpcRig(def);
		rig.position.set(a.x, 0, a.z);
		parent.add(rig);
		map.set(def.id, rig);
	}
	return map;
}

export function buildOpponent(kind:string){
 const g=new T.Group(),body:Block[]=[],lit:Block[]=[];
 const wolf=kind==="wolf",coat=wolf?0x697486:0x673e32,ivory=0xffe6b1;
 if(kind==="brigand"){
 const axe=new T.Group();axe.name="axe";axe.position.set(.55,.83,.25);g.add(axe);
 makeBatch([[0,.3,0,.13,1.45,.12,TIMBER],[0,.92,.1,.23,.37,.52,0xc3ccd6]],[],axe,true);
 body.push([0,.91,0,.76,.86,.48,0x682536],[0,1.55,0,.86,.78,.72,0x28222d],[0,1.53,.38,.63,.23,.06,0x150e11],[0,.81,.26,.78,.13,.06,0xac7837],[-.48,.9,.31,.61,.83,.15,0x855434],[-.48,.9,.41,.31,.32,.08,0xc19c64]);
 }else{
 body.push([0,.78,0,.82,.78,1.42,coat],[0,1.03,.62,.76,.7,.68,coat],[0,.92,1,.52,.34,.42,wolf?0xc8bfb0:0x9c6051],[0,.99,1.24,.33,.17,.09,0x221b1c],[0,.92,-.91,.2,.24,.64,coat]);
 }
 for(const side of [-1,1]){
 if(kind!=="brigand")body.push([side*.26,1.42,.52,.18,wolf?.46:.23,.23,coat,-side*.19],[side*.21,.78,1.17,.08,wolf?.17:.45,.11,ivory,-side*.24]);
 lit.push([side*.17,kind==="brigand"?1.55:1.14,kind==="brigand"?.42:.98,.1,.08,.05,0xffb240]);
 for(const z of kind==="brigand"?[0]:[-.48,.48])body.push([side*.25,.29,z,.22,.58,.25,0x352727]);
 }
 makeBatch(body,lit,g,true);
 return g;
}

// Independent grip pivots let the same weapon and buckler animate in both views.
export function combatKit(){
 const blade=new T.Group(),shield=new T.Group();
 makeBatch([
 [0,0,0,.23,.28,.26,0x794329],[0,-.18,0,.12,.2,.12,TIMBER],[0,-.29,0,.16,.1,.16,BRASS],
 [0,.18,0,.57,.1,.15,BRASS],[0,.86,0,.16,1.29,.085,0xa9c3d5],
 [.064,.86,0,.035,1.28,.1,0xeffcff],[0,1.55,0,.1,.14,.08,0xdaebff],
 ],[[0,.18,0,.086,.08,.18,0x82e5d7]],blade,true);
 makeBatch([[0,0,0,.87,.84,.16,BRASS],[0,0,0,.68,1.03,.16,BRASS],[0,0,0,.77,.76,.19,0x682932],[0,0,0,.57,.92,.19,0x682932],[0,0,0,.1,.95,.22,BRASS],[0,0,0,.32,.32,.26,BRASS,.785],[0,0,0,.19,.19,.28,0x37434a,.785]],[],shield,true);
 return {blade,shield};
}

export function grainProps(): [T.Group,T.Group,T.Group,T.Group,T.Group]{
 const sacks=new T.Group(),cart=new T.Group(),seal=new T.Group();
 const blocks:Block[]=[];
 for(let i=0;i<6;i++)blocks.push([(i%3)*.67,.4+Math.floor(i/3)*.8,0,.65,.78,.8,0xe4b56c]);
 makeBatch(blocks,[],sacks);
 const wood:Block[]=[[0,.55,0,1.6,.18,2,OAK],[0,.4,.4,2,.16,.16,TIMBER]];
 const wheelMat=new T.MeshLambertMaterial({color:0x452821});
 for(const d of [-1,1]){
 wood.push([d*.74,.88,0,.13,.6,2,OAK],[d*.4,.55,1.45,.11,.12,1,TIMBER]);
 for(const z of [-.62,.62]){
 const wheel=new T.Mesh(new T.CylinderGeometry(.49,.49,.19,12),wheelMat);
 wheel.rotation.z=Math.PI/2;wheel.position.set(d*.95,.43,z);
 if(d===1&&z===.62)wheel.name="wheelFrontRight";
 cart.add(wheel);
 }
 }
 makeBatch(wood,[],cart);
 // A snapped front axle, the dropped wheel and a spilled sack make the
 // breakdown readable from either camera until the player repairs or hires.
 const broken=new T.Group();broken.name="brokenAxle";
 const axleMat=new T.MeshLambertMaterial({color:0x7a5230});
 const stub=new T.Mesh(new T.BoxGeometry(.86,.16,.16),axleMat);
 stub.position.set(.62,.35,.62);stub.rotation.z=-.34;broken.add(stub);
 const splinter=new T.Mesh(new T.BoxGeometry(.28,.11,.13),axleMat);
 splinter.position.set(1.18,.27,.64);splinter.rotation.z=.88;broken.add(splinter);
 const dropped=new T.Mesh(new T.CylinderGeometry(.49,.49,.19,12),wheelMat);
 dropped.position.set(1.52,.12,1.04);dropped.rotation.z=.22;broken.add(dropped);
 const spilled=new T.Mesh(new T.BoxGeometry(.62,.52,.7),new T.MeshLambertMaterial({color:0xe4b56c}));
 spilled.position.set(.72,.27,1.22);spilled.rotation.x=.28;broken.add(spilled);
 cart.add(broken);
 makeBatch([[0,.96,0,.23,1.92,.23,TIMBER],[0,1.6,0,1.3,.75,.25,OAK]],[[0,1.6,.15,.36,.36,.08,0xffc868,.78]],seal);
 const oven=new T.Group();
 const stone:Block[]=[[0,.43,0,2,.86,1.5,0x645654],[0,1.66,0,2,.35,1.5,0x817269],[.58,2.32,-.3,.49,1.2,.58,0x62463e]];
 for(const d of [-1,1])stone.push([d*.82,1.2,0,.36,.7,1.5,0x955036]);
 makeBatch(stone,[[0,1.11,.36,1.22,.5,.1,0xff8c32],[-.39,1.96,.32,.64,.22,.48,0xe3a551],[.38,1.96,.32,.6,.22,.46,0xf2ba63]],oven);
 return [sacks,cart,seal,oven,broken];
}
export function buildDispatchCrate(){
 const g=new T.Group(),blocks:Block[]=[[0,.43,0,1.16,.86,.85,OAK]];
 for(const side of [-1,1]){
 blocks.push([side*.43,.44,0,.1,.91,.91,TIMBER],[0,.46,side*.44,1,.12,.05,TIMBER,.57]);
 }
 blocks.push([0,.92,0,.43,.06,.53,0xeee0be],[0,1.03,.06,.24,.18,.15,BRASS]);
 makeBatch(blocks,[[0,1.15,.04,.18,.18,.18,0xffcf63,.78]],g,true);
 return g;
}
