import type { Bindings } from "../legacy/controls.ts";

type Shot = {
	x: number;
	z: number;
	zoom: number;
	angle: number;
	height: number;
};
type Cue = "bell" | "hearth";
type IntroBeat = {
	place: string;
	title: string;
	text: string;
	from: Shot;
	to: Shot;
	cue?: Cue;
};

const camp = { x: 0, z: 57, zoom: 10, angle: 0.42, height: 0.25 };

export const INTRO_BEATS: readonly IntroBeat[] = [
	{
		place: "Roadside Camp",
		title: "Someone was here",
		text: "You wake alone outside Whispering Village. Your name is all you remember. Beside the fire are two cups of tea, both still warm.",
		from: { ...camp, x: -1.2, angle: 0.62, zoom: 13 },
		to: camp,
		cue: "hearth",
	},
	{
		place: "West of the road",
		title: "“You came alone.”",
		text: "The courier shows you the register. One name. Yours. But two sets of footprints lead to a house down the road. A light burns inside.",
		from: { x: -15, z: 48, zoom: 17, angle: 0.46, height: 3.5 },
		to: { x: -16, z: 48, zoom: 14, angle: 0.22, height: 2.6 },
	},
	{
		place: "Whispering Village",
		title: "Who do you trust?",
		text: "Here, a guard obeys a sealed order. A librarian trusts the register. Ask the innkeeper who passed through. Inspect what they left behind and compare it with the records.",
		from: { x: -2, z: 7, zoom: 18, angle: 0.48, height: 0.6 },
		to: { x: 1, z: 5, zoom: 15, angle: 0.23, height: 0.6 },
	},
	{
		place: "The Clock Tower",
		title: "The thirteenth bell",
		text: "The clock strikes thirteen. The courier looks at the empty line and asks, “Who were we talking about?” Gather proof to enter the tower. Your choices will uncover your past and decide the village’s fate.",
		from: { x: 0, z: -27, zoom: 18, angle: 0.31, height: 14.5 },
		to: { x: 0, z: -27, zoom: 14, angle: 0.14, height: 13.8 },
		cue: "bell",
	},
];

const bridge = { x: -42, z: 39, height: 0.9, zoom: 9, angle: 0.16 };
const crossingBeats: readonly IntroBeat[] = [
	{
		place: "Whispering Village",
		title: "The king is dead.",
		text: "His last order still stands. No grain leaves the village. No silver crosses the river. The agents who run this kingdom will obey him forever.",
		from: { x: 0, z: 7, height: 1, zoom: 20, angle: 0.6 },
		to: { x: 0, z: 7, height: 1, zoom: 15, angle: 0.32 },
		cue: "bell",
	},
	{
		place: "The west road",
		title: "You’re the only human here.",
		text: "A guard turns you away. A moment later, the same guard salutes a scrap of paper bearing the guild seal. You stop to watch.",
		from: { ...bridge, x: -44, z: 36, zoom: 18, angle: 0.8 },
		to: { ...bridge, x: -43, z: 37, zoom: 13, angle: 0.45 },
	},
	{
		place: "Bram  ·  Captain of the watch",
		title: "“I follow the last duty written here.”",
		text: "Bram taps the watch notice. Beneath the king’s order lies a line of untouched parchment. The ink is still wet on the quill.",
		from: { ...bridge, zoom: 11, angle: 0.38 },
		to: bridge,
		cue: "hearth",
	},
];

export type IntroController = {
	active: boolean;
	beatIndex: number;
	sampleCamera: (dt: number) => Shot | null;
	stop: () => void;
};

