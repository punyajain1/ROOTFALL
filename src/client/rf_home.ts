import {
	INVESTIGATION_DEFS,
	TRAVELER_ARCHETYPES,
} from "../shared/rf_catalog.ts";
import type {
	ActionReplyV2,
	GraphicsMode,
	WorldSlotV2,
} from "../shared/rf_types.ts";
import { zoneLabel } from "../shared/rf_world_map.ts";

const guide = [
	[
		"The second cup",
		"You wake with only your name. Two cups are warm, yet the register lists one traveler. Inspect the cups, then follow the footprints west or cross the bridge to question the innkeeper.",
		"M22 42h38l-4 18H26z M60 45q17 0-2 11M20 63h44M82 42h38l-4 18H86z M120 45q17 0-2 11M80 63h44M38 36c9-9-7-10 2-20M98 36c9-9-7-10 2-20",
	],
	[
		"A living kingdom",
		"Villagers follow their own schedules. A courier carries news to specific people. If the guard hasn’t received your permit yet, ask who signed it and where the messenger went.",
		"M42 26h60v38H42z M42 26l30 23 30-23M43 63l20-21m38 21L81 42M32 33H7m25 9H15m17 9H22M112 33h25m-25 9h17m-17 9h10",
	],
	[
		"Follow the evidence",
		"Search houses and caves, mark leads on your map and connect clues in your journal. Two copies of one report count as one source. Find a witness or a physical clue to back it up.",
		"M20 25l34-10 36 10 34-10v44L90 69 54 59 20 69z M54 15v44m36-34v44M30 49q16-25 39-5t36-9M100 24l12 12m0-12-12 12",
	],
	[
		"Who gave the order?",
		"A workshop order might contain hidden instructions. Check its source and limit what the machine can do. This is how you learn AI security, from spotting prompt injection to controlling tool access.",
		"M72 12l28 10v18q0 21-28 32-28-11-28-32V22zM66 41v-6a6 6 0 0 1 12 0v6M61 41h22v14H61zM72 46v4M35 34H12m23 10H21m88-10h23m-23 10h14",
	],
	[
		"The thirteenth toll",
		"What you repair, whom you protect and which stories you prove reveal one of four origins. Gather proof to enter the Clock Tower. Your actions and final decision shape one of five endings.",
		"M46 70V29L72 6l26 23v41M39 70h66M40 29h64M72 14v7M72 35a13 13 0 1 0 .01 0M72 39v9l7 4M24 70V47l14-9m82 32V47l-14-9",
	],
] as const;

function element<K extends keyof HTMLElementTagNameMap>(
	tag: K,
	text = "",
	cls = "",
) {
	const el = document.createElement(tag);
	el.textContent = text;
	el.className = cls;
	return el;
}
function button(text: string, action: () => void) {
	const btn = element("button", text);
	btn.onclick = action;
	return btn;
}

type HomeOptions = {
	save: WorldSlotV2;
	slots: ActionReplyV2["slots"];
	hasSave: boolean;
	backups?: (hasSave: boolean) => HTMLElement[];
	play: (id: number) => void;
	load: (id: number) => void;
	resume: () => void;
	mode: () => GraphicsMode;
	setMode: (mode: GraphicsMode) => void;
	sound: () => boolean;
	toggle: () => void;
};

let pauseReel = false;

