import { loadBindings } from "./controls.ts";
// One character per pixel. The common brass outline keeps the six tools legible at 2x.
const swatch: Record<string, string> = {
	y: "#edb854",
	w: "#fff1bc",
	b: "#935526",
	r: "#c34937",
	d: "#5a2525",
	k: "#211715",
	c: "#7ae3db",
	t: "#227378",
	a: "#e38a46",
	s: "#617578",
	g: "#bdd1bb",
};
const stamps: Record<string, string> = {
	journal:
		"..bbbbbbbbb../.byyyyyyyybk./.bwrrrrrrrdk./.bwrryyrrrdk./.bwrbywyrddk./.bwrbywyrddk./.bwrryyrrddk./.bwrrrrrrddk./.bydddddddbk./.bwwwwwwwwbk./.byyyryyyybk./..kkkrkkkkk../.....d.......",
	roads:
		".........bbb./.bbb...bbywb./.ywybbbyywwb./.ywgyyywbwwb./.ywggbywrwwb./.ywggbwryrwb./.ywwgbwywrwb./.ywrrbywwwwb./.ywrwbwwbyyb./.ywwybyybkkk./.byybbbk...../..kkk........",
	sight:
		"......y....../...b..w..b.../....b...b..../....byyyb..../..bywtctwyb../.ywwtckctwwy./bwwgtkkktgwwb/.ywwtckctwwy./..bywtctwyb../....byyyb..../....b...b..../...b..w..b.../......y......",
	help: ".........sgw./........sgwg./.......sgwg../......sgwg.../.....sgwg..../..y.sgwg...../..ayswg....../...aya......./...byay....../..ab..ay...../.bb...y....../yy.........../yb...........",
	sound:
		"............./......a....../.....yy..b.../....ywy...y../.byywwy.y..y./.bywwyy..y.y./.byyyyb..y.y./.byayyb..y.y./.babayb.y..y./....bab...y../.....bb..b.../......b......",
	mute: "............./......a....../.....yy....../....ywy....../.byywwy.r...r/.bywwyy..r.r./.byyyyb...r../.byayyb..r.r./.babayb.r...r/....bab....../.....bb....../......b......",
	menu: "......y....../..y...w...y../..ay.ywy.ya../...yyywyyy.../...yabbbyy.../..bybbbbbya../.yyyyyryyyyy./..bybbbbbya../...yabbbyy.../...yyywyyy.../..ay.ywy.ya../..y...w...y../......y......",
};
function paint(button: HTMLButtonElement) {
	const old = button.querySelector("canvas");
	if (old) old.remove();
	const canvas = document.createElement("canvas");
	canvas.width = canvas.height = 16;
	canvas.ariaHidden = "true";
	const ctx = canvas.getContext("2d");
	if (!ctx) return;
	const name = button.textContent.trim();
	const pattern = stamps[name === "Sound off" ? "mute" : button.id];
	pattern?.split("/").forEach((row, y) => {
		Array.from(row).forEach((ink, x) => {
			if (swatch[ink]) {
				ctx.fillStyle = swatch[ink];
				ctx.fillRect(x + 1, y + 1, 1, 1);
			}
		});
	});
	button.ariaLabel = name;
	button.append(canvas);
}
export function hotbar() {
	const keys = loadBindings();
	const buttons: Record<string, string> = {
		menu: keys.menu,
		sight: keys.sight,
		roads: keys.map,
		journal: keys.journal,
	};
	for (const button of document.querySelectorAll<HTMLButtonElement>(
		"nav button",
	)) {
		paint(button);
		button.dataset.key = buttons[button.id]?.toUpperCase() || "";
		if (button.id === "sound" && !button.dataset.watching) {
			button.dataset.watching = "1";
			new MutationObserver(() => {
				if (!button.querySelector("canvas")) paint(button);
			}).observe(button, { childList: true });
		}
	}
}
const crest = `<svg class="crest" aria-hidden="true" viewBox="0 0 176 104" fill="none" stroke="currentColor">
<defs><path id="twigs" d="M88 81 Q80 66 72 64L52 54L43 39M52 54L39 53L31 45M63 59L62 45L47 28M62 45L67 34M87 62L72 48L71 37L66 27M87 48L78 39L77 23M85 75L75 69L60 68M88 75L77 83L62 86M88 74L80 91L71 98M82 63L68 54L67 47M78 83L71 78L56 77M68 54L62 54M78 30L83 22"/></defs>
<circle cx="88" cy="48" r="40" stroke-opacity=".36"/><circle cx="88" cy="48" r="43" stroke-dasharray="1 4"/>
<path d="M3 54H28L35 61H17M173 54H148L141 61H159M88 100V30" />
<g stroke-width="2"><use href="#twigs"/><use href="#twigs" transform="translate(176) scale(-1 1)"/></g>
<path fill="currentColor" stroke="none" d="M88 0L91 14L98 18L91 21L88 34L85 21L78 18L85 14ZM88 58L93 81L88 96L83 81ZM46 40L38 34L36 22L45 30ZM130 40L138 34L140 22L131 30Z"/>
</svg>`;
export function titleScreen(
	isReturning: boolean,
	play: (newGame?: boolean) => void,
	slots: () => void,
): void {
	hotbar();
	const cover = document.createElement("div");
	cover.id = "cover";
	cover.setAttribute("role", "dialog");
	cover.ariaLabel = "The Fractured Kingdom";
	cover.ariaModal = "true";
	const section = document.createElement("section");
	cover.append(section);
	document.body.append(cover);
	for (let i = 0; i < 45; i++) {
		const mote = document.createElement("i");
		mote.className = "ember";
		const size = 1 + (i % 3);
		mote.style.cssText = `width:${size}px;height:${size}px;left:${(i * 31) % 98}%;bottom:${(i * 47) % 75}%;animation-delay:-${(i * 7.37) % 10}s;animation-duration:${7 + (i % 6)}s`;
		cover.append(mote);
	}
	function stop(e: Event) {
		e.stopImmediatePropagation();
	}
	function keyboard(e: KeyboardEvent) {
		if (e.key === "Escape") {
			home();
			e.preventDefault();
		}
		stop(e);
	}
	window.addEventListener("keydown", keyboard, true);
	window.addEventListener("wheel", stop, true);
	function leave(next: () => void) {
		window.removeEventListener("keydown", keyboard, true);
		window.removeEventListener("wheel", stop, true);
		cover.remove();
		next();
	}
	function button(label: string, fn: () => void, primary = false) {
		const b = document.createElement("button");
		b.textContent = label;
		b.onclick = fn;
		if (label === "Continue") b.id = "continue";
		if (primary) b.className = "primary";
		section.append(b);
		if (primary) b.focus({ preventScroll: true });
	}
	function opening() {
		section.innerHTML =
			crest +
			'<div class="caps">Prologue</div><h3>The Forgotten Traveler</h3><p>At dusk, a stranger shared your fire. At dawn, two cups stood in the ashes. The village ledger says you came alone.</p><p>You are Unbound. What the kingdom forgets, you remember.</p>';
		button(
			isReturning ? "Choose a save" : "Enter Aethermoor",
			() => leave(isReturning ? slots : () => play(true)),
			true,
		);
		button("Back", home);
	}
	function home() {
		section.innerHTML =
			crest +
			'<h1>ROOTFALL</h1><div class="caps">The Fractured Kingdom</div><p>Who remembers the names<br>the kingdom has erased?</p>';
		if (isReturning) button("Continue", () => leave(() => play(false)), true);
		button("New Game", opening, !isReturning);
		if (!isReturning) button("Continue", () => leave(() => play(false)));
		button("Save slots", () => leave(slots));
	}
	home();
}
