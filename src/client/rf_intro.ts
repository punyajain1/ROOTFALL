// Skippable 5-beat live 3D cinematic intro montage + clear Player Purpose card.

export type IntroBeat = {
	id: string;
	kicker: string;
	title: string;
	caption: string;
	durationSec: number;
	/** Camera pan start -> end (x, z, zoom, angle) */
	from: { x: number; z: number; zoom: number; angle: number };
	to: { x: number; z: number; zoom: number; angle: number };
	soundCue?: "bell" | "wind" | "hearth";
};

export const INTRO_BEATS: readonly IntroBeat[] = [
	{
		id: "valley",
		kicker: "Prologue · I of IV",
		title: "The Valley of Cinderwater",
		caption:
			"Beyond the river mist stands Whispering Village — a dark sanctuary lit by warm lanterns and watched by a clock that never misses an hour.",
		durationSec: 5.5,
		from: { x: 18, z: 38, zoom: 21, angle: 0.58 },
		to: { x: -4, z: 22, zoom: 18, angle: 0.44 },
		soundCue: "wind",
	},
	{
		id: "tower",
		kicker: "Prologue · II of IV",
		title: "The Thirteenth Pause",
		caption:
			"At midnight, the Clock Tower struck twelve — then lingered on a silent thirteenth beat that no clerk dared ink into the roll.",
		durationSec: 5.5,
		from: { x: 0, z: -20, zoom: 16, angle: 0.25 },
		to: { x: 0, z: -18, zoom: 12.5, angle: 0.55 },
		soundCue: "bell",
	},
	{
		id: "village",
		kicker: "Prologue · III of IV",
		title: "Nine Institutions, One Disagreement",
		caption:
			"Archive, Forge, Guild, Market, Tavern, Memory House, Guard, Hall, and Tower each hold a piece of truth — and none of them tell the same tale.",
		durationSec: 6.0,
		from: { x: -16, z: 6, zoom: 19, angle: 0.62 },
		to: { x: 14, z: 6, zoom: 17, angle: 0.36 },
		soundCue: "wind",
	},
	{
		id: "camp",
		kicker: "Prologue · IV of IV",
		title: "Two Warm Cups",
		caption:
			"A passing courier counts one fewer traveler than footprints in the mud. By your cold embers, two cups are still warm.",
		durationSec: 5.5,
		from: { x: -8, z: 54, zoom: 16, angle: 0.56 },
		to: { x: 0, z: 58, zoom: 12.8, angle: 0.42 },
		soundCue: "hearth",
	},
];

export type IntroController = {
	active: boolean;
	beatIndex: number;
	sampleCamera: (dt: number) => { x: number; z: number; zoom: number; angle: number } | null;
	stop: () => void;
};

