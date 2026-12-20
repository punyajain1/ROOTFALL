import * as T from "three";

// Celestial longitudes run east from north. Preserve their bearings across saves.
const charts: [string, number, number, number[][]][] = [
	[
		"The Lantern",
		0,
		46,
		[
			[-9, -7],
			[8, -7],
			[13, 3],
			[0, 10],
			[-13, 3],
			[-9, -7],
			[0, -13],
			[8, -7],
			[0, 10],
			[0, 15],
		],
	],
	[
		"The Crown",
		53,
		30,
		[
			[-15, 6],
			[-10, -6],
			[9, -6],
			[16, 7],
			[6, 1],
			[0, 10],
			[-6, 1],
			[-15, 6],
		],
	],
	[
		"The Courier",
		117,
		54,
		[
			[-18, -5],
			[-10, 3],
			[0, 1],
			[12, 10],
			[17, 7],
			[5, -1],
			[0, 1],
			[6, -7],
			[15, -9],
		],
	],
	[
		"The Key",
		155,
		32,
		[
			[-12, 0],
			[-5, 7],
			[1, 1],
			[-5, -6],
			[-12, 0],
			[1, 1],
			[15, 1],
			[15, -4],
			[11, -4],
			[11, 1],
		],
	],
	[
		"The Stag",
		211,
		49,
		[
			[-17, 10],
			[-13, 4],
			[-6, 1],
			[-8, 8],
			[-6, 1],
			[0, -11],
			[7, 1],
			[9, 9],
			[7, 1],
			[15, 5],
			[18, 13],
		],
	],
	[
		"The Chalice",
		266,
		34,
		[
			[-12, 8],
			[12, 8],
			[7, -1],
			[0, -5],
			[-7, -1],
			[-12, 8],
			[-7, -1],
			[0, -5],
			[0, -12],
			[-6, -12],
			[6, -12],
		],
	],
	[
		"The Weaver",
		309,
		60,
		[
			[-13, 1],
			[-5, 9],
			[4, 4],
			[13, 10],
			[17, 1],
			[6, -7],
			[4, 4],
			[-4, -4],
			[-13, 1],
			[-16, -10],
		],
	],
];

export function starName(yaw: number, pitch: number) {
	for (const [name, lon, lat] of charts) {
		const elevation = T.MathUtils.degToRad(lat);
		if (
			Math.sin(elevation) * Math.sin(pitch) +
				Math.cos(elevation) *
					Math.cos(pitch) *
					Math.cos(yaw + T.MathUtils.degToRad(lon)) >
			0.965
		)
			return name;
	}
	return "";
}

