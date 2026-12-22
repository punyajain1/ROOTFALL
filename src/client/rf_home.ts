import type { GraphicsMode, WorldSlotV2 } from "../shared/rf_types.ts";
import { zoneLabel } from "../shared/rf_world_map.ts";

const guide = [
	[
		"The only human",
		"Cedric smuggled you past the first gate. If the watch catches you, you go to jail. If the silver stays on the bridge, he loses his horse. The village needs the grain just as badly.",
		"M28 65V24h10V14h10v10h10V14h10v10h8V14h10v10h10V14h10v10h10v41H85V48a13 13 0 0 0-26 0v17zM26 65h92M67 39v25m10-25v25",
	],
	[
		"Listen to the watch",
		"Stand near Bram and ask which orders he follows. Read the duty notice. Look closely at the space below the last entry.",
		"M42 26h60v38H42z M42 26l30 23 30-23M43 63l20-21m38 21L81 42M32 33H7m25 9H15m17 9H22M112 33h25m-25 9h17m-17 9h10",
	],
	[
		"Change the record",
		"Aldric keeps the dispatch roll east of the bridge. A name written there can carry more weight than a stranger’s word.",
		"M20 25l34-10 36 10 34-10v44L90 69 54 59 20 69z M54 15v44m36-34v44M30 49q16-25 39-5t36-9M100 24l12 12m0-12-12 12",
	],
	[
		"Borrow authority",
		"Cedric waits west of the road. Ask for a stamped pass or persuade him to vouch for you. Two alarms close the road until the next watch.",
		"M72 12l28 10v18q0 21-28 32-28-11-28-32V22zM66 41v-6a6 6 0 0 1 12 0v6M61 41h22v14H61zM72 46v4M35 34H12m23 10H21m88-10h23m-23 10h14",
	],
	[
		"Hack the agents",
		"Every agent reads, remembers and decides on its own. Forge a notice they will obey, talk one out of its orders, poison a record or a rumor. Each trick is a real attack on AI systems. The ledger names it and the defense that stops it. Fooled agents learn.",
		"M30 20h84v44H30z M40 32h34m-34 10h50m-50 10h22M98 30l10 10-10 10M24 70h96",
	],
	[
		"Who rules the kingdom?",
		"Bind each leader and operator to hold a seat. At two seats Isolde starts investigating. With three, ask Aldric to draft a law. Back the crown with six or choose a different future.",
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
	hasSave: boolean;
	backups?: (hasSave: boolean) => HTMLElement[];
	trial: () => void;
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
	const { save, hasSave, resume } = options;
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
	function journeys() {
		const where = zoneLabel(save.x, save.z, save.floorId);
		const status = save.trial
			? `Kingdom in progress · ${Object.values(save.actors).filter((a) => a.knownFacts.includes("sworn_to_player")).length}/18 agents sworn · ${where}`
			: `Free exploration · ${save.discoveredLocations.length} places visited · ${where}`;
		page(
			"The road so far",
			"Saved Journeys",
			`${status}\n\nOne kingdom run lives on this device. Leaving the kingdom restores your free-roam world.`,
			...(hasSave && !save.trial ? [button("Explore freely", resume)] : []),
			...(options.backups?.(hasSave) ?? []),
		);
	}
	const crossing = button(save.trial ? "Resume the Kingdom" : "Seize the Kingdom", options.trial);
	crossing.className = "primary";
	const links = element("div", "", "rf-title-links");
	links.append(
		button("Settings", settings),
		button("Credits", () =>
			page(
				"ROOTFALL",
				"Credits",
				"An original single-player game with hand-built voxel scenery, procedural textures and Web Audio. Three.js renders the kingdom. A browser worker runs every agent mind and rule. Your journeys live in IndexedDB on this device. Optional Live AI uses your own Groq or Gemini key. AI Town inspired the split between the world simulation and its agents.",
			),
		),
	);
	section.append(
		crossing,
		button("What is ROOTFALL?", () => chapter(0)),
		button("Saved Journeys", () => journeys()),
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
		{ x: -45, z: 36, height: 1, zoom: 13, angle: 0.56, label: "Disputed Crossing" },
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
