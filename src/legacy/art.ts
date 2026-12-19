import * as T from "three";
import { houses, places } from "./world.ts";
import { voxelTexture } from "./textures.ts";
export function village(scene: T.Scene) {
	let seed = 137;
	function rand() {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	}
	const pick = (colors: number[]) => colors[Math.floor(rand() * colors.length)];
	const wood = 0x51362b,
		dark = 0x261e22,
		oak = 0x905534,
		gold = 0xd99543,
		light = 0xffbc63;
	const stone = () => pick([0x70716b, 0x797969, 0x586260, 0x878273]);
	const leaf = () => pick([0x385544, 0x777638, 0x2f473a, 0x51653c]);
	const geometry = new T.BoxGeometry();
	const mat = new T.MeshLambertMaterial({ map: voxelTexture() });
	let batch: number[][] = [];
	const luminous: number[][] = [];
	function glow(
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		c: number,
	) {
		luminous.push([x, y, z, w, h, d, c]);
	}
	function b(
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		c: number,
		tilt = 0,
	) {
		batch.push([x, y, z, w, h, d, c, tilt]);
	}
	function finish() {
		const m = new T.InstancedMesh(geometry, mat, batch.length);
		const matrix = new T.Matrix4(),
			scale = new T.Vector3();
		batch.forEach(([x, y, z, w, h, d, c, tilt], i) => {
			m.setMatrixAt(
				i,
				matrix
					.makeRotationZ(tilt || 0)
					.scale(scale.set(w, h, d))
					.setPosition(x, y, z),
			);
			m.setColorAt(i, new T.Color(c));
		});
		m.castShadow = m.receiveShadow = true;
		batch = [];
		return m;
	}
	b(0, -0.27, 0, 24, 0.5, 32, 0x465948);
	for (let x = -11.75; x <= 11.75; x += 0.5)
		for (let z = -15.75; z <= 15.75; z += 0.5) {
			const path =
				Math.abs(x + 0.45 * Math.sin(z * 0.7)) < 1.6 + rand() * 0.6 ||
				Math.abs(
					z -
						1 +
						1.94 *
							Math.max(
								0,
								Math.min(1, (Math.abs(x) - 3) / 2, (12 - Math.abs(x)) / 2),
							),
				) <
					1.1 + rand() * 0.48 ||
				Math.hypot(x, z - 2) < 3.3 ||
				(Math.abs(z - 6) < 0.9 && x < 0 && x > -5);
			if (path) {
				b(
					x,
					0,
					z,
					0.49,
					0.045 + rand() * 0.03,
					0.49,
					pick([0x7a7262, 0x918673, 0x6c6b5a, 0x978569, 0x797063]),
				);
				if (rand() < 0.27) b(x, 0.042, z, 0.17, 0.02, 0.08, 0xa89976);
			} else {
				if (rand() < 0.66)
					b(
						x,
						0,
						z,
						0.5,
						0.035,
						0.5,
						pick([0x495434, 0x4c623f, 0x42533d, 0x395440]),
					);
				if (rand() < 0.35) {
					b(x, 0.1, z, 0.07, 0.21, 0.07, leaf());
					b(x + 0.09, 0.07, z, 0.06, 0.13, 0.06, 0x889349);
					if (rand() < 0.28)
						b(
							x,
							0.25,
							z,
							0.14,
							0.14,
							0.12,
							pick([0xffb027, 0xffefe3, 0xff807a, 0xb181ff]),
						);
				}
			}
		}
	function pine(x: number, z: number, h: number) {
		b(x, h * 0.33, z, 0.45, h * 0.66, 0.45, wood);
		for (let j = 0; j < 8; j++) {
			const w = (8 - j) * h * 0.058;
			const c = [
				0x17332d, 0x203e34, 0x2c4534, 0x31513a, 0x415839, 0x59623b, 0x657137,
				0x7f8444,
			][j];
			for (const k of [0.68, 1])
				b(x, h * (0.32 + j * 0.09), z, w * k, h * 0.138, w * (1.68 - k), c);
		}
	}
	function elm(x: number, z: number, h: number) {
		b(x, h * 0.37, z, 0.41, h * 0.74, 0.4, wood);
		for (const a of [-1, 1]) {
			b(x + a * 0.38, h * 0.6, z, 0.21, 1.28, 0.24, wood, -a * 0.64);
			b(x + a * 0.26, 0.25, z, 0.25, 0.65, 0.25, wood, -a * 0.48);
			for (let j = 0; j < 24; j++) {
				const u = rand() * Math.PI * 2,
					v = rand(),
					r = Math.sin(v * Math.PI) * 1.12;
				b(
					x + Math.cos(u) * r,
					h * (0.63 + 0.42 * v),
					z + Math.sin(u) * r,
					0.8 + rand() * 0.35,
					0.67,
					0.91,
					pick(
						v > 0.55
							? [0x546844, 0x777844, 0x706735]
							: [0x334d3d, 0x415137, 0x465338],
					),
				);
			}
		}
	}
	for (const a of [-1, 1]) {
		for (const z of [-13.6, -11.2, -7.5, 7.1, 11, 14]) {
			const type = rand() > 0.48 ? elm : pine;
			type(a * (9.88 + rand() * 0.32), z, 4 + rand() * 2);
		}
		for (const z of [-13.8, 14]) elm(a * 4, z, 3 + rand());
	}
	for (const side of [-1, 1]) {
		for (const z of [-7.2, -1, 7, 9]) {
			const x = side * (5.7 + rand()),
				h = 3 + rand() * 2.8;
			if (z === -7.2) pine(x, z, h);
		}
		for (let k = 0; k < 38; k++) {
			const x = side * (2.8 + rand() * 2.5),
				z = pick([-5, -3, 8]) + rand() * 1.4;
			b(x, 0.26, z, 0.65, 0.3 + rand() * 0.65, 0.65, leaf());
		}
	}
	function lantern(x: number, y: number, z: number) {
		b(x, y, z, 0.36, 0.52, 0.36, gold);
		glow(x, y, z, 0.39, 0.42, 0.39, 0xffd284);
		for (const u of [-0.185, 0.185])
			for (const v of [-0.185, 0.185])
				b(x + u, y, z + v, 0.045, 0.56, 0.045, wood);
		b(x, y + 0.41, z, 0.31, 0.12, 0.31, dark);
		b(x, y + 0.52, z, 0.14, 0.12, 0.14, gold);
		for (const a of [-0.31, 0.31]) b(x, y + a, z, 0.48, 0.13, 0.48, dark);
		const l = new T.PointLight(0xff9c42, 7, 4.7);
		l.position.set(x, y, z + 0.2);
		scene.add(l);
	}
	for (const [i, [x, z]] of houses.entries()) {
		b(
			x,
			1.55,
			z,
			4.55,
			3.1,
			3.6,
			[0xceb486, 0x988a72, 0xc49067, 0xb9ac8b, 0xa89979, 0xad8365][i],
		);
		const tiles =
			i % 2
				? [0x2f3646, 0x394456, 0x374251, 0x4c4e55, 0x444447]
				: [0x813c2f, 0x93462b, 0xb4542d, 0x86402b, 0xb55f37];
		for (const a of [-1, 1]) {
			// Diamond-braced timber panels face the road on either side.
			const wx = x + a * 2.3;
			for (let j = 0; j < 7; j++)
				b(wx, 0.26, z + j * 0.51 - 1.54, 0.17, 0.5, 0.504, stone());
			for (const dz of [-1.75, -0.64, 0.64, 1.75])
				b(wx, 1.6, z + dz, 0.17, 3.2, 0.16, wood);
			for (const side of [-1, 1]) {
				for (let j = 0; j < 10; j++)
					b(
						wx,
						2.38 - j * 0.137,
						z + side * (0.7 + j * 0.104),
						0.155,
						0.23,
						0.18,
						wood,
					);
			}
			b(wx, 1.71, z, 0.23, 1.44, 1.11, dark);
			for (const dz of [-0.32, 0, 0.32])
				for (const dy of [-0.29, 0.29]) {
					glow(
						wx + a * 0.125,
						1.74 + dy,
						z + dz,
						0.07,
						0.5,
						0.26,
						dy > 0 ? 0xffb052 : 0xffcf71,
					);
				}
			b(wx + a * 0.15, 0.95, z, 0.33, 0.12, 1.32, oak);
			b(x + a * 1.7, 2.65, z + 1.91, 1.28, 0.14, 0.2, wood, a * 0.68);
			b(x + a * 0.53, 2.09, z + 1.98, 0.45, 0.17, 0.17, oak, a * 0.97);
			for (let j = 0; j < 6; j++)
				b(
					x + a * (1.17 + j * 0.22),
					3.53 - j * 0.085,
					z + 1.85,
					0.19,
					0.76 - j * 0.043,
					0.12,
					pick([oak, wood]),
				);
		}
		for (let j = 0; j < 9; j++)
			b(x - 2 + j * 0.5, 0.26, z + 1.8, 0.49, 0.52, 0.21, stone());
		for (const a of [-2.22, -0.67, 0.67, 2.22])
			b(x + a, 1.59, z + 1.81, 0.18, 3.2, 0.22, wood);
		for (const a of [0.6, 2.65, 3.1]) b(x, a, z, 4.78, 0.16, 3.84, wood);
		b(x, 1, z + 1.88, 1.2, 2, 0.15, dark);
		for (let j = -2; j <= 2; j++)
			b(x + j * 0.2, 0.96, z + 1.97, 0.18, 1.92, 0.1, oak);
		b(x + 0.32, 1, z + 2.06, 0.13, 0.13, 0.12, gold);
		for (const a of [-1.45, 1.45]) {
			b(x + a, 1.72, z + 1.88, 0.97, 1.21, 0.16, dark);
			for (const u of [-0.19, 0.19])
				for (const v of [-0.24, 0.24])
					glow(
						x + a + u,
						1.72 + v,
						z + 1.98,
						0.3,
						0.39,
						0.06,
						v > 0 ? 0xffb04f : 0xffd57b,
					);
			b(x + a, 1.04, z + 2, 1.23, 0.2, 0.4, oak);
			for (let j = 0; j < 6; j++)
				b(
					x + a - 0.5 + j * 0.19,
					1.22 + rand() * 0.17,
					z + 2,
					0.18,
					0.23,
					0.2,
					pick([0xd7374b, 0x507036, 0xffba28]),
				);
		}
		// Staggered slate courses over dark felt. The near edge overlaps the tile below.
		const pitch = i < 4 ? 0.73 : 0.61;
		const rise = Math.tan(pitch);
		for (let j = 0; j < 12; j++)
			b(x, 3.08 + j * 0.2 * rise, z, 4.79 - j * 0.4, 0.22, 3.62, wood);
		for (const a of [-1, 1]) {
			const slope = -a * pitch;
			b(
				x + a * 1.31,
				3 + 1.31 * rise,
				z,
				2.7 / Math.cos(pitch),
				0.17,
				4.57,
				dark,
				slope,
			);
			for (let j = 0; j < 11; j++) {
				const half = j % 2 === 1;
				for (let k = 0; k < (half ? 13 : 12); k++) {
					const trim = half && (k === 0 || k === 12);
					const dz =
						-2.2 +
						((k + (half ? 0 : 0.5)) * 4.4) / 12 +
						(trim ? (k === 0 ? 0.091 : -0.091) : 0);
					const u = 2.56 - j * 0.237,
						y = 3 + (2.72 - u) * rise + 0.11;
					b(
						x + a * u,
						y,
						z + dz,
						0.255 / Math.cos(pitch),
						0.102,
						trim ? 0.17 : 0.351,
						pick(tiles),
						slope + a * 0.07,
					);
				}
			}
			for (const f of [-1, 1])
				b(
					x + a * 1.33,
					3 + 1.31 * rise,
					z + f * 2.25,
					2.77 / Math.cos(pitch),
					0.24,
					0.17,
					wood,
					slope,
				);
			b(x + a * 2.61, 2.95, z, 0.19, 0.18, 4.83, wood);
			b(x + a * 0.62, 3.95, z + 1.86, 1.86, 0.14, 0.15, oak, slope);
		}
		for (let k = -6; k <= 6; k++)
			b(x, 3.13 + 2.69 * rise, z + k * 0.36, 0.37, 0.29, 0.353, pick(tiles));
		b(x, 3.75, z + 1.87, 1.03, 1.01, 0.14, dark);
		for (const u of [-0.17, 0.17])
			for (const v of [-0.17, 0.17])
				glow(x + u, 3.75 + v, z + 1.96, 0.28, 0.28, 0.07, 0xffbc61);
		b(x + 1.35, 4.75, z - 0.85, 0.64, 2.23, 0.7, stone());
		b(x + 1.35, 5.89, z - 0.85, 0.87, 0.27, 0.9, dark);
	}
	// Counter stalls sit flush against the existing house footprints.
	for (const a of [-1, 1]) {
		const x = a * 7,
			z = -4;
		for (let k = -6; k <= 6; k++) {
			const u = x + k * 0.325,
				c = k % 2 === 0 ? 0xffefc5 : a > 0 ? 0xa93445 : 0x178c76;
			for (let i = 0; i < 4; i++)
				b(u, 2.95 - i * 0.132, z + 1.91 + i * 0.25, 0.322, 0.15, 0.28, c);
			b(u, 2.37, z + 2.74, 0.32, 0.29, 0.088, c);
			b(u, 0.52, z + 2.12, 0.31, 0.93, 0.27, wood);
			for (let j = 0; j < 2; j++)
				b(
					u,
					1.19 + rand() * 0.1,
					z + 2.05 + j * 0.18,
					0.26,
					0.24,
					0.2,
					pick(k < 0 ? [0x9aba36, 0x779832] : [0xdd4233, 0xef8031]),
				);
		}
		b(x, 1.03, z + 2.13, 4.44, 0.14, 0.44, oak);
		// A kitchen garden and grain field border the southern approach.
		for (let j = 0; j < 6; j++) {
			const u = a * (5.84 + j * 0.57);
			b(u, 0.037, 7.33, 0.52, 0.078, 2.8, 0x76462a);
			for (let k = 0; k < 10; k++) {
				const v = 6.14 + k * 0.264;
				if (a === 1) {
					const h = 0.39 + rand() * 0.21;
					b(u, h / 2, v, 0.055, h, 0.051, 0xbb8b24);
					b(u, h, v, 0.13, 0.28, 0.13, pick([0xffb525, 0xffdd6f, 0xe1b751]));
					b(u + 0.09, h - 0.22, v, 0.081, 0.145, 0.06, 0xd0af2b);
				} else {
					b(u, 0.16, v, 0.29, 0.2, 0.255, leaf());
					b(u, 0.27, v, 0.18, 0.16, 0.21, pick([0xd76432, 0xf59c3d, 0x9ac851]));
				}
			}
		}
		for (let k = -3; k <= 3; k++)
			b(a * 9.26, 0.4, 7.4 + k * 0.48, 0.13, 0.79, 0.11, oak);
		b(a * 9.26, 0.52, 7.4, 0.16, 0.1, 3.19, wood);
	}
	// Broken Lantern inn. A copper tankard hangs above the door.
	b(-8, 3.84, 3.93, 1.96, 1.25, 0.22, dark);
	b(-8, 3.84, 4.06, 1.76, 1.08, 0.08, oak);
	b(-8.08, 3.79, 4.13, 0.59, 0.63, 0.1, gold);
	b(-8.08, 4.1, 4.14, 0.67, 0.16, 0.11, 0xfff2ce);
	b(-7.68, 3.82, 4.13, 0.26, 0.39, 0.07, light);
	b(-7.68, 3.82, 4.16, 0.11, 0.2, 0.04, oak);
	for (const a of [-1, 1]) {
		b(-8 + a * 1.72, 2.63, 4.1, 0.29, 0.49, 0.31, gold);
		b(-8 + a * 1.72, 2.63, 4.13, 0.29, 0.31, 0.31, light);
	}
	scene.add(finish());
	for (const a of [-1, 1]) {
		for (let j = 0; j < 9; j++)
			for (let k = 0; k < 10; k++)
				b(a * (2.1 + k), 0.25 + j * 0.5, -9, 0.98, 0.49, 1, stone());
		for (let j = 0; j < 14; j++)
			for (let k = 0; k < 3; k++)
				b(a * (2.18 + k), 0.25 + j * 0.5, -8.65, 0.99, 0.49, 2.5, stone());
		for (let k = 0; k < 3; k++)
			b(a * (2.18 + k), 7.35, -8.65, 0.65, 0.85, 2.6, stone());
		b(a * 3.2, 5, -7.34, 1.15, 3, 0.12, 0x92304b);
		for (let j = -2; j <= 2; j++)
			b(
				a * 3.2 + j * 0.18,
				5,
				-7.24,
				0.18,
				0.94 - Math.abs(j) * 0.34,
				0.1,
				gold,
			);
		lantern(a * 2, 2.6, -7.1);
		for (const z of [-2.7, 6.8]) {
			const x = a * 3.25;
			b(x, 1.24, z, 0.21, 2.48, 0.21, wood);
			b(x - a * 0.3, 2.54, z, 0.91, 0.15, 0.18, dark);
			lantern(x - a * 0.58, 2.04, z);
		}
	}
	for (let j = 0; j < 4; j++)
		b(0, 3.95 + j * 0.45, -9, 3.6, 0.44, 1.3, stone());
	for (const a of [-1, 1])
		for (let j = 0; j < 3; j++)
			b(a * 1.58, 3.05 + j * 0.3, -9, 0.29 + j * 0.38, 0.31, 1.2, stone());
	const wall = finish();
	scene.add(wall);
	for (let j = 0; j < 12; j++)
		b(
			-4 + Math.cos(j * 0.524) * 0.94,
			0.46,
			5 + Math.sin(j * 0.524) * 0.94,
			0.49,
			0.93,
			0.48,
			stone(),
		);
	b(-4, 0.61, 5, 1.52, 0.05, 1.52, 0x379da1);
	for (const a of [-1, 1]) b(-4 + a, 1.45, 5, 0.16, 1.66, 0.19, wood);
	b(-4, 2.27, 5, 2.5, 0.2, 0.26, oak);
	b(-4, 1.8, 5, 0.06, 0.9, 0.06, 0xe6c888);
	b(-4, 1.28, 5, 0.45, 0.47, 0.45, wood);
	for (let j = 0; j < 5; j++)
		b(0, 0.2 * j + 0.17, -14.35, 1.58, 0.18, 0.89, j % 2 ? wood : oak);
	for (const x of [-0.6, 0, 0.6]) b(x, 0.56, -14.35, 0.14, 0.93, 0.94, gold);
	scene.add(finish());
	for (let j = -4; j <= 4; j++) b(j * 0.36, 1.9, -9, 0.15, 3.8, 0.19, dark);
	for (const y of [0.45, 2.2, 3.45]) b(0, y, -9, 3.4, 0.15, 0.21, oak);
	const gate = finish();
	for (let j = -4; j <= 4; j++) {
		for (let k = 0; k < 6; k++)
			b(j, k * 0.5 + 0.24, -15.5, 0.98, 0.49, 1, stone());
		for (let k = 0; k < 6; k++) b(j, 0.015, -15 + k, 0.98, 0.08, 0.98, stone());
	}
	for (const a of [-1, 1]) {
		for (let j = 0; j < 7; j++)
			b(a * 2.5, 0.25 + j * 0.5, -13, 1, 0.49, 1, stone());
		lantern(a * 2.5, 3.95, -13);
		b(a * 1.13, 0.075, -12.5, 0.1, 0.05, 5, gold);
	}
	b(0, 0.07, -12.5, 2.1, 0.05, 5, 0x812c47);
	scene.add(finish());
	scene.add(gate);
	function person(c: number, hero: boolean) {
		const g = new T.Group();
		b(0, 0.79, 0, 0.61, 0.69, 0.41, c);
		b(0, 0.84, 0.22, 0.59, 0.14, 0.07, wood);
		b(0, 0.84, 0.27, 0.16, 0.14, 0.06, gold);
		b(0, 1.43, 0, 0.84, 0.8, 0.71, c);
		b(0, 1.35, 0.36, 0.65, 0.47, 0.1, hero ? dark : 0xf1b27a);
		for (const a of [-1, 1]) {
			b(a * 0.15, 1.39, 0.425, 0.085, 0.143, 0.04, hero ? light : dark);
			b(a * 0.389, 0.91, 0, 0.19, 0.43, 0.37, c);
			b(a * 0.389, 0.66, 0, 0.18, 0.2, 0.27, wood);
		}
		b(0, 1.7, 0.36, 0.67, 0.18, 0.15, hero ? 0xe14932 : wood);
		b(0, 1.88, 0, 0.57, 0.13, 0.53, c);
		b(0, 1.12, 0.25, 0.71, 0.144, 0.19, hero ? 0xffa029 : gold);
		b(0, 0.8, -0.27, 0.76, 0.73, 0.19, c);
		if (hero) {
			// Waxed leather satchel, folded cowl, chain and chipped sword.
			for (const a of [-1, 1]) {
				b(a * 0.37, 1.39, 0.345, 0.14, 0.52, 0.22, 0x671e2f);
				b(a * 0.38, 1.13, 0.14, 0.27, 0.16, 0.51, 0x9b3d34);
				b(a * 0.38, 1.05, 0.13, 0.28, 0.06, 0.52, gold);
				b(a * 0.27, 0.49, -0.25, 0.24, 0.21, 0.19, 0x681928);
			}
			b(0, 1.78, 0, 0.71, 0.31, 0.63, c);
			b(0, 1.95, -0.12, 0.42, 0.19, 0.49, c);
			b(0, 1.96, -0.38, 0.3, 0.13, 0.23, 0x60182b);
			b(0, 0.88, -0.4, 0.52, 0.47, 0.21, oak);
			b(0, 0.98, -0.53, 0.57, 0.16, 0.08, wood);
			b(0, 0.92, -0.585, 0.09, 0.14, 0.06, gold);
			b(0, 0.9, 0.31, 0.085, 0.55, 0.053, oak, -0.74);
			b(0, 1.07, 0.38, 0.125, 0.155, 0.07, 0x96eee9);
			b(0.56, 0.88, 0, 0.11, 1, 0.13, 0xd5e9ed);
			b(0.56, 0.62, 0, 0.43, 0.09, 0.18, gold);
		}
		g.add(finish());
		for (const a of [-1, 1]) {
			b(a * 0.17, 0.31, 0, 0.225, 0.49, 0.27, dark);
			b(a * 0.17, 0.16, 0.05, 0.25, 0.24, 0.35, wood);
			g.add(finish());
		}
		if (!hero) {
			// Reuse the same accessory buffer for every regional identity.
			const gear = new T.InstancedMesh(geometry, mat, 24);
			gear.castShadow = true;
			gear.count = 0;
			g.add(gear);
		}
		scene.add(g);
		return g;
	}
	// Secret cellar hatch tucked in the alley north of the Broken Lantern Inn.
	b(-5.2, 0.08, -1.0, 1.38, 0.16, 1.24, stone());
	b(-5.2, 0.17, -1.0, 1.06, 0.09, 0.96, wood);
	for (let k = -2; k <= 2; k++)
		b(-5.2 + k * 0.2, 0.23, -1.0, 0.08, 0.06, 0.92, dark);
	b(-5.2, 0.24, -1.0, 0.24, 0.09, 0.24, gold);
	b(-5.2, 0.56, -1.55, 0.36, 0.65, 0.36, stone());
	lantern(-5.2, 0.98, -1.55);
	// Village notice board east of the main square road.
	for (const a of [-0.52, 0.52]) b(3.1 + a, 0.85, 2.2, 0.14, 1.7, 0.14, wood);
	b(3.1, 1.22, 2.2, 1.32, 0.96, 0.12, dark);
	b(3.1, 1.22, 2.25, 1.18, 0.82, 0.08, oak);
	b(2.82, 1.32, 2.31, 0.42, 0.46, 0.03, 0xffefd0);
	b(3.34, 1.15, 2.31, 0.38, 0.52, 0.03, 0xf2d49b);
	b(2.82, 1.5, 2.33, 0.07, 0.07, 0.04, 0xb83832);
	b(3.34, 1.35, 2.33, 0.07, 0.07, 0.04, gold);
	scene.add(finish());
	// Chimney smoke puffs rising above village cottages.
	const smoke = new T.Group();
	const smokeMat = new T.MeshBasicMaterial({
		color: 0xf0ebe2,
		transparent: true,
		opacity: 0.42,
	});
	const puffs: { m: T.Mesh; x: number; z: number; phase: number }[] = [];
	for (let h = 0; h < 3; h++) {
		const [hx, hz] = houses[h];
		for (let p = 0; p < 3; p++) {
			const m = new T.Mesh(geometry, smokeMat);
			m.scale.setScalar(0.24);
			smoke.add(m);
			puffs.push({ m, x: hx + 1.35, z: hz - 0.85, phase: h * 1.9 + p * 1.1 });
		}
	}
	scene.add(smoke);
	// Animated shimmer bar inside the old well.
	const wellWater = new T.Mesh(
		geometry,
		new T.MeshBasicMaterial({
			color: 0x7be3e8,
			transparent: true,
			opacity: 0.65,
		}),
	);
	wellWater.position.set(-4, 0.64, 5);
	wellWater.scale.set(0.7, 0.04, 0.2);
	scene.add(wellWater);
	batch = luminous;
	const lights = finish();
	lights.material = new T.MeshLambertMaterial({
		emissive: 0xff7d2c,
		emissiveIntensity: 0.8,
	});
	lights.castShadow = false;
	scene.add(lights);
	const hero = person(0x93273a, true);
	const npcs = places.slice(0, 2).map((p) => {
		const g = person(p.color, false);
		g.position.set(p.x, 0, p.z);
		return g;
	});
	function animate(t: number) {
		for (const p of puffs) {
			const life = (t * 0.42 + p.phase) % 1;
			p.m.position.set(
				p.x + Math.sin(t * 0.9 + p.phase) * 0.24 + life * 0.45,
				6.05 + life * 2.8,
				p.z + Math.cos(t * 0.7 + p.phase) * 0.16,
			);
			const s = 0.2 + life * 0.42;
			p.m.scale.set(s, s * 0.85, s);
		}
		wellWater.position.x = -4 + Math.sin(t * 1.4) * 0.25;
		wellWater.position.z = 5 + Math.cos(t * 1.1) * 0.25;
		wellWater.scale.x = 0.42 + Math.sin(t * 2.2) * 0.16;
	}
	return { hero, npcs, gate, wall, animate };
}

