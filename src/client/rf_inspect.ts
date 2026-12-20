// Original layered cutouts. All artwork is local and only fixed templates enter SVG.
const glove = `<g stroke="#221822" stroke-width="2" stroke-linejoin="round">
<path fill="#672332" d="M87 182l21-59 46-9 11 66"/><path fill="#a54136" d="M100 180l18-50 13-3-7 53"/>
<path fill="#693e31" d="M106 134l-9-25 5-22 8-6 10 23 27-5 17 7-3 16-18 27z"/>
<path fill="#a56a43" d="M102 109l-2-19 7-10 7 4 1 19-6 9"/>
<path fill="#432a2a" d="M98 126l49 15-3 15-51-16z"/><path stroke="#edb75e" d="M98 130l47 14M96 137l47 14"/>
<path fill="#e9ae57" d="M116 138l9-4 5 8-9 5z"/></g>`;
const fingers = [0, 1, 2]
	.map(
		(i) =>
			`<rect x="${107 + i * 11}" y="${101 - i * 2}" width="11" height="22" rx="5" fill="#90563b" stroke="#392127" stroke-width="2" transform="rotate(-24 120 110)"/>`,
	)
	.join("");
const cup = `<path d="M194 55h21q25 28-23 42" stroke="#b36940" stroke-width="10" fill="none"/>
<path fill="url(#clay)" stroke="#301723" stroke-width="3" d="M118 49h84l-9 58-11 10h-44l-11-10z"/>
<ellipse cx="160" cy="49" rx="42" ry="9" fill="#49251e" stroke="#e9a965" stroke-width="4"/>
<path stroke="#f5c06c" stroke-width="3" d="M124 65q36 9 72 0M132 103q28 7 56 0" fill="none"/>
<g data-move=""><path fill="#43201b" stroke="#ffce79" stroke-width="2" d="M160 73l12 12-12 12-12-12z"/>
<path stroke="#ffd77f" stroke-width="3" d="M155 85h10m-5-5v10"/></g>
<path data-steam="" d="M146 42q10-8 3-15t1-14m19 27q-9-6-2-14" stroke="#ffeac1" opacity=".5" stroke-width="3" fill="none"/>`;
const secondMark =
	'<g fill="none" stroke="#ffe09a" stroke-width="2"><path d="M148 80q12-12 24 0m-25 3q-1 14 11 15m4 0q11-1 11-15"/><circle cx="160" cy="86" r="3"/></g>';
const ledger = `<path fill="#763528" stroke="#dda95d" stroke-width="2" d="M72 45l85-9 91 9v74l-90-6-86 6z"/>
<path fill="#c9975d" d="M83 39l76-4 78 4v69l-78-6-76 6z"/>
<g fill="#533129" text-anchor="middle" font-family="Georgia" font-weight="bold"><text x="115" y="65">Dusk</text><text x="115" y="88">1 arrival</text>
<g data-move=""><path fill="#efcc88" stroke="#9f643b" d="M149 31l83-5 2 74-85 4z"/>
<text x="191" y="54">Rev. 4</text><text x="191" y="76">Copy</text><path stroke="#805335" d="M165 85h50M165 90h35"/></g></g>`;
const scale = `<path d="M160 39v77m-32 0h64" stroke="#a97747" stroke-width="9"/>
<g data-move="" stroke="#deb161" fill="none"><path stroke-width="5" d="M85 52h150"/>
<path d="M97 52L70 98h54zm126 0l-27 46h54z"/><path fill="#bd7735" d="M65 98h64q-32 24-64 0m126 0h64q-32 24-64 0"/>
<path fill="#8d4531" d="M82 79h30v18H82zm127 0h30v18h-30z"/><path d="M97 79v18m127 0v18"/></g><circle cx="160" cy="52" r="6" fill="#ffd889"/>`;
const stars = `<g fill="none" stroke="#c88e47" stroke-width="3"><circle cx="160" cy="76" r="58"/><path d="M160 11v18M160 122v19M96 76h17M206 76h17"/>
<g data-move=""><circle cx="160" cy="76" r="47" stroke="#5ea692"/><path stroke="#f1d195" d="M127 84l33-54 31 65-52-41 47 1z"/><circle cx="160" cy="30" r="6" fill="#96ffe0"/></g></g>`;
const press = `<path stroke="#90613d" stroke-width="14" d="M103 118V38h114v80M90 120h140"/>
<path fill="#e2b763" d="M125 108h70v7h-70z"/><g data-move=""><path fill="#626877" stroke="#191522" stroke-width="3" d="M148 19h24v46h26v19h-76V65h26z"/><path stroke="#efb85d" stroke-width="5" d="M124 24h72M131 73h58"/></g>`;