export function startIntroMontage(
	travelerName: string,
	onCue: (cue: "bell" | "wind" | "hearth") => void,
	onComplete: () => void,
): IntroController {
	let idx = 0;
	let elapsedInBeat = 0;
	let paused = false;
	let finished = false;
	let showingPurpose = false;
	let lastCueBeat = -1;

	const overlay = document.createElement("div");
	overlay.id = "intro-montage";
	overlay.setAttribute("role", "dialog");
	overlay.ariaLabel = "Opening Montage";

	const topBar = document.createElement("div");
	topBar.className = "rf-intro-top";
	const progressWrap = document.createElement("div");
	progressWrap.className = "rf-intro-dots";
	const dots = INTRO_BEATS.map(() => {
		const d = document.createElement("span");
		progressWrap.append(d);
		return d;
	});
	const skipBtn = document.createElement("button");
	skipBtn.type = "button";
	skipBtn.textContent = "Skip Intro";
	skipBtn.onclick = () => finish();
	topBar.append(progressWrap, skipBtn);

	const band = document.createElement("div");
	band.className = "rf-intro-band";
	const kicker = document.createElement("small");
	const heading = document.createElement("h2");
	const caption = document.createElement("p");
	const controls = document.createElement("div");
	controls.className = "rf-intro-controls";
	const pauseBtn = document.createElement("button");
	pauseBtn.type = "button";
	pauseBtn.textContent = "Pause";
	pauseBtn.onclick = () => {
		paused = !paused;
		pauseBtn.textContent = paused ? "Resume" : "Pause";
	};
	const nextBtn = document.createElement("button");
	nextBtn.type = "button";
	nextBtn.textContent = "Next →";
	nextBtn.onclick = () => advanceBeat();
	controls.append(pauseBtn, nextBtn);
	band.append(kicker, heading, caption, controls);

	overlay.append(topBar, band);
	document.body.append(overlay);

	const renderBeat = () => {
		const beat = INTRO_BEATS[idx];
		kicker.textContent = beat.kicker;
		heading.textContent = beat.title;
		caption.textContent = beat.caption;
		dots.forEach((d, i) => {
			d.classList.toggle("active", i <= idx);
		});
		if (beat.soundCue && lastCueBeat !== idx) {
			lastCueBeat = idx;
			onCue(beat.soundCue);
		}
	};

	const showPurposeCard = () => {
		showingPurpose = true;
		band.remove();
		const card = document.createElement("section");
		card.className = "rf-purpose-card";
		card.innerHTML = `<div class="caps">Your Purpose</div><h2>${escapeHtml(travelerName)} — The Uncounted</h2><p>You remember nothing before the embers cooled. Yet the town records say you arrived alone.</p><ul><li><strong>1. Inspect the two warm cups</strong> right beside your camp fire to uncover the notched mark.</li><li><strong>2. Follow the lantern bridge north</strong> to Whispering Village, check the Notice Board, and take on side quests from Elowen, Tomas, and Flint.</li><li><strong>3. Challenge contradicting records</strong> across the nine institutions until the Clock Tower opens — and decide who keeps memory alive.</li></ul>`;
		const enter = document.createElement("button");
		enter.type = "button";
		enter.className = "primary";
		enter.textContent = "Wake at the Camp";
		enter.onclick = () => finish();
		card.append(enter);
		overlay.append(card);
		enter.focus({ preventScroll: true });
	};

	const advanceBeat = () => {
		if (showingPurpose) return finish();
		idx++;
		elapsedInBeat = 0;
		if (idx >= INTRO_BEATS.length) showPurposeCard();
		else renderBeat();
	};

	const onKey = (e: KeyboardEvent) => {
		if (e.key === "Escape") finish();
		else if (e.key === " " || e.key === "Enter") {
			e.preventDefault();
			advanceBeat();
		}
	};
	window.addEventListener("keydown", onKey);

	const finish = () => {
		if (finished) return;
		finished = true;
		window.removeEventListener("keydown", onKey);
		overlay.remove();
		onComplete();
	};

	renderBeat();

	return {
		get active() {
			return !finished;
		},
		get beatIndex() {
			return showingPurpose ? INTRO_BEATS.length : idx;
		},
		sampleCamera(dt: number) {
			if (finished) return null;
			if (showingPurpose) {
				return { x: 0, z: 58, zoom: 13.5, angle: 0.42 };
			}
			if (!paused) elapsedInBeat += dt;
			const beat = INTRO_BEATS[idx];
			const t = Math.min(1, elapsedInBeat / beat.durationSec);
			const ease = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
			if (t >= 1) advanceBeat();
			return {
				x: beat.from.x + (beat.to.x - beat.from.x) * ease,
				z: beat.from.z + (beat.to.z - beat.from.z) * ease,
				zoom: beat.from.zoom + (beat.to.zoom - beat.from.zoom) * ease,
				angle: beat.from.angle + (beat.to.angle - beat.from.angle) * ease,
			};
		},
		stop: finish,
	};
}

function escapeHtml(s: string): string {
	return s
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
}
