import { campaign, gates, regions } from "./content.ts";
import type { State } from "./world.ts";

const cities = [
	[209, 153],
	[350, 153],
	[74, 40],
	[350, 40],
	[350, 279],
	[74, 279],
	[488, 153],
	[74, 153],
	[209, 40],
];
// Miniatures are built on a twelve-pixel grid, with a common cloisonné palette.
const icons = [
	".....r....w/....rrr...w/...rryrr.ww/..rrryrrr../.rrwwwwwrr/..wwwwwww../..wyydyyw../..wwdddww../..wwdddww..",
	"...wwwwwww/..wwwwwwww/..wygygygwg/..wygygyg.g/..wygygyg.g/..wygygyggg/..wygygyg../..wyyyyyg../..ggggggg..",
	".www...www./.wyyw.wyyw./.wwwwwwwww./.wyywwwyyw./.wwwwwwwww./.wyywwwyyw./.wwwwwwwww./bgggggggggb/.....g.....",
	".......y.../..y...yr.../..ry.ryy.../...ryyr..../wwwwwwwwwww/.bbbbbbbbb./...bbbbb.../....bbb..../..bbbbbbb..",
	"....ggg..../.....g...../.ggggggggg./..g..g..g../.w.w.g.w.w./w...wgw...w/ggggggggggg/.ggg.g.ggg./...ggggg...",
	".....g...../....ggg..../..g..c..g../.ccgcccgcc./cccgcccgccc/.ccccccccc./...ccgcc.../....ggg..../...gg.gg...",
	".rr.....bb./.r......b../www.....www/wdw.....wdw/wwwwwwwwwww/wwwgggggwww/wywwgggwwyw/www.....www/www.....www",
	"...ccccc.../..cwwwwwc../.cwwwwwwwc./.wwddwddww./.wwddwddww./..wwwdwww../...wwwww.../...w.w.w...",
	".....g...../....ggg..../g...www...g/wg..wyw..gw/wwwwwwwwwww/wywwgggwwyw/wwwwdddwwww/wwwwdddwwww/ggggggggggg",
];
const palette: Record<string, string> = {
	w: "#ffedbd",
	r: "#fe6a48",
	g: "#e49a39",
	y: "#ffda5c",
	c: "#57dcac",
	d: "#251a28",
	b: "#819ed9",
};
function stamp(i: number) {
	let paths = "";
	icons[i].split("/").forEach((row, y) => {
		[...row].forEach((ink, x) => {
			if (ink !== ".")
				paths +=
					'<rect x="' +
					x +
					'" y="' +
					y +
					'" width="1" height="1" fill="' +
					palette[ink] +
					'"/>';
		});
	});
	return paths;
}

