import * as T from "three";
import type { State } from "./world.ts";
export function relics(scene: T.Scene) {
	const halo = new T.Group(),
		lock = new T.Group();
	const cube = new T.BoxGeometry();
	function pixel(
		parent: T.Group,
		x: number,
		y: number,
		z: number,
		w: number,
		h: number,
		c: number,
	) {
		const mesh = new T.Mesh(cube, new T.MeshBasicMaterial({ color: c }));
		mesh.position.set(x, y, z);
		mesh.scale.set(w, h, w);
		parent.add(mesh);
	}
	for (let j = 0; j < 12; j++) {
		const u = (j * Math.PI) / 6;
		pixel(
			halo,
			Math.cos(u) * 0.58,
			0,
			Math.sin(u) * 0.58,
			0.068,
			0.12,
			0xfce19a,
		);
		pixel(
			lock,
			Math.cos(u) * 0.92,
			Math.sin(u) * 0.92,
			0,
			0.15,
			0.15,
			0x77f4cb,
		);
	}
	for (let j = -3; j <= 3; j++)
		pixel(lock, 0, j * 0.13, 0, 0.6 - Math.abs(j) * 0.16, 0.15, 0xffdc79);
	lock.position.set(3.9, 1.7, -4);
	scene.add(lock, halo);
	return (s: State, t: number) => {
		lock.visible = s.region === 7;
		lock.rotation.y = t * 0.68;
		lock.position.y =
			(s.items.includes("Sun compass") ? 2.8 : 1.7) + Math.sin(t * 1.4) * 0.18;
		halo.visible = s.stage === 4;
		halo.position.set(s.x, 2.13 + Math.sin(2 * t) * 0.07, s.z);
		halo.rotation.y = t;
		halo.rotation.x = 0.22;
		halo.children.forEach((p, i) => {
			p.visible = i < s.chapter;
		});
	};
}