export function inspect(
	id: string,
	first: boolean,
	role: string,
	contact: () => void,
) {
	const mug = id === "camp_cups" || id === "abandoned_cup";
	const items: Record<string, [string, string, string, string]> = {
		archive_register: [
			ledger,
			"Slide copy",
			"Compare sheets",
			"Both sheets say Rev. 4. One source, two copies.",
		],
		observatory_log: [
			stars,
			"Turn ring",
			"Align north",
			"North aligned. Follow the brass sight toward the Clock Tower.",
		],
		market_board: [
			scale,
			"Add weight",
			"Balance",
			"Equal weight. Only a signed receipt proves payment.",
		],
		workshop_press: [
			press,
			"Test lever",
			"Check latch",
			"Practice stroke only. Use the controls below to request a seal.",
		],
	};
	const item = mug
		? [
				cup,
				"Turn cup",
				"Show detail",
				id === "camp_cups"
					? "A potter’s stamp catches the light."
					: "Three notched arcs surround a pin under the stamp.",
			]
		: items[id];
	if (!item) return;
	const [art, verb, assist, answer] = item;
	const illustration =
		id === "abandoned_cup"
			? cup.replace(/<path fill="#43201b".*?<\/g>/s, `${secondMark}</g>`)
			: art;
	const wrap = document.createElement("section");
	wrap.className = "rf-examine";
	const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
	wrap.innerHTML = `<svg viewBox="0 0 320 152" aria-hidden="true" style="display:block;width:100%;max-height:25vh;touch-action:none;cursor:grab;background:radial-gradient(ellipse,#394036,#091719 70%);border-block:1px solid #866535">
 <defs><linearGradient id="clay"><stop stop-color="#70362a"/><stop offset=".35" stop-color="#d88347"/><stop offset=".78" stop-color="#a0462d"/><stop offset="1" stop-color="#50202a"/></linearGradient></defs>
 <ellipse cx="160" cy="124" rx="87" ry="9" fill="#071416" opacity=".7"/>
 <g class="lift">${first ? glove : ""}${illustration}${first ? fingers : ""}</g></svg>`;
	const svg = wrap.querySelector("svg");
	const piece = svg?.querySelector("[data-move]");
	if (!svg || !piece) return;
	const status = document.createElement("div");
	status.setAttribute("aria-live", "polite");
	status.style.cssText = "font:italic 15px Georgia;color:#efcf96;margin:8px 0";
	const allowed = role === "MCP Allowed",
		denied = role === "MCP Denied";
	let value = allowed ? 4 : 0;
	const draw = () => {
		const n = value - 4;
		piece.setAttribute(
			"transform",
			mug
				? `translate(${n * 6} 0)`
				: art === stars
					? `rotate(${n * 30} 160 76)`
					: art === scale
						? `rotate(${n * 3} 160 52)`
						: art === press
							? `translate(0 ${denied ? 0 : value * 6})`
							: `translate(${n * 10} 0)`,
		);
		if (mug) piece.setAttribute("opacity", String(1 - Math.abs(n) / 4));
		status.textContent = denied
			? "Latch locked. Review the tool rights below."
			: allowed
				? "Seal accepted. The press closes."
				: n === 0
					? answer
					: art === scale
						? `Counterweight · ${value} units`
						: art === stars
							? `Bearing · ${(360 + n * 30) % 360}°`
							: "Drag to inspect  ·  ← / →";
	};
	const move = (v: number) => {
		if (denied || allowed) return;
		const next = Math.max(0, Math.min(art === press ? 4 : 8, Math.round(v)));
		if (next === value) return;
		value = next;
		draw();
		contact();
		if (!reduced && first)
			svg
				.querySelector(".lift")
				?.animate([{ transform: "translateY(3px)" }, { transform: "none" }], {
					duration: 170,
				});
	};
	let start = 0,
		base = 0;
	svg.onpointerdown = (e) => {
		svg.setPointerCapture(e.pointerId);
		start = e.clientX;
		base = value;
	};
	svg.onpointermove = (e) => {
		if (svg.hasPointerCapture(e.pointerId))
			move(base + (e.clientX - start) / 18);
	};
	wrap.append(status);
	if (!allowed && !denied) {
		for (const [label, step] of [
			["←", -1],
			[verb, 1],
			[assist, 0],
		] as const) {
			const btn = document.createElement("button");
			btn.textContent = label;
			btn.type = "button";
			btn.style.cssText = "margin:0 5px 5px 0;padding:6px 10px;font-size:14px";
			btn.onclick = () => move(step ? value + step : 4);
			wrap.append(btn);
		}
	}
	draw();
	if (!reduced) {
		svg.querySelector(".lift")?.animate(
			[
				{ transform: "translateY(65px)", opacity: 0 },
				{ transform: "none", opacity: 1 },
			],
			{ duration: 350, easing: "ease-out" },
		);
		svg.querySelector("[data-steam]")?.animate(
			[
				{ transform: "translateY(4px)", opacity: 0.6 },
				{ transform: "translateY(-10px)", opacity: 0 },
			],
			{ duration: 1900, iterations: Infinity },
		);
	}
	return wrap;
}