// The body and gear are resident on the two NPC rigs. A costume swap
// uploads only changed instance data, with no per-visit GPU allocations.
export function costume(group: T.Group, id: number) {
	const body = group.children[0] as T.InstancedMesh;
	const gear = group.children[3] as T.InstancedMesh;
	const cloth = places[id].color,
		brass = 0xffc353,
		ivory = 0xffebc9,
		slate = 0x433551;
	const spectral = id === 13 || id === 16 || id === 18;
	const skin = spectral
		? 0x25314c
		: [
				0xf1b27a, 0xf1b27a, 0, 0, 0xad6844, 0xebc095, 0xc8865b, 0xe6a272,
				0xb6694d, 0xdf9560, 0x9c5a3b, 0xeebb8a, 0x92b879, 0, 0xb46c4a, 0xf2c393,
				0, 0xc98d72, 0, 0xb5795f,
			][id];
	const color = new T.Color();
	for (const i of [0, 3, 6, 9, 12, 14]) body.setColorAt(i, color.setHex(cloth));
	body.setColorAt(4, color.setHex(skin));
	for (const i of [5, 8])
		body.setColorAt(i, color.setHex(spectral ? 0x80ffef : 0x261e22));
	if (body.instanceColor) body.instanceColor.needsUpdate = true;
	gear.count = 0;
	const matrix = new T.Matrix4();
	function piece(
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		c: number,
	) {
		gear.setMatrixAt(
			gear.count,
			matrix.makeScale(w, h, d).setPosition(x, y, z),
		);
		gear.setColorAt(gear.count++, color.setHex(c));
	}
	const sides = [-1, 1];
	if (id === 4 || id === 7 || id === 9) {
		piece(0, 0.8, 0.303, 0.51, 0.52, 0.07, id === 9 ? 0x6e4333 : ivory);
		for (const a of sides)
			piece(
				a * 0.33,
				1.33,
				0.37,
				0.12,
				0.59,
				0.14,
				id === 4 ? slate : 0x7c3827,
			);
	}
	if (id === 5 || id === 10) {
		piece(0, 1.87, 0, 1.19, 0.15, 1.08, cloth);
		piece(0, 2, 0, 0.71, 0.16, 0.74, brass);
		for (let k = 0; k < (id === 5 ? 4 : 1); k++)
			piece(
				k * 0.047,
				2.16 + k * 0.14,
				0,
				0.63 - k * 0.14,
				0.16,
				0.64 - k * 0.14,
				cloth,
			);
	}
	if (id === 5 || id === 6 || id === 12) {
		piece(0, 1.15, 0.395, 0.39, 0.21, 0.13, ivory);
		piece(0, 1.03, 0.391, 0.2, 0.14, 0.12, ivory);
	}
	if (id === 6 || id === 11 || id === 17) {
		for (const a of sides) {
			piece(0.15 * a, 1.39, 0.443, 0.25, 0.24, 0.038, brass);
			piece(0.15 * a, 1.39, 0.467, 0.16, 0.16, 0.036, 0x443d59);
		}
	}
	if ([8, 9, 16, 19].includes(id)) {
		for (const a of sides) piece(a * 0.423, 1.07, 0, 0.28, 0.27, 0.52, slate);
		piece(0.58, 0.91, 0, 0.105, 1.03, 0.1, 0x704631);
		piece(0.58, 1.4, 0, 0.53, 0.26, 0.24, id === 8 ? brass : 0x99b6c9);
	}
	if (id === 12 || id === 13) {
		for (const a of sides) {
			piece(a * 0.4, 1.94, 0, 0.13, 0.54, 0.12, brass);
			piece(a * 0.54, 2.05, 0, 0.24, 0.12, 0.13, brass);
			piece(a * 0.63, 2.17, 0, 0.12, 0.25, 0.12, 0x89ef95);
		}
	}
	if (id === 14) {
		piece(0.46, 0.77, 0.28, 0.36, 0.31, 0.15, ivory);
		piece(0.46, 0.77, 0.37, 0.11, 0.1, 0.06, 0xc04234);
		piece(0.29, 2, 0.03, 0.11, 0.45, 0.11, 0xf24038);
	}
	if (id === 15 || id === 18 || id === 19) {
		piece(0, 1.83, 0, 0.95, 0.17, 0.86, brass);
		for (let i = -2; i <= 2; i++)
			piece(
				0.19 * i,
				1.98 - (i % 2) ** 2 * 0.097,
				0.36,
				0.13,
				0.32,
				0.12,
				brass,
			);
		piece(0, 1.89, 0.46, 0.15, 0.17, 0.1, 0x54ffd3);
	}
	if (gear.instanceColor) gear.instanceColor.needsUpdate = true;
	gear.instanceMatrix.needsUpdate = true;
	gear.computeBoundingSphere();
}
