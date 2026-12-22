import * as T from "three";
import { voxelTexture } from "./textures.ts";

// A front-facing threshold sits at local (0,0,0). Two instance batches
// per plot, including distant spires and the self-lit tesserae in the glass.
export function estate(id: number, group: T.Group, separateCup = false): void {
	const solid: number[][] = [],
		lit: number[][] = [];
	function b(
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		c: number,
		rz = 0,
		ry = 0,
	) {
		solid.push([x, y, z, w, h, d, c, rz, ry]);
	}
	function glow(
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		c: number,
	) {
		lit.push([x, y, z, w, h, d, c, 0, 0]);
	}
	const ink = 0x201d29,
		timber = 0x523126,
		oak = 0x91542f,
		brass = 0xd89947,
		fire = 0xffad50,
		wax = 0xffde83;
	const slates = [0x292e41, 0x394054, 0x46485d, 0x38394c];
	const tile = [0x8e3927, 0xb95031, 0x763026, 0x9d432c];
	const stones = [0x636370, 0x686577, 0x736d74, 0x514e5b];
	const ivy = [0x1e3935, 0x284f3e, 0x3d6744, 0x557047];
	let seed = id * 4973;
	const rand = () => {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	};
	const pick = (a: number[]) => a[Math.floor(rand() * a.length)];
	const sides = [-1, 1];
	const tint = [
		0,
		fire,
		0x7cd7df,
		0xff7a33,
		wax,
		0x70f5bb,
		0xb7d4ff,
		0x81ebdc,
		0x98c9ff,
		fire,
		0xff9145,
	][id];
	const motifs = [
		"",
		"..##.../.####../..##.../.####../.#..#../.#..#../.####..",
		"...#.../#..#..#/#######/#..#..#/#..#..#/#######/...#...",
		".####../.#####./...##../..##.../.##..../##.....",
		"...#.../..###../.#...#./#..#..#/##.#.##/...#.../.#####.",
		"...#.../..###../..###../.#####./#######/...#.../..###..",
		".#...#./.#...#./.#...#./.#####./...#.../..###../.#####.",
		"..###../.#...#./#.#.#.#/#.....#/.#####./..#.#..",
		"...#.../#..#..#/#.###.#/#######/.#####./.#####.",
	];
	function crest(y: number, z: number) {
		b(0, y, z - 0.11, 1.37, 1.37, 0.12, brass);
		b(0, y, z - 0.06, 1.24, 1.24, 0.1, ink);
		motifs[id].split("/").forEach((line, j) => {
			for (let k = 0; k < line.length; k++)
				if (line[k] === "#")
					glow(
						(k - 3) * 0.15,
						y + (0.5 * (motifs[id].split("/").length - 1) - j) * 0.15,
						z,
						0.144,
						0.143,
						0.025,
						tint,
					);
		});
	}
	const panel: number[][] = [];
	function door() {
		b(0, 0.09, -0.57, 3, 0.17, 1.12, 0x817578);
		b(0, 1.42, -0.47, 2.4, 2.54, 0.34, ink);
		const start = solid.length;
		for (let i = -4; i <= 4; i++) {
			const h = 2.8 - 0.135 * Math.abs(i);
			b(
				0.215 * i,
				0.16 + h / 2,
				-0.25,
				0.2,
				h,
				0.14,
				i % 2 ? timber : 0x69402e,
			);
		}
		panel.push(...solid.splice(start));
		for (const a of sides) {
			for (let j = 0; j < 7; j++)
				b(1.19 * a, j * 0.39 + 0.22, -0.35, 0.37, 0.375, 0.61, pick(stones));
			for (let j = 0; j < 4; j++)
				b(
					a * (0.99 - j * 0.265),
					2.78 + 0.19 * j,
					-0.36,
					0.33,
					0.43,
					0.56,
					pick(stones),
					-0.55 * a,
				);
			const fittings = solid.length;
			for (const y of [0.54, 1.93]) {
				b(0.6 * a, y, -0.155, 0.81, 0.115, 0.08, ink);
				b(0.3 * a, y, -0.095, 0.075, 0.075, 0.05, brass);
			}
			b(0.19 * a, 1.19, -0.14, 0.1, 0.26, 0.11, brass);
			panel.push(...solid.splice(fittings));
		}
		glow(0, 1.36, -0.155, 0.048, 2.41, 0.03, fire);
		b(0, 3.42, -0.31, 0.28, 0.54, 0.51, brass);
	}
	function lancet(x: number, y: number, z: number, h = 1.6) {
		b(x, y, z - 0.08, 1.1, h, 0.18, ink);
		for (const a of sides)
			for (let i = 0; i < 4; i++)
				glow(
					x + a * 0.205,
					y + (i - 1.5) * h * 0.224,
					z + 0.025,
					0.335,
					0.188 * h,
					0.038,
					(i === 0 || i === 3) && id === 2 ? 0xd85e60 : i === 1 ? wax : tint,
				);
		for (let i = 0; i < 3; i++) {
			b(x, y + h * 0.5 + i * 0.16, z - 0.056, 0.98 - i * 0.26, 0.17, 0.15, ink);
			glow(
				x,
				y + h * 0.5 + i * 0.16,
				z + 0.032,
				0.71 - i * 0.26,
				0.12,
				0.03,
				tint,
			);
		}
		b(x, y - h * 0.5, z, 1.29, 0.15, 0.32, 0x958077);
	}
	function tower(x: number, z: number, h: number, w: number, spire: boolean) {
		const n = Math.floor(h / 0.48);
		b(x, h / 2, z, w - 0.08, h, w - 0.08, 0x484551);
		for (let i = 0; i < n; i++) {
			for (let j = 0; j < 3; j++) {
				const u = (w * (j - 1)) / 3;
				b(
					x + u,
					((i + 0.5) * h) / n,
					z + w * 0.5 - 0.065,
					w / 3 - 0.018,
					h / n - 0.025,
					0.13,
					pick(stones),
				);
				b(
					x + Math.sign(x) * (w * 0.5 - 0.065),
					((i + 0.5) * h) / n,
					z + u,
					0.13,
					h / n - 0.025,
					w / 3 - 0.018,
					pick(stones),
				);
			}
		}
		for (const y of [0.44, h * 0.58, h - 0.3, h])
			b(x, y, z, w + 0.24, 0.18, w + 0.24, 0x90848a);
		lancet(x, h - 1.79, z + w * 0.5 + 0.09);
		b(x, h + 0.24, z, w + 0.36, 0.28, w + 0.36, ink);
		if (spire) {
			for (let i = 0; i < 12; i++) {
				const size = (w + 0.47) * (1 - i / 12);
				b(x, h + 0.47 + i * 0.33, z, size, 0.39, size, pick(slates));
			}
			b(x, h + 4.7, z, 0.095, 1.14, 0.095, brass);
			glow(x, h + 5.26, z, 0.2, 0.23, 0.2, wax);
			for (let j = 0; j < 7; j++)
				b(
					x - Math.sign(x) * (0.11 + j * 0.19),
					h + 4.89 + Math.sin(j * 0.8) * 0.09,
					z,
					0.2,
					0.57 - j * 0.05,
					0.085,
					j === 0 ? brass : 0x882738,
				);
		} else
			for (const a of sides)
				for (const d of sides)
					b(
						x + a * w * 0.38,
						h + 0.62,
						z + d * w * 0.38,
						0.62,
						0.82,
						0.62,
						pick(stones),
					);
	}
	function roof(
		x: number,
		z: number,
		w: number,
		d: number,
		y: number,
		h: number,
		red: boolean,
		ruined = false,
	) {
		const rows = Math.ceil(h / 0.29);
		const count = Math.ceil(d / 0.57);
		for (const a of sides) {
			for (let j = 0; j < rows; j++) {
				const f = j / rows;
				if (ruined && a === 1 && f > 0.26) continue;
				b(
					x + (a * w * (1 - f)) / 2,
					y + h * f,
					z,
					w * (1 - f),
					0.31,
					d - 0.6,
					timber,
				);
				for (let k = 0; k < count; k++) {
					if (ruined && rand() < 0.21) continue;
					b(
						x + a * (w + 0.17) * (1 - f),
						y + h * f + 0.18,
						z + d * ((k + 0.5) / count - 0.5),
						w / rows + 0.32,
						0.315,
						d / count - 0.012,
						pick(red ? tile : slates),
					);
				}
				if (!ruined)
					b(
						x + a * w * (1 - f),
						y + h * f + 0.07,
						z + d * 0.5 - 0.04,
						w / rows + 0.28,
						0.26,
						0.12,
						oak,
					);
			}
		}
		b(x, y + h + 0.12, z, 0.4, 0.31, d + 0.04, ink);
	}
	function arch(h: number) {
		for (const a of sides) {
			for (let j = 0; j < 10; j++)
				b(
					a * (4.52 - 0.405 * j),
					h + j * 0.06,
					-1.45,
					0.46,
					0.15,
					1.86,
					pick(stones),
				);
			b(a * 2.98, h / 2, -3.59, 3.15, h, 3.82, 0x484456);
		}
		b(0, h / 2, -2.15, 4.48, h, 2.85, 0x4c4150);
		door();
	}
	function hearth(x: number, z: number) {
		for (let i = 0; i < 12; i++) {
			const u = (i * Math.PI) / 6;
			b(
				x + Math.sin(u) * 0.78,
				0.16,
				z + Math.cos(u) * 0.78,
				0.37,
				0.31,
				0.4,
				pick(stones),
				0,
				u,
			);
		}
		for (let i = 0; i < 6; i++)
			b(x, 0.32, z, 1.22, 0.16, 0.18, timber, 0, i * 0.51);
		for (let i = -2; i <= 2; i++) {
			const h = 0.85 - Math.abs(i) * 0.24 + rand() * 0.33;
			if (id === 9 && separateCup) continue; // v2 camp owns the animated fire.
			glow(x + i * 0.18, 0.42 + h / 2, z, 0.18, h, 0.36, 0xff6729);
			glow(x + i * 0.14, 0.4 + h * 0.3, z + 0.17, 0.17, h * 0.56, 0.15, wax);
		}
	}
	function rubble(count: number) {
		for (let i = 0; i < count; i++) {
			const x = rand() * 9 - 4.5,
				z = -rand() * 5.98 - 0.51;
			if (Math.abs(x) < 1.5 && z > -3) continue;
			b(
				x,
				0.13,
				z,
				0.28 + rand() * 0.46,
				0.13 + rand() * 0.4,
				0.33,
				pick(stones),
				rand() * 0.2,
				rand() * 3,
			);
		}
	}
	if (id === 9) {
		hearth(0, -1.54);
		for (const x of separateCup ? [-1.1] : [-1.1, 1.1]) {
			b(x, 0.18, -0.72, 0.28, 0.34, 0.28, 0x9a6037);
			b(x, 0.35, -0.72, 0.3, 0.05, 0.3, 0xefbe88);
			b(x, 0.385, -0.72, 0.18, 0.03, 0.18, 0x3e211e);
			b(x + 0.19, 0.22, -0.72, 0.1, 0.16, 0.08, 0xe3ae67);
		}
		for (let i = 0; i < 12; i++) {
			const a = i * 0.273;
			const x = 4 * Math.cos(a),
				z = -2.38 - 3.5 * Math.sin(a);
			for (let j = 0; j < 1 + Math.floor(rand() * 4); j++)
				b(x, 0.27 + j * 0.51, z, 0.94, 0.49, 0.75, pick(stones), 0, a);
		}
		for (const a of sides) {
			b(-2.6 + a * 0.63, 1.19, -3.56, 0.19, 2.65, 3.27, 0x603736, a * 0.54);
			b(-2.6 + a * 0.64, 1.17, -1.87, 0.15, 2.74, 0.15, timber, a * 0.54);
		}
		b(-2.59, 2.34, -3.49, 0.18, 0.2, 3.74, oak);
		for (let j = 0; j < 4; j++)
			b(2.44, 0.12 + j * 0.22, -3, 0.94, 0.2, 0.8, j === 3 ? brass : timber);
		rubble(34);
	} else if (id === 5) {
		for (const a of sides) {
			for (let i = 0; i < 12; i++) {
				const x = a * (2.24 + 0.55 * Math.sin(i * 0.34));
				b(
					x,
					0.42 + i * 0.76,
					-2.95,
					1.6,
					0.87,
					1.77,
					i % 2 ? timber : 0x472d29,
				);
				if (i > 5)
					for (let k = 0; k < 7; k++)
						b(
							x + rand() * 2.8 - 1.4,
							i * 0.77 + rand(),
							-2 - rand() * 3.66,
							1 + rand() * 0.94,
							0.85 + rand(),
							1.8,
							pick(ivy),
						);
			}
			for (let j = 0; j < 4; j++)
				b(
					a * (1.73 + j * 0.53),
					0.4,
					-1.27,
					0.51,
					1.8,
					0.55,
					timber,
					-a * 0.75,
				);
		}
		for (let i = 0; i < 15; i++) {
			const u = (i * Math.PI) / 14,
				x = 2 * Math.cos(u),
				y = 0.05 + 3.48 * Math.sin(u);
			b(x, y, -1.21, 0.83, 0.89, 0.85, pick(stones));
			glow(x, y, -0.765, 0.12, 0.22, 0.07, tint);
		}
		crest(4.13, -0.89);
	} else if (id === 7) {
		rubble(83);
		for (const a of sides) {
			for (let i = 0; i < 10; i++)
				b(
					a * (1.38 + 0.36 * i),
					0.48,
					-3.48,
					0.38,
					rand() * 1.39 + 1,
					5.88,
					pick(stones),
				);
			for (let i = 0; i < 5; i++)
				b(a * 3, 0.72 + i * 0.55, -1, 0.87, 0.53, 0.88, pick(stones));
			glow(a * 3, 3.71, -1, 0.46, 0.75, 0.46, tint);
		}
		b(0, 1.45, -4, 4.5, 3, 4, ink);
		for (let i = 0; i < 6; i++)
			b(0, 0.18 + i * 0.255, -0.4 - i * 0.48, 3.39, 0.33, 0.64, pick(stones));
		for (let j = 0; j < 7; j++)
			b((j - 3) * 0.45, 2.62, -1.97, 0.14, 2.4, 0.12, ink);
		b(0, 3.72, -2.86, 5, 0.55, 2.33, 0x6f716e);
		crest(3.85, -1.4);
	} else if (id === 8 || id === 6 || id === 2) {
		const high = id === 8,
			archive = id === 2;
		arch(high ? 7 : 5);
		if (high) tower(0.05, -5.44, 11.63, 2.47, true);
		for (const a of sides) {
			tower(
				a * 3.25,
				-2.68,
				high ? 8.42 : archive ? 6.14 : 7.4,
				2.67,
				high || archive,
			);
			lancet(a * 3.25, 2, -1.24);
			for (let j = 0; j < 6; j++) {
				b(
					a * 3.25,
					4.6 - j * 0.27,
					-1.17,
					1.23 - j * 0.105,
					0.27,
					0.11,
					a < 0 ? 0x9f3447 : 0x204763,
				);
				glow(
					a * 3.25,
					4.35 - j * 0.17,
					-1.1,
					0.31 - Math.abs(j - 2) * 0.08,
					0.16,
					0.06,
					wax,
				);
			}
		}
		if (archive) roof(0, -3.57, 2.49, 5.76, 5.13, 2.86, false);
		if (high) for (let i = -1; i <= 1; i++) lancet(i * 1.32, 5.79, -0.64, 1.79);
		crest(4.08, -0.46);
	} else {
		const market = id === 4,
			forge = id === 3,
			ruined = id === 10;
		const h = market ? 3.41 : 4.41;
		b(
			0,
			h / 2,
			-3.58,
			7.84,
			h,
			5.83,
			ruined ? 0x514341 : forge ? 0x7b6c67 : 0xc0875d,
		);
		for (let i = -3; i <= 3; i++)
			for (let j = 0; j < 2; j++)
				b(i * 1.13, 0.22 + j * 0.43, -0.58, 1.11, 0.41, 0.24, pick(stones));
		for (const x of [-3.92, -1.47, 1.47, 3.92])
			b(x, h / 2, -3.51, 0.19, h, 5.99, timber);
		for (const y of [0.86, 3.29, h]) b(0, y, -3.58, 8.15, 0.18, 6.07, ink);
		// Street-facing side and rear elevations are visible from eye level.
		for (const a of sides) {
			if (!ruined) {
				for (const z of [-2.05, -5.04]) {
					b(a * 3.97, 2.02, z, 0.18, 1.65, 1.18, ink);
					for (const col of sides) {
						for (let row = 0; row < 3; row++) {
							glow(a * 4.075, 1.56 + 0.46 * row, z + col * 0.24, 0.04, 0.39, 0.4,
								forge ? 0xffab52 : row === 1 ? 0xffd178 : 0xd89758);
						}
						b(a * 4.025, 2.02, z + col * 0.79, 0.1, 1.54, 0.32, timber);
					}
					b(a * 4.04, 1.16, z, 0.44, 0.14, 1.5, oak);
					b(a * 4.04, 2.87, z, 0.24, 0.14, 1.4, oak);
				}
				b(a * 3.98, h / 2, -3.53, 0.16, h, 0.22, timber);
				b(a * 2.2, 2, -6.52, 1.17, 1.54, 0.2, ink);
				for (const col of sides) {
					for (const row of sides)
						glow(a * 2.2 + col * 0.23, 2 + row * 0.32, -6.64, 0.38, 0.57, 0.05, wax);
				}
				b(a * 2.2, 1.2, -6.55, 1.42, 0.16, 0.42, oak);
			}
			for (let i = 0; i < 6; i++) {
				b(a * 3.97, 0.37, -1.1 - i * 0.97, 0.32, 0.72, 0.95, stones[i % stones.length]);
			}
			b(a * 2.71, 2.02, -0.49, 2.3, 2.34, 0.16, timber);
			if (ruined)
				for (let j = 0; j < 3; j++)
					b(
						a * 2.71,
						1.53 + j * 0.58,
						-0.37,
						2.21,
						0.23,
						0.09,
						0x48332d,
						0.24 * a,
					);
			else lancet(a * 2.71, 1.94, -0.34);
			if (forge || a === 1) {
				for (let j = 0; j < (forge ? 14 : 12); j++)
					b(a * 2.84, 0.28 + 0.54 * j, -4.5, 1.23, 0.52, 1.18, pick(stones));
				b(a * 2.84, forge ? 7.65 : 6.57, -4.5, 1.45, 0.25, 1.44, ink);
			}
		}
		if (ruined) rubble(82);
		else {
			door();
			crest(market ? 4.56 : 3.96, -0.2);
		}
		roof(
			0,
			-3.5,
			4.19,
			6.54,
			h,
			market ? 1.9 : 3.24,
			!forge && !ruined,
			ruined,
		);
		if (market)
			for (let i = -6; i <= 6; i++) {
				b(i * 0.65, 3.51, -1.52, 0.64, 0.23, 2.89, i % 2 ? 0x8b2f3a : 0xe9bf80);
				b(i * 0.65, 3.24, -0.14, 0.64, 0.47, 0.21, i % 2 ? 0x8b2f3a : 0xe9bf80);
			}
	}
	for (const [batch, light] of [
		[panel, false],
		[solid, false],
		[lit, true],
	] as const) {
		if (!batch.length) continue;
		const mesh = new T.InstancedMesh(
			new T.BoxGeometry(),
			light
				? new T.MeshBasicMaterial()
				: new T.MeshLambertMaterial({ map: voxelTexture() }),
			batch.length,
		);
		batch.forEach(([x, y, z, w, h, d, color, rz, ry], j) => {
			mesh.setMatrixAt(
				j,
				new T.Matrix4()
					.makeRotationFromEuler(new T.Euler(0, ry, rz))
					.scale(new T.Vector3(w, h, d))
					.setPosition(x, y, z),
			);
			mesh.setColorAt(j, new T.Color(color));
		});
		mesh.castShadow = mesh.receiveShadow = !light;
		if (batch === panel) {
			const pivot = new T.Group();
			pivot.name = "doorHinge";
			pivot.position.set(-0.98, 0, -0.25);
			mesh.position.copy(pivot.position).negate();
			pivot.add(mesh);
			group.add(pivot);
		} else group.add(mesh);
	}
}
