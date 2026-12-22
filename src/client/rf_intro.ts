import type { Bindings } from "./controls.ts";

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

const bridge = { x: -42, z: 39, height: 0.9, zoom: 9, angle: 0.16 };
export const INTRO_BEATS: readonly IntroBeat[] = [
	{
		place: "Whispering Village",
		title: "The king is dead.",
		text: "His agents still stop every wagon. Across the river, the ovens are cold. Here, the riders haven’t been paid in weeks.",
		from: { x: 0, z: 7, height: 1, zoom: 20, angle: 0.6 },
		to: { x: 0, z: 7, height: 1, zoom: 15, angle: 0.32 },
		cue: "bell",
	},
	{
		place: "The west road",
		title: "You’re the only human here.",
		text: "Cedric hid you under the grain sacks. “Send the silver first,” he whispers. “If I miss another payment, they take my horse.”",
		from: { ...bridge, x: -44, z: 36, zoom: 18, angle: 0.8 },
		to: { ...bridge, x: -43, z: 37, zoom: 13, angle: 0.45 },
	},
	{
		place: "Bram  ·  Captain of the watch",
		title: "“I follow the last duty written here.”",
		text: "The gate reads HUMAN. Bram reaches for the alarm. Then you see a blank line below his orders. The ink is still wet.",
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
	void crossing;
	const beats = INTRO_BEATS;
	const finalShot = bridge;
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
	inspect.textContent = "Speak to Bram";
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
		[bindings.menu, "Orders"],
		[bindings.sight, "Hacker Vision"],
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
			? "Your first takeover"
			: `0${index + 1}  /  0${last}   ·   ${beat.place}`;
		heading.textContent = end ? "Take command of the crossing" : beat.title;
		element("p").textContent = end
			? `${travelerName}, you have 60 seconds before Ash arrives. Get a name on the roll, pin a forged order on the duty board to lure Bram away, or steal the brass tag west of him. Then decide who gets the first wagon.`
			: beat.text;
		keys.hidden = !end;
		back.disabled = index === 0;
		pause.hidden = end;
		pause.textContent = paused ? "Resume" : "Pause";
		next.textContent = end
			? replay
				? "Return to game"
				: "Scout the bridge"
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
