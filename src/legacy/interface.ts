import { campaign } from "./content.ts";
import { clues } from "./geography.ts";
import { drawAtlas } from "./atlas.ts";
import { skills, regions } from "./content.ts";
import {
	bindingLabels,
	defaultBindings,
	loadBindings,
	saveBindings,
	type BindingKey,
} from "./controls.ts";
import { places, type State } from "./world.ts";
import { modes } from "./modes.ts";
import { sight } from "./sight.ts";
type Show = (role: string, title: string, body: string) => void;
type Option = (label: string, fn: () => void) => void;
const defaults = {
	resolution: 0.75,
	sensitivity: 1,
	volume: 0.45,
	music: 0.65,
	speech: false,
};
export const bindings = loadBindings();
function loadSettings() {
	try {
		const raw = localStorage.getItem("rootfall.settings");
		if (raw) {
			const parsed = JSON.parse(raw) as Partial<typeof defaults>;
			return {
				resolution: [0.5, 0.75, 1].includes(Number(parsed.resolution))
					? Number(parsed.resolution)
					: defaults.resolution,
				sensitivity: [0.6, 1, 1.6].includes(Number(parsed.sensitivity))
					? Number(parsed.sensitivity)
					: defaults.sensitivity,
				volume: [0, 0.2, 0.45, 0.8].includes(Number(parsed.volume))
					? Number(parsed.volume)
					: defaults.volume,
				music: [0, 0.35, 0.65, 1].includes(Number(parsed.music))
					? Number(parsed.music)
					: defaults.music,
				speech: Boolean(parsed.speech),
			};
		}
	} catch {
		/* Private browsing may restrict storage. */
	}
	return { ...defaults };
}
function saveSettings() {
	try {
		localStorage.setItem("rootfall.settings", JSON.stringify(settings));
	} catch {
		/* Ignore storage errors. */
	}
}
export const settings = loadSettings();
const skillLore = [
	"Knowledge · Search scrolls and trace provenance",
	"Investigation · Step through recorded event echoes",
	"Authorization · Inspect roles and tool allowlists",
	"Agent network · Follow recorded A2A dispatches",
	"Memory · Browse timestamped NPC echoes",
	"Evaluation · Compare models in the Mirror",
	"Defense · Block reputation loss on failed rulings",
];
export function ui(
	state: () => State,
	show: Show,
	option: Option,
	close: () => void,
	request: (
		op: string,
		id: number,
		q?: string,
	) => Promise<{
		line: string;
		edges: [string, string][];
		results: string[];
		active: number;
		balances: string[];
		slots?: {
			id: number;
			empty: boolean;
			chapter: number;
			region: number;
			ending: string;
			sandbox: boolean;
		}[];
	}>,
	resize: () => void,
	stageScroll?: (title: string, body: string, links: string[]) => Promise<void>,
) {
	const go = async (op: string, id: number) => {
		await request(op, id);
		close();
	};
	function atlas() {
		const s = state();
		show(
			"Kingdom roads · M",
			"Atlas of Rootfall",
			s.sandbox
				? "Sandbox · all roads open"
				: s.ending ||
						`${clues[campaign[s.chapter]?.region ?? 0]} Visit a place on foot to bind its waygate.`,
		);
		const grid = drawAtlas(s, (id) => void go("travel", id));
		document.querySelector("#body")?.append(grid);
	}
	function hall() {
		modes(
			show,
			option,
			async (id) => (await request("benchmark", id)).line,
			() => void go("slot", 3),
			stageScroll,
		);
	}
	function vision() {
		sight(state(), show, option, (q) => request("query", 0, q), hall);
	}
	function character() {
		const s = state();
		const points = Math.floor(s.xp / 100) - s.skills.length;
		show(
			`Level ${1 + Math.floor(s.xp / 200)} · ${s.xp} XP`,
			"Investigation arts",
			`${points} unspent points. Earn a point every 100 XP.\n\n${skills.map((k, i) => `${s.skills.includes(k) ? "◆" : "◇"} ${k} — ${skillLore[i]}`).join("\n")}`,
		);
		skills.forEach((k, i) => {
			if (!s.skills.includes(k) && points > 0)
				option(`Learn ${k}`, async () => {
					await request("skill", i);
					character();
				});
		});
		option(`Known · ${s.skills.join(", ") || "True Sight"}`, vision);
		option("Standing", () =>
			show(
				`Dawn ${s.factions[0]} · Dusk ${s.factions[1]}`,
				"Letters of standing",
				s.rep
					.map((r, i) => (r ? `${places[i].name}  ${r}` : ""))
					.filter(Boolean)
					.concat(s.rumors)
					.join("\n") || "The courts have yet to hear your name.",
			),
		);
		option("Pack & trade", () =>
			show(
				`Purse · ${s.coins}`,
				"Relics",
				s.items.concat(s.transactions).join("\n") || "Empty",
			),
		);
		option("Achievements", () =>
			show(
				`Paths walked · ${s.visited.length} / 9`,
				"Hall of deeds",
				[
					s.flag ? "Keeper of the Seal" : "",
					s.clue ? "Well wanderer" : "",
					s.items.includes("Star atlas") ? "Star cartographer" : "",
					s.ending,
				]
					.filter(Boolean)
					.join("\n") || "Journey just begun.",
			),
		);
	}
	function controls() {
		show(
			"Settings",
			"Sight & sound",
			"Hold Shift to sprint. M opens the atlas, P pauses, F interacts. Voice controls use your browser. Speech services may send audio or dialogue to a provider.",
		);
		for (const [name, k, values] of [
			["Graphics", "resolution", [0.5, 0.75, 1]],
			["Turn rate", "sensitivity", [0.6, 1, 1.6]],
			["SFX / Master", "volume", [0, 0.2, 0.45, 0.8]],
			["Music", "music", [0, 0.35, 0.65, 1]],
		] as const) {
			option(
				`${name} · ${k === "resolution" ? ["Low", "Medium", "High"][(values as readonly number[]).indexOf(settings[k])] : settings[k]}`,
				() => {
					settings[k] =
						values[
							((values as readonly number[]).indexOf(settings[k]) + 1) %
								values.length
						];
					saveSettings();
					resize();
					controls();
				},
			);
		}
		option(`Read dialogue · ${settings.speech ? "On" : "Off"}`, () => {
			settings.speech = !settings.speech;
			saveSettings();
			controls();
		});
		option("Key bindings", () => {
			show(
				"Controls · Gamepad ready",
				"Key bindings",
				"Select an action, then press any key to rebind. Gamepad sticks, D-pad, A/B/X/Y, Start and Select work automatically.",
			);
			for (const key of Object.keys(defaultBindings) as BindingKey[]) {
				option(
					`${bindingLabels[key]} · [${bindings[key].toUpperCase()}]`,
					() => {
						show(
							"Rebind key",
							bindingLabels[key],
							`Press a new key for ${bindingLabels[key]} (Esc to cancel).`,
						);
						const onKey = (ev: KeyboardEvent) => {
							ev.preventDefault();
							window.removeEventListener("keydown", onKey, true);
							if (ev.key !== "Escape") {
								bindings[key] = ev.key.toLowerCase();
								saveBindings(bindings);
							}
							controls();
						};
						window.addEventListener("keydown", onKey, true);
					},
				);
			}
			option("Reset defaults", () => {
				Object.assign(bindings, defaultBindings);
				saveBindings(bindings);
				controls();
			});
			option("Back", controls);
		});
		option("Back", menu);
	}
	function menu() {
		show(
			"Rootfall · Single player",
			"The Kingdom of Agents",
			"A forged seal. A voice in the moonstone. Twelve trials stand between the villages and the long winter.",
		);
		option("Continue", close);
		option("Save slots", async () => {
			const { active, slots } = await request("query", 0, "");
			show(
				"Automatic saves",
				"Choose a journey",
				"Empty slots begin a new journey. To start over in a used slot, choose Restart journey in the journal.",
			);
			for (let i = 0; i < 4; i++) {
				const info = slots?.[i];
				const summary =
					!info || info.empty
						? "Empty"
						: info.ending
							? "Complete"
							: info.sandbox
								? `Open · ${regions[info.region] || "Village"}`
								: `Ch. ${Math.min(12, info.chapter + 1)} · ${regions[info.region] || "Village"}`;
				option(
					`${active === i ? "◆ " : ""}${i === 3 ? "Sandbox" : `Story ${i + 1}`} · ${summary}`,
					() => void go("slot", i),
				);
			}
			option("Back", menu);
		});
		option("Kingdom map", atlas);
		option("Character", character);
		option("Hall of Trials", hall);
		option("Settings", controls);
		option("Model allowances", async () => {
			const info = await request("query", 0, "");
			show(
				"Server budget · UTC day",
				"Model allowances",
				info.balances.length
					? info.balances.join("\n") +
							"\n\nLocal counters only. Failed attempts can reserve tokens. Check provider billing and limits separately."
					: "Offline guide · no configured providers. No API calls needed.",
			);
			option("Back", menu);
		});
	}
	return { menu, atlas, vision, character, hall };
}

type Dictation = {
	start: () => void;
	stop: () => void;
	onresult: (e: { results: { transcript: string }[][] }) => void;
	onerror: () => void;
	onend: () => void;
};
export function microphone(field: HTMLInputElement) {
	const w = window as unknown as Record<string, new () => Dictation>;
	const Voice = w.SpeechRecognition || w.webkitSpeechRecognition;
	if (!Voice) return;
	const b = document.createElement("button");
	b.type = "button";
	b.textContent = "Hold to dictate";
	b.title = "Your browser may process speech online. Review before sending.";
	let active: Dictation | undefined;
	b.onpointerdown = (e) => {
		if (active) return;
		b.setPointerCapture(e.pointerId);
		const voice = new Voice();
		active = voice;
		b.textContent = "Listening…";
		voice.onresult = (event) => {
			field.value = event.results[0][0].transcript.slice(0, 240);
		};
		voice.onerror = () => {
			b.textContent = "Voice unavailable";
		};
		voice.onend = () => {
			active = undefined;
			if (b.textContent === "Listening…") b.textContent = "Hold to dictate";
		};
		voice.start();
	};
	b.onpointerup = b.onpointercancel = () => active?.stop();
	field.parentElement?.append(b);
}
