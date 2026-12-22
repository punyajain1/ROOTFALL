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