export function homeMenu(
	cover: HTMLElement,
	section: HTMLElement,
	options: HomeOptions,
) {
	const { save, slots, hasSave, play, load, resume } = options;
	const dialog = element("dialog", "", "rf-home-book");
	dialog.setAttribute("aria-labelledby", "rf-page-title");
	cover.append(dialog);
	const close = button("Back to title", () => dialog.close());
	function page(
		label: string,
		title: string,
		text: string,
		...actions: HTMLElement[]
	) {
		const heading = element("h2", title);
		heading.id = "rf-page-title";
		heading.tabIndex = -1;
		dialog.replaceChildren(
			element("small", label),
			heading,
			element("p", text),
			...actions,
			close,
		);
		if (!dialog.open) dialog.showModal();
		heading.focus({ preventScroll: true });
		dialog.scrollTop = 0;
	}
	function chapter(i: number) {
		const [title, text, drawing] = guide[i];
		const controls = element("div", "", "rf-book-turn");
		const prev = button("← Previous", () => chapter(i - 1));
		prev.disabled = !i;
		controls.append(
			prev,
			button(i === guide.length - 1 ? "Finish" : "Next →", () =>
				i === guide.length - 1 ? dialog.close() : chapter(i + 1),
			),
		);
		page(
			`What is ROOTFALL?   ·   ${i + 1} / ${guide.length}`,
			title,
			text,
			controls,
		);
		dialog
			.querySelector("h2")
			?.insertAdjacentHTML(
				"beforebegin",
				`<svg aria-hidden="true" viewBox="0 0 144 84" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.6"><circle cx="72" cy="42" r="39" opacity=".28" stroke-dasharray="1 4"/><path d="${drawing}"/></svg>`,
			);
	}
	const reduced = matchMedia("(prefers-reduced-motion: reduce)");
	let moving = !reduced.matches && !pauseReel;
	function settings() {
		const graphics = element("select");
		graphics.ariaLabel = "Graphics quality";
		for (const mode of ["auto", "low", "medium", "high", "ultra"] as const) {
			graphics.add(
				new Option(
					mode[0].toUpperCase() + mode.slice(1),
					mode,
					false,
					options.mode() === mode,
				),
			);
		}
		graphics.onchange = () => options.setMode(graphics.value as GraphicsMode);
		const row = element("label", "Graphics quality ");
		row.append(graphics);
		const motion = button("", () => {
			moving = !moving;
			pauseReel = !moving;
			refresh();
		});
		const sound = button("", () => {
			options.toggle();
			refresh();
		});
		function refresh() {
			sound.textContent = options.sound() ? "Sound on" : "Sound off";
			motion.textContent = moving
				? "Title scenes playing"
				: "Title scenes paused";
			cover.classList.toggle("rf-still", !moving);
			sound.setAttribute("aria-pressed", String(options.sound()));
			motion.setAttribute("aria-pressed", String(moving));
		}
		refresh();
		page(
			"Preferences",
			"Settings",
			"Sound includes forest ambience and the tower bells. Change key bindings from Controls & Keys during play.",
			row,
			sound,
			motion,
		);
	}
	function journeys(replace = false) {
		const choices = [0, 1, 2, ...(replace ? [] : [3])].map((id) => {
			const slot = slots?.[id];
			const title = id === 3 ? "Sandbox" : `Journey ${id + 1}`;
			const detail =
				!slot || slot.empty
					? "Empty"
					: slot.ending
						? slot.ending.replaceAll("_", " ")
						: `${slot.discovered} sites · ${slot.finds} finds`;
			return button(`${title} · ${detail}`, () => {
				if (replace)
					page(
						"All story slots occupied",
						`Replace ${title}?`,
						"Beginning the new journey will erase this save. Your other journeys will stay intact.",
						button("Choose traveler and replace", () => play(id)),
						button("Cancel", () => journeys(true)),
					);
				else if (id !== 3 && (!slot || slot.empty)) play(id);
				else load(id);
			});
		});
		page(
			"The road so far",
			replace ? "Choose a journey to replace" : "Saved Journeys",
			replace
				? "All three story slots are occupied."
				: "Choose a journey or explore freely in the sandbox.",
			...choices,
			...(replace ? [] : options.backups?.(hasSave) ?? []),
		);
	}
	const start = button("New Journey", () => {
		const free = [0, 1, 2].find((i) => !slots?.[i] || slots[i].empty);
		if (free === undefined) journeys(true);
		else play(free);
	});
	const cont = button("Continue", () => {
		const investigation = INVESTIGATION_DEFS.find(
			(d) => d.id === save.trackedInvestigation,
		);
		const recent = save.events.findLast(
			(e) => e.visibility === "public" && e.summary,
		);
		const appearance = TRAVELER_ARCHETYPES.find(
			(a) => a.id === save.appearanceId,
		)?.title;
		const location = zoneLabel(save.x, save.z, save.floorId);
		const focus = save.sandbox
			? "Free exploration"
			: save.ending
				? save.ending.replaceAll("_", " ")
				: investigation?.title || "Your investigation";
		const lead = element(
			"p",
			save.ending ? save.endingEpilogue : save.lead,
			"rf-next-lead",
		);
		const clue = save.evidence.findLast(
			(item) => item.investigationId === save.trackedInvestigation,
		);
		const recap =
			(!save.ending && clue?.summary) ||
			recent?.summary ||
			`You’ve discovered ${save.discoveredLocations.length} places and collected ${save.discoveredFinds.length} finds.`;
		page(
			`${save.travelerName} · ${appearance} · ${location}`,
			focus,
			recap,
			lead,
			button("Resume journey", resume),
		);
	});
	cont.id = "continue";
	cont.disabled = !hasSave;
	(hasSave ? cont : start).className = "primary";
	const links = element("div", "", "rf-title-links");
	links.append(
		button("Settings", settings),
		button("Credits", () =>
			page(
				"ROOTFALL",
				"Credits",
				options.backups ? "An original single-player adventure built with Three.js, InkJS and Web Audio. Your journeys live in IndexedDB on this device. The browser simulates guild messages and workshop permissions locally. Export backups from Saved Journeys." : "An original single-player adventure with hand-built voxel scenery, procedural textures and Web Audio.\n\nThree.js renders the kingdom. InkJS brings its memories to life. Node.js and SQLite keep your journeys.\n\nThe investigation system uses Zod, MCP and A2A. AI Town inspired the separation between the world simulation and its agents.",
			),
		),
	);
	section.append(
		start,
		cont,
		button("Saved Journeys", () => journeys()),
		button("What is ROOTFALL?", () => chapter(0)),
		links,
	);
	cover.classList.toggle("rf-still", !moving);
	return () => moving && !dialog.open && !document.hidden;
}

