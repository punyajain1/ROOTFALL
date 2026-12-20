import { deflateSync, crc32 } from "node:zlib";

// Original brass lantern, rendered at both install-icon sizes with no native image dependencies.
export function icon(size: number) {
	const word = (n: number) => {
		const b = Buffer.alloc(4);
		b.writeUInt32BE(n);
		return b;
	};
	const chunk = (tag: string, bytes: Buffer) => {
		const data = Buffer.concat([Buffer.from(tag), bytes]);
		return Buffer.concat([word(bytes.length), data, word(crc32(data))]);
	};
	const raw = Buffer.alloc((3 * size + 1) * size);
	for (let y = 0; y < size; y++)
		for (let x = 0; x < size; x++) {
			const a = Math.abs(x / size - 0.5),
				b = y / size;
			const ring = Math.hypot(a, b - 0.5);
			let color = 0x0b1d24;
			if (Math.abs(ring - 0.44) < 0.008 || Math.abs(ring - 0.414) < 0.003)
				color = 0xc7954c;
			if (a + Math.abs(b - 0.5) * 0.66 < 0.248) color = 0xf0b75c;
			if (a < 0.218 && b > 0.32 && b < 0.7) color = 0x492a1e;
			if (a < 0.164 && b > 0.37 && b < 0.65) color = 0xf58a38;
			if (a + Math.abs(b - 0.515) * 0.64 < 0.096) color = 0xfff3bd;
			raw.writeUIntBE(color, y * (3 * size + 1) + 1 + 3 * x, 3);
		}
	return Buffer.concat([
		Buffer.from("89504e470d0a1a0a", "hex"),
		chunk(
			"IHDR",
			Buffer.concat([word(size), word(size), Buffer.from([8, 2, 0, 0, 0])]),
		),
		chunk("IDAT", deflateSync(raw)),
		chunk("IEND", Buffer.alloc(0)),
	]);
}

export function valley() {
	let seed = 914;
	const rand = () => {
		seed = (seed * 16807) % 2147483647;
		return seed / 2147483647;
	};
	let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
	<defs>
	<radialGradient id="sky" cx=".78" cy=".43" r=".62"><stop stop-color="#78c1c3"/><stop offset=".27" stop-color="#32506a"/><stop offset=".68" stop-color="#132638"/><stop offset="1" stop-color="#091119"/></radialGradient>
	<linearGradient id="fade"><stop stop-color="#050b11" stop-opacity=".94"/><stop offset=".63" stop-color="#050b11" stop-opacity=".1"/><stop offset="1" stop-color="#050b11" stop-opacity=".23"/></linearGradient>
	<path id="pine" d="M0 0L-17 42l9-3-19 32 14-4-23 37h72L13 67l14 4-19-32 9 3Z"/>
	</defs><rect width="1600" height="900" fill="url(#sky)"/>`;
	for (let i = 0; i < 560; i++)
		svg += `<circle cx="${Math.round(rand() * 1600)}" cy="${Math.round(rand() * 530)}" r="${rand() > 0.95 ? 2 : 1}" fill="#d9f4fb" opacity="${rand().toFixed(2)}"/>`;
	svg +=
		'<circle cx="1240" cy="306" r="143" fill="#ffefc4"/><circle cx="1240" cy="306" r="150" fill="none" stroke="#fff3c8" opacity=".55"/>';
	for (let k = 0; k < 3; k++) {
		const color = ["#30506a", "#203c51", "#122737"][k];
		for (let i = 0; i < 19; i++) {
			const x = i * 105 - 170,
				y = Math.round(286 + k * 102 + rand() * 133);
			svg += `<path fill="${color}" d="M${x} ${y}l350 500h-700Z"/>`;
		}
	}
	svg += `<g fill="#101b2a"><path d="M1100 690V310h-18l65-158 65 158h-18v380Z"/><path d="M1147 115v66" stroke="#101b2a" stroke-width="5"/>
	<path d="M1089 397h116v13h-116zM1089 315h116v6h-116z" fill="#805139"/>
	<circle cx="1147" cy="359" r="32" stroke="#eeb161" stroke-width="4"/><path d="M1147 332v27l17 10" fill="none" stroke="#ffe9ab" stroke-width="5"/></g>`;
	for (const x of [1118, 1141, 1164])
		svg += `<rect x="${x}" y="428" width="11" height="46" rx="5" fill="#efbd71"/>`;
	for (let i = 0; i < 33; i++) {
		const x = 720 + Math.round(rand() * 920),
			y = 514 + Math.round(rand() * 138);
		svg += `<path fill="#111b26" d="M${x} ${y}l54-54 54 54v163H${x}Z"/><path d="M${x + 32} ${y}h9v21h-9zm32 0h9v21h-9z" fill="#ffc26e"/>`;
	}
	for (let k = 0; k < 3; k++) {
		svg += `<g fill="${["#122631", "#0b1b24", "#060f16"][k]}">`;
		for (let i = 0; i < 112; i++) {
			const x = i * 16 - 40,
				y = Math.round(
					622 +
						k * 105 -
						rand() * 61 -
						Math.min(310, Math.abs(1160 - x) * 0.58),
				);
			svg += `<use href="#pine" transform="translate(${x} ${y}) scale(${(1 + rand() * 1.2).toFixed(2)} 3.7)"/>`;
		}
		svg += "</g>";
	}
	return `${svg}<rect width="1600" height="900" fill="url(#fade)"/></svg>`;
}
