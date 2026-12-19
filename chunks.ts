import * as T from "three";
import { estate } from "./estates.ts";
import { voxelTexture } from "./textures.ts";
import { sites, road, inside, water, bridge, keysAround } from "./geography.ts";

function build(i: number, j: number, clock: { value: number }) {
	const group = new T.Group();
	let seed = ((i + 99) * 104729 + (j + 100) * 271) % 2147483647;
	const r = () => {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	};
	const blocks: number[][] = [];
	const lamps: number[][] = [];

	const box = (
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		c: number,
	) => {
		blocks.push([x, y, z, w, h, d, c]);
	};
	const a = i * 12,
		b = j * 12;
	const wood = 0x593c32;
	const crown = [0x142d2c, 0x1b3831, 0x244239, 0x355341, 0x4d6548];
	function tree(x: number, z: number, h: number) {
		box(x, h * 0.3, z, 0.34, h * 0.6, 0.34, wood);
		for (let k = 0; k < 5; k++) {
			const w = h * (0.5 - k * 0.075);
			const y = h * (0.35 + k * 0.151);
			box(x, y, z, w, h * 0.21, w * 0.69, crown[k]);
			box(x, y, z, w * 0.63, h * 0.23, w, crown[k]);
		}
	}
	for (let x = a + 0.5; x < a + 12; x++)
		for (let z = b + 0.5; z < b + 12; z++) {
			if (inside(x, z)) continue;
			const path = road(x, z);
			const far = Math.max(Math.abs(x) - 55, Math.abs(z) - 37);
			const top = far > 0 ? Math.floor((far * 0.48 + r() * 1.5) * 3) / 3 : 0;
			if (water(z)) {
				if (bridge(x)) {
					for (const off of [-0.25, 0.25])
						box(
							x,
							0.012,
							z + off,
							0.995,
							0.15,
							0.47,
							r() > 0.5 ? 0x88543a : 0x97674c,
						);
					if (Math.abs(x % 1) === 0.5 && (!bridge(x - 1) || !bridge(x + 1))) {
						const edge = x + (bridge(x + 1) ? -0.37 : 0.37);
						box(edge, 0.53, z, 0.19, 1.25, 0.19, wood);
						box(edge, 0.81, z, 0.16, 0.14, 1.02, 0x97674c);
						if (z === 18.5 || z === 21.5) {
							box(edge, 1.43, z, 0.14, 1.17, 0.14, wood);
							box(edge, 2, z, 0.44, 0.12, 0.44, 0x463330);
							box(edge, 2.56, z, 0.47, 0.13, 0.47, 0x342b2a);
							box(edge, 2.68, z, 0.24, 0.14, 0.24, 0x564334);
							lamps.push([edge, 2.29, z]);
						}
					}
				} else {
					box(x, -0.33, z, 1.01, 0.4, 1.01, r() > 0.5 ? 0x196168 : 0x215961);
					if (r() < 0.38)
						box(
							x,
							-0.111,
							z + r() * 0.5,
							0.2 + r() * 0.6,
							0.03,
							0.055,
							0x70c5b2,
						);
				}
				continue;
			}
			if (path && far < 0) {
				for (const u of [-0.25, 0.25])
					for (const v of [-0.25, 0.25])
						box(
							x + u,
							-0.07,
							z + v,
							0.49,
							0.14 + r() * 0.03,
							0.49,
							[0x766658, 0x786d5e, 0x615951, 0x68665d][Math.floor(r() * 4)],
						);
				continue;
			}
			const moss = x < -12 ? 0x395344 : 0x485b40;
			box(
				x,
				top / 2 - 0.18,
				z,
				1.005,
				0.36 + top,
				1.005,
				far > 0 ? 0x464440 : r() < 0.7 ? moss : 0x405442,
			);
			if (
				sites.some(
					([u, v], k) => k && Math.abs(x - u) < 6 && z > v - 9 && z < v + 2,
				)
			)
				continue;
			if (sites.some(([u, v]) => Math.abs(x - u) < 5 && z > v && z < v + 9))
				continue;
			const density = x < -12 ? 0.14 : 0.072;
			if (
				r() < density &&
				Math.abs(z + 9) > 1 &&
				Math.abs(z - 18) > 1 &&
				Math.abs(z - 22) > 1
			) {
				tree(x, z, 3 + r() * 4 + top);
			} else if (r() < 0.46) {
				const h = r() * 0.52;
				box(x, h * 0.5, z, 0.55, h, 0.51, 0x39583c);
				box(x + 0.21, h * 0.35, z, 0.42, h * 0.69, 0.39, 0x537043);
				if (r() > 0.72) box(x, h + 0.07, z, 0.11, 0.13, 0.12, 0xe49552);
			} else if (r() < 0.36) box(x, 0.1, z, 0.48, 0.24, 0.45, 0x626862);
		}
	for (const [id, [x, z]] of sites.entries()) {
		if (!id || x < a || x >= a + 12 || z < b || z >= b + 12) continue;
		const house = new T.Group();
		house.position.set(x, 0, z);
		estate(id, house);
		group.add(house);
	}
	const mesh = new T.InstancedMesh(
		new T.BoxGeometry(),
		new T.MeshLambertMaterial({ map: voxelTexture() }),
		blocks.length,
	);
	const matrix = new T.Matrix4(),
		color = new T.Color();
	blocks.forEach(([x, y, z, w, h, d, c], k) => {
		mesh.setMatrixAt(k, matrix.makeScale(w, h, d).setPosition(x, y, z));
		mesh.setColorAt(k, color.setHex(c));
	});
	mesh.castShadow = mesh.receiveShadow = true;
	group.add(mesh);
	group.traverse((o) => {
		if (o instanceof T.Mesh && o.material instanceof T.MeshLambertMaterial) {
			// Dither only geometry between the orthographic camera and the traveler.
			o.material.onBeforeCompile = (shader) => {
				shader.fragmentShader = shader.fragmentShader.replace(
					"#include <clipping_planes_fragment>",
					`#include <clipping_planes_fragment>
if (vViewPosition.z < 25.85) {
 float radius = length(vViewPosition.xy * vec2(1.0, 0.83));
 float opacity = mix(0.125, 1.0, smoothstep(0.78, 1.65, radius));
 vec2 pixel = floor(gl_FragCoord.xy);
 float threshold = mod(dot(pixel, vec2(5., 3.)), 8.) / 8.;
 if (threshold >= opacity) discard;
}`,
				);
			};
		}
	});
	if (lamps.length) {
		const bulbs = new T.InstancedMesh(
			new T.BoxGeometry(0.31, 0.45, 0.31),
			new T.MeshBasicMaterial({ color: new T.Color(2.6, 1, 0.23) }),
			lamps.length,
		);
		lamps.forEach(([x, y, z], k) => {
			bulbs.setMatrixAt(k, new T.Matrix4().makeTranslation(x, y, z));
		});
		group.add(bulbs);
	}
	if (b === 12) {
		const river = new T.Mesh(
			new T.PlaneGeometry(12, 4),
			new T.MeshBasicMaterial({
				color: 0x5db9b8,
				transparent: true,
				opacity: 0.24,
			}),
		);
		river.position.set(a + 6, -0.11, 20);
		river.rotation.x = -Math.PI / 2;
		// Quantize in world coordinates so the current crosses chunk seams.
		river.material.onBeforeCompile = (shader) => {
			shader.uniforms.riverTime = clock;
			shader.vertexShader =
				"varying vec2 bank;\n" +
				shader.vertexShader.replace(
					"#include <begin_vertex>",
					`#include <begin_vertex>
 bank=(modelMatrix*vec4(position,1.)).xz;`,
				);
			shader.fragmentShader =
				"varying vec2 bank; uniform float riverTime;\n" +
				shader.fragmentShader.replace(
					"#include <color_fragment>",
					`#include <color_fragment>
 vec2 p=floor(bank*12.)/12.;
 float flow=p.x*2.7-riverTime*1.35;
 float wave=sin(flow+sin(p.y*7.))*cos(p.y*19.+flow*0.38);
 float foam=step(0.79,wave) + step(1.82+0.1*wave,abs(p.y-20.));
 diffuseColor.rgb=mix(vec3(.02,.17,.2),vec3(.22,.65,.62),wave*.5+.5);
 diffuseColor.rgb+=vec3(.49,.62,.52)*foam;
 diffuseColor.a=.38+.27*min(1.,foam);`,
				);
		};
		group.add(river);
	}
	return group;
}
export function release(group: T.Group | T.Scene) {
	group.removeFromParent();
	const resources = new Set<{ dispose: () => void }>();
	group.traverse((o) => {
		if (o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points) {
			resources.add(o.geometry);
			for (const material of [o.material].flat()) resources.add(material);
			if (o instanceof T.InstancedMesh) resources.add(o);
		}
	});
	for (const resource of resources) resource.dispose();
	group.clear();
}
export function stream(parent: T.Scene) {
	const clock = { value: 0 };
	const chunks = new Map<string, T.Group>();
	let last = "",
		released = 0;
	return (x: number, z: number, t: number, active: boolean) => {
		const cell = active
			? `${Math.floor(x / 12)},${Math.floor(z / 12)}`
			: "inside";
		if (last !== cell) {
			last = cell;
			const keep = active ? keysAround(x, z) : new Set<string>();
			for (const [key, g] of chunks)
				if (!keep.has(key)) {
					release(g);
					chunks.delete(key);
					released++;
				}
			for (const key of keep)
				if (!chunks.has(key)) {
					const [a, b] = key.split(",").map(Number);
					const g = build(a, b, clock);
					chunks.set(key, g);
					parent.add(g);
				}
			document.body.dataset.chunks = String(chunks.size);
			document.body.dataset.released = String(released);
			document.body.dataset.cell = cell;
		}
		clock.value = t;
	};
}
