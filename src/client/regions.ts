import * as T from "three";
import { voxelTexture } from "./textures.ts";

// A region uses one mesh per independently moving assembly. Coordinates are in
// local plaza space, with the south edge cut away like a theatre set.
export function regionScene(id: number, scene: T.Scene) {
	const tavern = id === 1,
		library = id === 2,
		forge = id === 3,
		market = id === 4,
		forest = id === 5,
		twins = id === 6,
		tomb = id === 7,
		court = id === 8;
	const outside = market || forest || twins;
	const dark = 0x241d32,
		oak = 0x713e2b,
		chestnut = 0xad6539,
		gold = 0xecad45,
		pearl = 0xffefc4;
	const accent = [
		0, 0xff9c41, 0x6ddcf7, 0xff6932, 0xffd761, 0x71ffcd, 0xe0ceff, 0x97f1d8,
		0xffdb78,
	][id];
	const fabric = [
		0, 0x90362b, 0x2f4487, 0x792330, 0x0f7a70, 0x235e51, 0x64478b, 0x443776,
		0x7c2748,
	][id];
	const floor = [
		0, 0xa55d36, 0x987358, 0x67535a, 0xdfa065, 0x67925a, 0xab9aa4, 0x50566d,
		0xd6c5ad,
	][id];
	let seed = id * 193;
	function r() {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	}
	const choose = (a: number[]) => a[Math.floor(r() * a.length)];
	const shade = (c: number) =>
		new T.Color(c).multiplyScalar(0.73 + r() * 0.45).getHex();
	const geom = new T.BoxGeometry(),
		lit = new T.MeshLambertMaterial({ map: voxelTexture() }),
		glow = new T.MeshBasicMaterial();
	const batch: number[][] = [];
	let side = 0;
	function box(
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		d: number,
		c: number,
	) {
		batch.push(side ? [side * -z, y, x, d, h, w, c] : [x, y, z, w, h, d, c]);
	}
	function finish(emissive = false) {
		const mesh = new T.InstancedMesh(geom, emissive ? glow : lit, batch.length);
		const m = new T.Matrix4(),
			color = new T.Color();
		batch.forEach(([x, y, z, w, h, d, c], i) => {
			mesh.setMatrixAt(i, m.makeScale(w, h, d).setPosition(x, y, z));
			mesh.setColorAt(i, color.setHex(c));
		});
		batch.length = 0;
		mesh.castShadow = mesh.receiveShadow = !emissive;
		scene.add(mesh);
		return mesh;
	}
	const lamp = (
		x: number,
		y: number,
		z: number,
		color: number,
		power: number,
	) => {
		const l = new T.PointLight(color, power, 6);
		l.position.set(x, y, z);
		scene.add(l);
		return l;
	};
	const signs = [-1, 1];
	function column(x: number, z: number, h: number, c: number) {
		box(x, h / 2, z, 0.72, h, 0.72, c);
		for (const y of [0.18, h - 0.18]) {
			box(x, y, z, 1.05, 0.33, 1.05, dark);
			box(x, y + 0.15, z, 0.91, 0.09, 0.91, gold);
		}
		for (const a of signs)
			box(x + a * 0.25, h / 2, z + 0.37, 0.08, h - 0.7, 0.05, gold);
	}
	function wheel(
		x: number,
		y: number,
		z: number,
		radius: number,
		color: number,
		n = 32,
	) {
		const sz = (radius * 6.5) / n;
		for (let i = 0; i < n; i++) {
			const rad = (i * Math.PI * 2) / n;
			box(
				x + radius * Math.cos(rad),
				y,
				z + radius * Math.sin(rad),
				sz,
				0.048,
				sz,
				color,
			);
		}
	}
	box(0, -0.66, 0, 11.4, 1.23, 11.4, dark);
	const stride = tavern ? 2 : 1;
	for (let i = 0; i < 12 / stride; i++)
		for (let j = 0; j < 12; j++) {
			const x = (i + 0.5) * stride - 6,
				z = j - 5.5;
			box(x, -0.066, z, stride - 0.014, 0.13, 0.988, shade(floor));
			if (forest || market) {
				for (let u = 0; u < 6; u++)
					box(
						x + r() - 0.5,
						0.003,
						z + r() - 0.5,
						0.08 + r() * 0.21,
						0.009,
						0.09,
						shade(floor),
					);
			} else if (tavern) {
				box(x - 0.86, 0.004, z + 0.33, 0.066, 0.01, 0.066, dark);
				box(x + 0.86, 0.004, z - 0.33, 0.066, 0.01, 0.066, dark);
				box(x, 0.004, z + r() * 0.5, 0.4 + r(), 0.009, 0.025, shade(oak));
			}
		}
	if (!outside) {
		box(0, -1.18, 0, 55, 0.3, 55, dark);
		if (tavern || library || court) {
			box(0, 0.012, 0, 4.75, 0.028, 11.8, fabric);
			for (const a of signs) {
				box(a * 2.15, 0.028, 0, 0.08, 0.02, 11.8, gold);
				for (let i = -19; i <= 19; i++)
					box(
						a * (1.94 + 0.1 * (i % 2)),
						0.028,
						i * 0.3,
						0.13,
						0.02,
						0.13,
						gold,
					);
			}
			for (let i = -10; i <= 10; i++)
				for (const a of signs)
					box(
						(10 - Math.abs(i)) * 0.18 * a,
						0.033,
						i * 0.22,
						0.25,
						0.021,
						0.25,
						gold,
					);
		}
		if (tomb || forge) {
			wheel(0, 0.032, 0, 3.78, dark, 80);
			wheel(0, 0.033, 0, 3.55, accent, 80);
			for (let k = 0; k < 16; k++) {
				const a = (k * Math.PI) / 8;
				box(
					3.76 * Math.cos(a),
					0.052,
					3.76 * Math.sin(a),
					0.18,
					0.042,
					0.18,
					gold,
				);
			}
		}
	}
	// Keep the center of the threshold flat so the hero stays visible.
	wheel(0, 0.063, 5, 1.18, dark);
	wheel(0, 0.079, 5, 0.98, accent);
	wheel(0, 0.068, 5, 0.67, gold, 24);
	for (const a of signs) {
		column(a * 1.44, 5.45, 1.14, fabric);
		box(a * 1.44, 1.34, 5.45, 0.34, 0.39, 0.34, accent);
		for (let k = 0; k < 4; k++)
			box(
				a * (0.1 + k * 0.13),
				0.084,
				5.42 - k * 0.12,
				0.14,
				0.044,
				0.14,
				pearl,
			);
	}
	column(-4, -3, 1.25, fabric);
	for (const a of signs) {
		box(-4 + 0.25 * a, 1.32, -3, 0.45, 0.1, 0.7, pearl);
		for (let k = -2; k <= 2; k++)
			box(
				-4 + 0.25 * a,
				1.375,
				-3 + k * 0.112,
				0.18 + r() * 0.19,
				0.015,
				0.033,
				oak,
			);
	}
	function bookcase(x: number) {
		box(x, 2, -6.57, 3.8, 4, 0.7, oak);
		for (let k = 0; k <= 5; k++) {
			box(x, k * 0.77 + 0.11, -6.1, 3.77, 0.14, 0.69, chestnut);
			if (k === 5) continue;
			for (let j = -8; j <= 8; j++) {
				const h = 0.31 + r() * 0.31;
				const c = choose([
					0x976649, 0x9d3349, 0x24435e, 0x257571, 0x4e3557, 0x57774a,
				]);
				box(x + j * 0.2, k * 0.77 + 0.18 + h / 2, -6.04, 0.19, h, 0.4, c);
				box(x + j * 0.2, k * 0.77 + 0.29, -5.834, 0.18, 0.043, 0.025, gold);
			}
		}
	}
	function bottle(x: number, y: number, z: number) {
		const c = choose([0x38b68a, 0xac3854, 0xe3a248, 0x5653a9]);
		box(x, y + 0.16, z, 0.22, 0.32, 0.22, c);
		box(x, y + 0.39, z, 0.12, 0.17, 0.12, c);
		box(x, y + 0.48, z, 0.13, 0.07, 0.13, oak);
		box(x, y + 0.18, z + 0.11, 0.2, 0.11, 0.02, pearl);
	}
	function stall(x: number, c: number) {
		for (const a of signs) box(x + 1.54 * a, 1.5, -6.38, 0.15, 3, 0.16, oak);
		for (let i = -4; i <= 4; i++) {
			const u = x + i * 0.39,
				cloth = i % 2 === 0 ? c : pearl;
			box(u, 0.55, -6.28, 0.375, 1, 0.86, shade(chestnut));
			for (let j = 0; j < 6; j++)
				box(u, 3.47 - j * 0.145, -7.64 + j * 0.39, 0.388, 0.193, 0.43, cloth);
			box(u, 2.56, -5.68, 0.38, 0.34, 0.12, cloth);
			box(u, 2.36, -5.68, 0.23, 0.1, 0.12, cloth);
			const fruit = i < -1 ? 0xe55934 : i < 2 ? 0xc2d550 : 0xe39123;
			for (let k = 0; k < 3; k++)
				box(
					u,
					1.26 + r() * 0.09,
					-6.56 + k * 0.33,
					0.32,
					0.31,
					0.32,
					shade(fruit),
				);
		}
		box(x, 1.07, -6.29, 3.68, 0.12, 1.08, oak);
	}
	function curtain(x: number, c: number) {
		box(x, 3.22, -5.9, 1.68, 3.53, 0.17, c);
		for (let i = -4; i <= 4; i++) {
			const h = 0.97 - 0.2 * Math.abs(i);
			box(x + 0.17 * i, 1.48 - h / 2, -5.9, 0.17, h, 0.17, c);
			box(x + 0.17 * i, 1.5 - h, -5.9, 0.17, 0.09, 0.18, gold);
			box(x + 0.17 * i, 3.21, -5.79, 0.17, h * 1.74, 0.07, gold);
		}
		box(x, 4.96, -5.91, 2, 0.14, 0.23, gold);
	}
	// Build each perimeter independently so it can disappear when the camera orbits.
	const walls: T.InstancedMesh[] = [];
	for (side of [0, -1, 1]) {
		if (!outside) {
			const stone = tavern
				? 0xe2b774
				: library
					? 0x5c5570
					: forge
						? 0x584047
						: tomb
							? 0x434359
							: 0xa9a5ae;
			box(0, 2.51, -6.96, 13, 5.1, 0.62, dark);
			for (let i = -6; i <= 6; i++)
				for (let j = 0; j < 10; j++)
					box(
						i + (j % 2) * 0.5,
						0.25 + j * 0.5,
						-6.64,
						0.98,
						0.48,
						0.36,
						shade(stone),
					);
			for (let i = -6; i <= 6; i += 4)
				column(i, -6.1, 5, tavern || library ? oak : shade(stone));
			box(0, 5.07, -6.24, 13, 0.25, 0.91, tavern ? chestnut : dark);
			if (library) {
				for (const x of [-4, 0, 4]) bookcase(x);
				for (const a of signs)
					box(-3 + a * 0.43, 1.65, -5.64, 0.1, 3.32, 0.09, gold);
				for (let k = 0; k < 9; k++)
					box(-3, 0.25 + 0.38 * k, -5.65, 0.86, 0.09, 0.12, chestnut);
			}
			if (tavern) {
				for (const x of [-4, 4]) {
					for (let k = 0; k < 3; k++) {
						box(x, 1.2 + k, -6.1, 3.45, 0.14, 0.55, oak);
						for (let j = 0; j < 8; j++)
							bottle(x - 1.34 + j * 0.38, 1.28 + k, -6.1);
					}
					box(x, 0.59, -5.78, 3.41, 1.18, 0.77, oak);
					box(x, 1.21, -5.76, 3.5, 0.12, 0.93, chestnut);
				}
				if (side === 0) {
					box(0, 1.3, -6.19, 3.48, 2.6, 0.68, 0x8a5442);
					box(0, 0.97, -5.77, 2.53, 1.97, 0.3, dark);
					box(0, 2.65, -6.1, 3.78, 0.22, 1.1, oak);
					for (let j = 0; j < 4; j++)
						box(
							0,
							2.89 + j * 0.55,
							-6.2,
							2.9 - j * 0.41,
							0.56,
							0.59,
							shade(0x855040),
						);
				} else curtain(0, fabric);
			}
			if (forge) {
				for (let i = -4; i <= 4; i += 4) {
					box(i, 1.42, -6.18, 2.7, 2.84, 0.62, dark);
					for (let j = -3; j <= 3; j++) {
						box(
							i + 0.35 * j,
							0.93,
							-5.84,
							0.28,
							1.81,
							0.27,
							j % 2 === 0 ? 0xff9721 : 0x932f20,
						);
						box(i + 0.35 * j, 1.91, -6, 0.31, 0.11, 0.62, gold);
					}
					for (let k = 0; k < 4; k++)
						box(
							i,
							3 + k * 0.46,
							-6.19,
							2.31 - 0.38 * k,
							0.45,
							0.72,
							shade(chestnut),
						);
				}
			}
			if (court || tomb) {
				for (let i = -4; i <= 4; i += 4) {
					if (court && i !== 0) curtain(i, fabric);
					else {
						for (let j = -5; j <= 5; j++) {
							const h = 4 - Math.abs(j) * 0.22;
							box(i + 0.24 * j, h / 2, -6.13, 0.25, h, 0.27, dark);
							box(
								i + 0.24 * j,
								h,
								-6.08,
								0.26,
								0.24,
								0.47,
								tomb ? 0x7b7789 : gold,
							);
							if (court)
								box(
									i + 0.24 * j,
									h / 2 + 0.2,
									-5.94,
									0.19,
									h - 0.65,
									0.1,
									Math.abs(j) % 2 === 0 ? 0x64ccde : 0x5c599e,
								);
						}
						if (tomb) {
							box(i, 0.54, -5.92, 2.29, 1.05, 0.98, 0x797b8d);
							box(i, 1.11, -5.92, 2.49, 0.22, 1.18, 0x9a9aa4);
							box(i, 0.6, -5.4, 0.31, 0.79, 0.09, gold);
							box(i, 0.6, -5.38, 0.81, 0.22, 0.09, gold);
						}
					}
				}
			}
		}
		if (market)
			for (const x of [-4, 0, 4])
				stall(x, choose([0xb82c42, 0x168078, 0x3c5492]));
		if (twins) {
			for (const a of signs) {
				const x = a * 3.6,
					c = a > 0 ? 0xad3142 : 0x345b98;
				for (let k = 0; k < 4; k++)
					box(
						x,
						0.1 + k * 0.12,
						-6.8,
						3.46 - k * 0.41,
						0.16,
						2.1 - k * 0.24,
						shade(floor),
					);
				for (let j = 0; j < 6; j++)
					box(x, 0.29 + j * 0.56, -7.13, 2.49, 0.54, 1.84, shade(0x9e9397));
				curtain(x, c);
				for (let j = 0; j < 7; j++)
					box(
						x,
						3.6 + j * 0.39,
						-7.13,
						3.2 - j * 0.42,
						0.41,
						3.2 - j * 0.42,
						shade(c),
					);
			}
		}
		if (forest) {
			for (let j = -5; j <= 5; j++) {
				const x = j * 1.72 + r() * 0.63,
					z = -7.35 - r() * 2,
					h = 2 + r() * 3.3;
				box(x, h / 2, z, 0.69, h, 0.69, oak);
				for (let i = 0; i < 6; i++) {
					const c = shade(choose([0x297a68, 0x174b51, 0x479856, 0x6f9d54]));
					box(
						x + r() - 0.5,
						h + i * 0.41,
						z,
						3.65 - i * 0.48,
						0.87,
						3.36 - i * 0.42,
						c,
					);
				}
				for (let i = 0; i < 5; i++) {
					const u = x + r() * 1.75 - 0.875;
					box(u, 0.28, -5.96, 0.75, 0.55, 0.7, shade(0x37864c));
					box(
						u,
						0.61,
						-5.96,
						0.18,
						0.18,
						0.18,
						choose([accent, 0xe585a4, gold]),
					);
				}
			}
		}
		walls.push(finish());
	}
	side = 0;
	if (forest) {
		for (let j = -11; j <= 11; j++) {
			const mid = 1.12 * Math.sin(j * 0.34);
			for (let i = -11; i <= 11; i++) {
				const x = i * 0.48,
					z = j * 0.48;
				if (Math.abs(x - mid) < 0.75 + r() * 0.35) {
					box(x, 0.011, z, 0.479, 0.025, 0.479, shade(0xbda16a));
				} else {
					if (r() < 0.42) continue;
					box(x, 0.06, z, 0.06, 0.13, 0.065, shade(0x3e704d));
					box(x + 0.06, 0.047, z, 0.06, 0.1, 0.065, shade(0xa4c453));
					if (r() < 0.15)
						box(
							x,
							0.157,
							z,
							0.085,
							0.082,
							0.085,
							choose([0xfab550, 0xffc19e, 0xb7e7ce]),
						);
				}
			}
		}
	}
	if (twins) {
		for (const a of signs) {
			const c = a > 0 ? 0xad3142 : 0x345b98;
			box(a * 0.71, 0.021, 0, 1.38, 0.029, 11.8, c);
			box(a * 1.37, 0.04, 0, 0.1, 0.03, 11.8, gold);
			for (let j = -8; j <= 8; j++)
				box(a * 1.1, 0.04, j * 0.68, 0.16, 0.03, 0.16, pearl);
		}
	}
	if (market || tavern) {
		for (const a of signs)
			for (let i = 0; i < 3; i++) {
				const x = a * (3.31 + i * 0.92),
					z = 5.6;
				for (let k = -2; k <= 2; k++)
					box(x + k * 0.161, 0.45, z, 0.15, 0.85, 0.83, shade(chestnut));
				for (const y of [0.17, 0.71]) box(x, y, z, 0.85, 0.1, 0.9, oak);
				box(x, 0.89, z, 0.83, 0.06, 0.83, dark);
				for (let j = -1; j <= 1; j++)
					for (let k = -1; k <= 1; k++)
						box(
							x + j * 0.24,
							0.95 + r() * 0.12,
							z + k * 0.24,
							0.22,
							0.21,
							0.22,
							shade(a > 0 ? 0xf2a134 : 0xce2c33),
						);
			}
	}
	if (batch.length) finish();
	// Surround the open plaza with a tidal moat.
	if (outside) {
		for (let i = 0; i < 320; i++) {
			const x = r() * 36 - 18,
				z = r() * 34 - 17;
			if (Math.max(Math.abs(x), Math.abs(z)) < 6.5) continue;
			box(
				x,
				-0.62,
				z,
				0.34 + r(),
				0.05,
				0.09,
				choose([0x44baba, 0x92e3e0, 0x206e81]),
			);
		}
	} else {
		for (let i = -6; i <= 6; i++)
			box(i, 0.17, 6, 0.98, 0.34, 0.32, shade(floor));
	}
	const ripple = finish(true);
	if (outside) {
		box(0, -0.94, 0, 64, 0.44, 64, forest ? 0x205f6e : 0x297a9b);
		for (const a of signs) {
			for (let j = 0; j < 7; j++)
				box(a * (1.51 + j * 0.68), 0.22, 6, 0.63, 0.48, 0.32, oak);
			if (a === 1)
				for (let k = 0; k < 13; k++)
					box(0, -0.08, 6.3 + k * 0.54, 2.61, 0.14, 0.5, shade(chestnut));
		}
		finish();
	}
	// Suspended lore crystal and the returning-way glyph.
	for (let i = -3; i <= 3; i++) {
		const w = 0.46 - 0.117 * Math.abs(i);
		box(0, 0.129 * i, 0, w, 0.135, w, i > 1 ? pearl : accent);
	}
	const crystal = finish(true);
	wheel(0, 0, 0, 0.43, pearl, 12);
	const sigil = finish(true);
	const fire = tavern || forge;
	const radiance = lamp(0, 1.73, -4.9, accent, 6);
	lamp(-4, 2.23, -3, accent, 3);
	lamp(0, 1.31, 5, accent, 3);
	if (fire) {
		for (const x of forge ? [-4, 0, 4] : [0])
			for (let j = -5; j <= 5; j++) {
				const h = 0.55 + r() * 0.73;
				for (let i = 0; i < 3; i++)
					box(
						x + j * 0.176,
						h * (0.5 - i * 0.11),
						-0.104 * i,
						0.17,
						h * (1 - 0.22 * i),
						0.14,
						[0xee4522, 0xff9126, 0xffeb67][i],
					);
			}
	} else {
		if (market) {
			box(0, 0, 0, 0.85, 0.31, 0.2, accent);
			for (const a of signs) box(0.29 * a, 0.21, 0, 0.19, 0.41, 0.2, pearl);
		} else
			for (let k = 0; k < 18; k++) {
				const rad = (k * Math.PI) / 9;
				box(
					1.21 * Math.cos(rad),
					1.21 * Math.sin(rad),
					0,
					0.19,
					0.19,
					0.19,
					accent,
				);
			}
		if (tomb) {
			box(0, 0, 0, 0.96, 0.67, 0.17, pearl);
			for (const a of signs) {
				box(a * 0.23, 0.03, 0.1, 0.21, 0.23, 0.06, dark);
				box(a * 0.23, -0.42, 0, 0.18, 0.23, 0.17, pearl);
			}
		} else if (library) {
			for (const a of signs) {
				box(a * 0.35, 0, 0, 0.66, 0.84, 0.2, pearl);
				for (let j = -2; j <= 2; j++)
					box(a * 0.35, j * 0.15, 0.11, 0.41, 0.05, 0.05, oak);
			}
		} else if (!market)
			for (let j = -4; j <= 4; j++)
				box(
					0,
					j * 0.182,
					0,
					0.83 - 0.18 * Math.abs(j),
					0.18,
					0.26,
					j % 2 === 0 ? accent : pearl,
				);
	}
	const beacon = finish(true);
	const drops = new Float32Array(290 * 6);
	for (let k = 0; k < drops.length; k += 6) {
		drops[k] = r() * 24 - 12;
		drops[k + 1] = r() * 12;
		drops[k + 2] = r() * 24 - 12;
		drops[k + 3] = drops[k] + 0.043;
		drops[k + 4] = drops[k + 1] - 0.28;
		drops[k + 5] = drops[k + 2];
	}
	const rain = new T.LineSegments(
		new T.BufferGeometry().setAttribute(
			"position",
			new T.BufferAttribute(drops, 3),
		),
		new T.LineBasicMaterial({
			color: 0xc6ebff,
			transparent: true,
			opacity: 0.52,
		}),
	);
	if (outside) scene.add(rain);
	const storm = outside ? new T.DirectionalLight(0xc8edff, 0) : undefined;
	if (storm) scene.add(storm);
	const haze = new T.Color(forest ? 0x82c6a8 : outside ? 0x9bc7dc : dark);
	const midnight = new T.Color(0x21233f);
	return {
		update(t: number, night: number, stage: number, angle = 0) {
			walls[0].visible = Math.cos(angle) > -0.48;
			walls[1].visible = Math.sin(angle) > -0.48;
			walls[2].visible = Math.sin(angle) < 0.48;
			if (outside) {
				ripple.position.x = 0.28 * Math.cos(t);
				ripple.position.y = 0.04 * Math.sin(t * 2);
				for (let i = 0; i < 3; i++)
					if (forest) walls[i].rotation.z = 0.004 * Math.sin(t + i);
				const period = (t + id * 16) % 100;
				rain.visible = period > 67;
				rain.position.y = -((t * 8) % 6);
				if (storm)
					storm.intensity =
						period > 82 && period < 98 && Math.sin(t * 1.32) > 0.985
							? Math.max(0, Math.sin(t * 59) * 2)
							: 0;
			}
			if (scene.fog instanceof T.Fog) {
				scene.fog.near = outside ? 28 : 31;
				scene.fog.far = outside && rain.visible ? 37 : 48;
				scene.fog.color.copy(haze).lerp(midnight, night);
			}
			crystal.position.set(-4, 2.1 + Math.sin(t * 2) * 0.13, -3);
			crystal.rotation.y = t;
			sigil.position.set(0, 0.118, 5);
			sigil.rotation.y = -t * 0.65;
			radiance.intensity =
				7 + night * 4 + (fire ? 1.3 * Math.sin(t * 13) : 1.5 * Math.cos(t * 2));
			if (fire) {
				beacon.position.set(0, 0.04, -5.46);
				beacon.scale.y =
					0.98 + 0.13 * Math.sin(t * 12) + 0.07 * Math.cos(t * 22);
			} else {
				beacon.position.set(0, 2.64 + Math.sin(t * 1.8) * 0.12, -5.48);
				beacon.rotation.z =
					tomb || library || market
						? 0.1 * Math.sin(t)
						: t * 0.24 + (stage * Math.PI) / 6;
			}
		},
	};
}