export function drawAtlas(s: State, travel: (id: number) => void): HTMLElement {
	const host = document.createElement("div");
	host.className = "atlas realm";
	const river = "M-10 244 Q83 231 132 238 T233 239 Q284 255 351 239 T570 239";
	const roads =
		"M74 38 V280 M209 38 V316 M350 38 V280 M488 153 V280 M74 38 H350 M74 153 H488 M30 280 H488";
	let terrain = "";
	for (const [x, y] of [
		[5, 125],
		[161, 40],
		[363, 97],
		[181, 191],
		[362, 239],
		[53, 243],
		[495, 340],
	]) {
		for (let k = 0; k < 6; k++) {
			terrain +=
				'<use href="#summit" x="' +
				(x + k * 10) +
				'" y="' +
				(y + Math.round(11 * Math.sin(k * 1.4))) +
				'"/>';
		}
	}
	for (const [x, y] of [
		[35, 10],
		[215, 78],
		[134, 213],
		[24, 177],
		[382, 146],
		[389, 304],
		[510, 211],
		[170, 327],
		[308, 205],
	]) {
		for (let j = 0; j < 22; j++) {
			terrain +=
				'<use href="#grove" x="' +
				(x + Math.round(Math.cos(j * 2.4) * j * 1.6)) +
				'" y="' +
				(y + Math.round(Math.sin(j * 2.4) * j)) +
				'"/>';
		}
	}
	// Only local constants and generated numeric coordinates form this SVG.
	const sheet = document.createElement("template");
	sheet.innerHTML = `<style>
 .atlas.realm{position:relative;display:block;width:100%;max-width:560px;margin:13px auto 0;isolation:isolate;aspect-ratio:560/370;container-type:inline-size;white-space:normal}
 .realm .chart{display:block;width:100%;height:100%}
 .atlas.realm button{position:absolute;transform:translate(-50%,-32%);width:23%;margin:0;border:none;box-shadow:none;background:none;padding:0;font:600 clamp(10px,2.33cqw,13px)/1.12 Georgia,serif;letter-spacing:0;color:#ffedca;opacity:1}
 .realm .coin{width:34%;margin:auto;display:block;filter:drop-shadow(0 3px 1px #05162199)}
 .realm .caption{display:inline-block;padding:4px 6px;border-radius:4px;background:#181728ed;border:1px solid #b99157;box-shadow:0 2px 3px #14142077}
 .atlas.realm small{display:block;margin:3px 0 0;color:#9be2c9;letter-spacing:1px;font-size:clamp(8px,1.65cqw,10px)}
 .realm button:disabled .caption{color:#e1d4b7;background:#202333de;border-color:#b7ac8e99}
 .realm button:disabled small{color:#ccc4b0}
 .realm button:disabled .coin{filter:saturate(.36) brightness(.85)}
 .realm button.gold .caption,.realm button:enabled:is(:hover,:focus-visible) .caption{border-color:#ffd480;background:#703f23;box-shadow:0 0 14px #ffd46a78}
 .realm button.gold small{color:#ffdf81}
 .realm button:is(:hover,:focus-visible):enabled .coin{transform:translateY(-3px)}
 @media(max-width:480px){.atlas.realm{aspect-ratio:560/448}}@container (max-width:395px){.atlas.realm button{transform:translate(-50%,-29%)}.realm .caption{padding:2px}.realm .coin{width:23%}}
 </style><svg class="chart" preserveAspectRatio="none" aria-hidden="true" viewBox="0 0 560 370" xmlns="http://www.w3.org/2000/svg">
 <defs>
 <radialGradient id="vale"><stop stop-color="#788352"/><stop offset=".65" stop-color="#536843"/><stop offset="1" stop-color="#223f39"/></radialGradient>
 <g id="summit" stroke="#273832" stroke-width="1.5"><path d="M-17 8L0-21L17 8" fill="#9c875e"/><path d="M0-21L16 8H2Z" fill="#594f49" stroke="none"/><path d="M-7-9L0-21L6-10L1-13L-2-10L-4-13Z" fill="#eee4bf" stroke="none"/></g>
 <path id="grove" d="M0-9L-5 2H-2L-6 6H6L2 2H5Z" fill="#2f5745" stroke="#192f2a" stroke-width="1"/>
 <path id="river" d="${river}"/><path id="atlas-roads" d="${roads}"/>
 </defs>
 <rect width="560" height="370" rx="8" fill="url(#vale)"/>
 <use href="#river" fill="none" stroke="#bea770" stroke-width="22"/>
 <use href="#river" fill="none" stroke="#296474" stroke-width="18"/>
 <use href="#river" fill="none" stroke="#73acac" stroke-width="3" stroke-dasharray="15 6 5 14"/>
 ${terrain}
 <use href="#atlas-roads" fill="none" stroke="#503923" stroke-width="6"/>
 <use href="#atlas-roads" fill="none" stroke="#e5bd79" stroke-width="3" stroke-dasharray="7 3"/>
 <g transform="translate(480 65)" stroke="#e1b972"><circle r="17" fill="#223934"/><path d="M0-24L5-5L22 0L5 5L0 22L-5 5L-22 0L-5-5Z" fill="#e9bb69"/><path d="M0-24V22L-5 5L-22 0L-5-5Z" fill="#8c6439"/></g>
 <rect x="4" y="4" width="552" height="362" rx="7" stroke="#d8ac67" fill="none" stroke-width="2"/>
 <rect x="8" y="8" width="544" height="354" rx="4" stroke="#ad945d" fill="none"/>
 </svg>`;
	host.append(sheet.content);
	if (!s.region) {
		const dot = document.createElement("i");
		dot.title = "The Unbound";
		dot.style.cssText =
			"position:absolute;width:10px;height:10px;pointer-events:none;border:1px solid white;background:#d44b3b;box-shadow:0 0 8px #f65;border-radius:50%;z-index:4;transform:translate(-50%,-50%)";
		dot.style.left = `${Math.max(3, Math.min(97, (209 + s.x * 5.77) / 5.6))}%`;
		dot.style.top = `${Math.min(96, (153 + s.z * 3.88) / 3.7)}%`;
		host.append(dot);
	}
	regions.forEach((name, id) => {
		const b = document.createElement("button");
		const unseen = !s.sandbox && !s.visited.includes(id);
		b.disabled = unseen || (!s.sandbox && s.chapter < gates[id]);
		const current = id === s.region,
			star = campaign[s.chapter]?.region === id;
		b.className = star ? "gold" : "";
		const status = unseen
			? "On foot"
			: b.disabled
				? "Sealed"
				: current
					? "Here"
					: s.visited.includes(id)
						? "Return"
						: "Explore";
		b.style.left = `${cities[id][0] / 5.6}%`;
		b.style.top = `${cities[id][1] / 3.7}%`;
		b.ariaLabel = [
			unseen ? "Uncharted" : name,
			status,
			star ? "story objective" : "",
		].join(" ");
		const icon = document.createElement("template");
		icon.innerHTML = `<svg aria-hidden="true" class="coin" viewBox="-3 -4 17 17"><circle cx="5.5" cy="4.5" r="7.8" stroke="${star ? "#ffde7e" : current ? "#6df4d5" : "#d5ad68"}" stroke-width=".75" fill="#252137"/><g shape-rendering="crispEdges">${stamp(id)}</g></svg>`;
		const label = document.createElement("span");
		label.className = "caption";
		label.textContent =
			(star ? "✦ " : current ? "◆ " : "") +
			(unseen ? (star ? "Uncharted lead" : "Unknown") : name);
		const note = document.createElement("small");
		note.textContent = status;
		label.append(note);
		b.append(icon.content, label);
		b.onclick = () => travel(id);
		host.append(b);
	});
	return host;
}