// The title borrows real locations. Only the camera and decorative actors move.
export function titleReel(
	cover: HTMLElement,
	playing: () => boolean,
	bell: (final: boolean) => void,
) {
	const scenes = [
		{ x: 0, z: 56, height: 1, zoom: 12, angle: 0.52, label: "Roadside Camp" },
		{
			x: 0,
			z: 7,
			height: 0.8,
			zoom: 17,
			angle: 0.42,
			label: "Whispering Village",
		},
		{
			x: 0,
			z: 35.1,
			height: 1,
			zoom: 11,
			angle: 0.76,
			label: "Lantern Bridge",
		},
		{ x: 0, z: -27, height: 14.5, zoom: 13, angle: 0.28, label: "Clock Tower" },
	];
	const shade = element("div", "", "rf-reel-fade");
	const mist = element("div", "", "rf-reel-mist");
	const caption = element("div", "", "rf-reel-label");
	cover.prepend(shade, mist);
	cover.append(caption);
	let index = 0,
		time = 1,
		tolls = 0;
	return (dt: number) => {
		const active = playing();
		if (active) time += dt;
		const length = index === 3 ? 16 : 10;
		if (time >= length) {
			time = 0;
			index = (index + 1) % scenes.length;
			tolls = 0;
		}
		const shot = scenes[index];
		if (index === 3 && tolls < 13 && time >= 1 + tolls * 1.02) {
			tolls++;
			bell(tolls === 13);
		}
		const label = tolls
			? `${shot.label}  ·  ${tolls === 13 ? "XIII" : tolls}`
			: shot.label;
		if (caption.textContent !== label) caption.textContent = label;
		shade.style.opacity = String(
			active ? Math.max(0, 1 - Math.min(time, length - time) / 0.85) : 0,
		);
		const t = time / length;
		return {
			...shot,
			index,
			time,
			tolls,
			angle: shot.angle - 0.24 * t,
			zoom: shot.zoom - 1.6 * t,
		};
	};
}