// A single unlit skydome. Bake the nebula, moon and star charts once on first use.
export function makeNightSky(time = { value: 0 }) {
	const canvas = document.createElement("canvas");
	const w = 3072,
		h = w / 2;
	canvas.width = w;
	canvas.height = h;
	const ctx = canvas.getContext("2d");
	if (!ctx) throw new Error("Cannot draw the night sky");
	let seed = 4799;
	const random = () => {
		seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
		return seed / 4294967296;
	};
	const gradient = ctx.createLinearGradient(0, 0, 0, h * 0.55);
	for (const [offset, color] of [
		[0, "#030418"],
		[0.38, "#080e2c"],
		[0.68, "#152344"],
		[0.87, "#244258"],
		[1, "#08131c"],
	] as const)
		gradient.addColorStop(offset, color);
	ctx.fillStyle = gradient;
	ctx.fillRect(0, 0, w, h);
	const glow = (x: number, y: number, r: number, color: string) => {
		const g = ctx.createRadialGradient(x, y, 0, x, y, r);
		g.addColorStop(0, color);
		g.addColorStop(1, "transparent");
		ctx.fillStyle = g;
		ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
	};
	const belt = (x: number) =>
		h * (0.27 + 0.138 * Math.sin((2 * Math.PI * x) / w + 1.15));
	ctx.globalCompositeOperation = "lighter";
	for (let i = 0; i < 2300; i++) {
		const x = random() * w,
			y = belt(x) + (random() + random() + random() - 1.5) * 145;
		const r = 10 + random() ** 2 * 92;
		const color =
			i % 3 === 0 ? "#5189ce12" : i % 3 === 1 ? "#974ca810" : "#24767d10";
		glow(x, y, r, color);
		if (x < r || x > w - r) glow(x < w / 2 ? x + w : x - w, y, r, color);
	}
	const star = (x: number, y: number, r: number, color: string) => {
		if (r > 1.8) glow(x, y, 6 * r, "#75bfff95");
		ctx.fillStyle = color;
		ctx.beginPath();
		ctx.arc(x, y, r, 0, Math.PI * 2);
		ctx.fill();
		if (r > 2.4) {
			ctx.beginPath();
			for (let j = 0; j < 8; j++) {
				const a = (j * Math.PI) / 4,
					d = j % 2 ? r * 0.58 : r * 3.1;
				ctx.lineTo(x + d * Math.cos(a), y + d * Math.sin(a));
			}
			ctx.fill();
		}
	};
	for (let i = 0; i < 15100; i++) {
		const x = random() * w;
		const y =
			i < 10500
				? (Math.acos(random()) * h) / Math.PI
				: belt(x) + (random() + random() - 1) * 120;
		if (y < 18 || y > h * 0.49) continue;
		const stretch = 1 / Math.sin((y * Math.PI) / h);
		ctx.setTransform(stretch, 0, 0, 1, x * (1 - stretch), 0);
		ctx.globalAlpha = 0.25 + random() * 0.74;
		star(
			x,
			y,
			0.45 + random() ** 10 * (i < 10500 ? 1.49 : 0.67),
			["#aacaef", "#ffe3af", "#dbe7ff", "#a3e7fa"][i % 4],
		);
	}
	ctx.resetTransform();
	ctx.globalAlpha = 1;
	for (const [, lon, lat, points] of charts) {
		const cx = ((0.75 + lon / 360) % 1) * w,
			cy = ((90 - lat) * w) / 360;
		for (const shift of [0, w, -w]) {
			const positions = points.map(([x, y]) => [
				cx + shift + (x * w) / 360 / Math.cos((lat * Math.PI) / 180),
				cy - (y * w) / 360,
			]);
			ctx.beginPath();
			for (const [x, y] of positions) ctx.lineTo(x, y);
			ctx.lineWidth = 1.45;
			ctx.strokeStyle = "#8adbe397";
			ctx.stroke();
			for (const [x, y] of positions) star(x, y, 3.0, "#fff1be");
		}
	}
	const mx = w * 0.843,
		my = h * 0.266;
	const moonWidth = 1 / Math.sin((my * Math.PI) / h);
	ctx.setTransform(moonWidth, 0, 0, 1, mx * (1 - moonWidth), 0);
	glow(mx, my, 178, "#8298eb75");
	glow(mx, my, 75, "#c5e9ff9c");
	ctx.globalCompositeOperation = "source-over";
	ctx.fillStyle = "#fff3ce";
	ctx.beginPath();
	ctx.arc(mx, my, 36, 0, Math.PI * 2);
	ctx.fill();
	ctx.fillStyle = "#253559";
	ctx.beginPath();
	ctx.arc(mx + 12, my - 9, 32, 0, Math.PI * 2);
	ctx.fill();
	ctx.resetTransform();
	// Wrap three mountain ridges around the streamed terrain to mask the far edge.
	for (const [layer, color] of ["#1c304b", "#132338", "#091421"].entries()) {
		ctx.fillStyle = color;
		ctx.beginPath();
		ctx.moveTo(0, h);
		for (let x = 0; x <= w; x += 3) {
			const a = (2 * Math.PI * x) / w;
			const ridge = Math.abs(
				Math.sin(11 * a + layer) +
					0.38 * Math.sin(27 * a) +
					0.17 * Math.sin(71 * a),
			);
			const lift = (2 - layer) * 19 + ridge * (46 - layer * 13) + random() * 6;
			ctx.lineTo(x, h / 2 - lift);
		}
		ctx.lineTo(w, h);
		ctx.fill();
	}
	const map = new T.CanvasTexture(canvas);
	map.anisotropy = 4;
	map.colorSpace = T.SRGBColorSpace;
	map.wrapS = T.RepeatWrapping;
	const dome = new T.Mesh(
		new T.SphereGeometry(100, 96, 48),
		new T.MeshBasicMaterial({
			map,
			side: T.BackSide,
			depthWrite: false,
			fog: false,
			toneMapped: false,
		}),
	);
	// Preserve chart coordinates. Only luminosity and a separate haze layer change.
	dome.material.onBeforeCompile = (shader) => {
		shader.uniforms.skyTime = time;
		shader.fragmentShader = `uniform float skyTime;
${shader.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
float az = vMapUv.x * 6.2831853;
float el = vMapUv.y;
float phase = skyTime * .055;
float cloud = sin(az*5. + phase + sin(el*46. + phase*.8))
            + .5*sin(az*13. - el*33. + phase*1.5)
            + .25*sin(az*21. + el*57. + phase*.6);
float veil = smoothstep(.1, 1.7, cloud) * smoothstep(.54,.63,el) * (1. - smoothstep(.63,.82,el));
float shine = smoothstep(.21,.75,diffuseColor.b);
diffuseColor.rgb *= 1. + shine * .15 * sin(az*127. + el*500. + skyTime*2.1);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.082,.118,.215), veil*.32);
`)}`;
	};
	dome.scale.x = -1;
	dome.renderOrder = -100;
	return dome;
}