export function startIntroMontage(
	travelerName: string,
	bindings: Bindings,
	replay: boolean,
	onCue: (cue: Cue) => void,
	onComplete: (inspect: boolean) => void,
	crossing = false,
): IntroController {
	let index = 0;
	let elapsed = 0;
	let finished = false;
	const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
	let paused = reduced;
	const beats = crossing ? crossingBeats : INTRO_BEATS;
	const finalShot = crossing ? bridge : camp;
	const last = beats.length;
	const overlay = document.createElement("div");
	overlay.id = "intro-montage";
	overlay.setAttribute("role", "dialog");
	overlay.setAttribute("aria-modal", "true");
	overlay.ariaLabel = "Rootfall prologue";
	// Only fixed markup goes here. Player names and remapped keys use textContent.
	overlay.innerHTML = `
		<header class="rf-intro-top">
			<div class="caps">Rootfall <span>✦</span> Prologue</div>
			<button data-skip>Skip Intro</button>
		</header>
		<section class="rf-intro-band">
			<div class="rf-intro-story" aria-live="polite" aria-atomic="true">
				<small></small><h2></h2><p></p>
			</div>
			<div class="rf-intro-keys" hidden></div>
			<div class="rf-intro-progress" aria-hidden="true"></div>
			<div class="rf-intro-controls">
				<button data-back>← Back</button>
				<button data-pause>Pause</button>
				<button data-next>Next →</button>
				<button data-inspect hidden>Inspect the cups</button>
			</div>
		</section>`;
	document.body.append(overlay);
	function element<T extends HTMLElement = HTMLElement>(selector: string): T {
		const el = overlay.querySelector<T>(selector);
		if (!el) throw Error("Missing prologue element");
		return el;
	}
	const button = (name: string) => element<HTMLButtonElement>(`[data-${name}]`);
	const back = button("back");
	const pause = button("pause");
	const next = button("next");
	const inspect = button("inspect");
	if (crossing) inspect.textContent = "Speak to Bram";
	const skip = button("skip");
	const keys = element(".rf-intro-keys");
	const heading = element("h2");
	const progress = element(".rf-intro-progress");
	const segments = Array.from({ length: last }, () => {
		const track = document.createElement("div");
		const fill = document.createElement("i");
		track.append(fill);
		progress.append(track);
		return fill;
	});
	for (const [key, action] of [
		[
			[bindings.up, bindings.left, bindings.down, bindings.right].join(" "),
			"Move",
		],
		[bindings.interact, "Inspect / talk"],
		crossing ? [bindings.menu, "Orders"] : [bindings.journal, "Journal"],
		[bindings.map, "Map"],
	]) {
		const item = document.createElement("span");
		const badge = document.createElement("kbd");
		badge.textContent = key.toUpperCase();
		item.append(badge, action);
		keys.append(item);
	}
	function finish(inspectCups = false) {
		if (finished) return;
		finished = true;
		window.removeEventListener("keydown", onKey, true);
		overlay.remove();
		onComplete(inspectCups);
	}
	function render() {
		elapsed = 0;
		const end = index === last;
		const beat = beats[index];
		overlay.dataset.scene = end ? "lead" : beat.place;
		if (!reduced) {
			element(".rf-intro-story").animate(
				[
					{ opacity: 0.2, transform: "translateY(6px)" },
					{ opacity: 1, transform: "none" },
				],
				{ duration: 420, easing: "ease-out" },
			);
		}
		element("small").textContent = end
			? crossing ? "Your first takeover" : "Your first investigation"
			: `0${index + 1}  /  0${last}   ·   ${beat.place}`;
		heading.textContent = end ? crossing ? "Take command of the crossing" : "Find out who shared your fire" : beat.title;
		element("p").textContent = end
			? crossing ? "Get Bram to move both grain and silver. Ask him about the notice, visit Aldric’s ledger to the east or seek Cedric’s backing to the west. Secure three seats, then ask Aldric to change the law." : `${travelerName}, start with the cups. Follow the track west to the house or cross the bridge north to question the villagers. Your journal keeps the evidence you find.`
			: beat.text;
		keys.hidden = !end;
		back.disabled = index === 0;
		pause.hidden = end;
		pause.textContent = paused ? "Resume" : "Pause";
		next.textContent = end
			? replay
				? "Return to game"
				: crossing ? "Scout the bridge" : "Explore freely"
			: "Next →";
		inspect.hidden = !end || replay;
		skip.hidden = end;
		segments.forEach((fill, i) => {
			fill.style.transform = `scaleX(${i < index ? 1 : 0})`;
		});
		if (beat?.cue) onCue(beat.cue);
		if (end || (document.activeElement === back && back.disabled))
			next.focus({ preventScroll: true });
	}
	function move(delta: number) {
		if (index === last && delta > 0) return finish();
		index = Math.max(0, index + delta);
		render();
	}
	function onKey(event: KeyboardEvent) {
		event.stopPropagation();
		if (event.repeat) {
			event.preventDefault();
			return;
		}
		if (event.key === "Escape") finish();
		else if (event.key === "ArrowLeft" && index > 0) move(-1);
		else if (event.key === "ArrowRight" && index < last) move(1);
		else if (event.key === " " && !(event.target instanceof HTMLButtonElement))
			move(1);
		else if (event.key === "Tab") {
			const buttons = [
				...overlay.querySelectorAll<HTMLButtonElement>(
					"button:not(:disabled):not([hidden])",
				),
			];
			const edge = event.shiftKey ? buttons[0] : buttons.at(-1);
			if (document.activeElement !== edge) return;
			(event.shiftKey ? buttons.at(-1) : buttons[0])?.focus();
		} else return;
		event.preventDefault();
	}
	window.addEventListener("keydown", onKey, true);
	skip.onclick = () => finish();
	back.onclick = () => move(-1);
	next.onclick = () => move(1);
	inspect.onclick = () => finish(true);
	pause.onclick = () => {
		paused = !paused;
		pause.textContent = paused ? "Resume" : "Pause";
	};
	render();
	next.focus({ preventScroll: true });
	return {
		get active() {
			return !finished;
		},
		get beatIndex() {
			return index;
		},
		sampleCamera(dt) {
			if (finished) return null;
			if (index === last) return finalShot;
			const beat = beats[index];
			if (!paused && !document.hidden) elapsed += dt;
			const duration = 2 + beat.text.split(/\s+/).length / 3;
			const t = Math.min(1, elapsed / duration);
			if (t >= 1) {
				move(1);
				return beats[index]?.from ?? finalShot;
			}
			segments[index].style.transform = `scaleX(${t})`;
			const ease = reduced ? 0.5 : t * t * (3 - 2 * t);
			const mix = (key: keyof Shot) =>
				beat.from[key] + (beat.to[key] - beat.from[key]) * ease;
			return {
				x: mix("x"),
				z: mix("z"),
				zoom: mix("zoom"),
				angle: mix("angle"),
				height: mix("height"),
			};
		},
		stop: () => finish(),
	};
}
