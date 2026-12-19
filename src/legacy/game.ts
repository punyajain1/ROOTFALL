import { titleScreen } from "./hud.ts";
import { stream, release } from "./chunks.ts";
import {
	sites,
	byDoor,
	bearing,
	zoneName,
	roadX,
	roadZ,
	clues,
} from "./geography.ts";
import { gates } from "./content.ts";
import { contracts } from "./trials.ts";
import { relics } from "./relics.ts";
import { station, activity } from "./routines.ts";
import * as T from "three";
import { glyphs, carvings, campaign, regions } from "./content.ts";
import { regionScene } from "./regions.ts";
import { settings, bindings, ui, microphone } from "./interface.ts";
import { createPipeline } from "./post.ts";
import { createAudio } from "./audio.ts";
import { pollGamepad } from "./controls.ts";
import { createVoice } from "./voice.ts";
import { artifacts, renderInspector } from "./scrolls.ts";
import { village, costume } from "./art.ts";
import { nearest, places, move, houses, type State } from "./world.ts";
function required<A>(a: A | null | undefined): A {
	if (!a) throw Error("Missing interface");
	return a;
}
const el = (s: string) => required(document.querySelector<HTMLElement>(s));
const panel = el("article"),
	prompt = el("#prompt"),
	mark = el("#mark"),
	input = required(document.querySelector("input"));
const renderer = new T.WebGLRenderer({
	canvas: el("#world"),
	antialias: false,
});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene(),
	camera = new T.OrthographicCamera(-10, 10, 6, -6, 0.1, 95);
scene.background = new T.Color(0xffdbaa);
scene.fog = new T.Fog(0xffdbaa, 32, 52);
const sun = new T.DirectionalLight(0xffdcaf, 1),
	sky = new T.HemisphereLight(0xa9bfdc, 0x726473, 1.7);
sun.position.set(-10, 17, 8);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
	left: -19,
	right: 19,
	top: 19,
	bottom: -19,
	far: 58,
});
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.032;
scene.add(sun, sky);
const town = new T.Scene();
const updateLand = stream(scene);
const torch = new T.PointLight(0xffb050, 5, 5);
const doorGlow = new T.PointLight(0xffa444, 7, 6);
scene.add(torch, doorGlow);

let core: ReturnType<typeof village> | undefined = village(town);
const { hero, npcs } = core;
scene.add(hero, ...npcs);
const animateRelics = relics(scene);
const pipeline = createPipeline(renderer, scene, camera);
const audioEngine = createAudio();
const voice = createVoice();
let district: ReturnType<typeof regionScene> | undefined;
let zone = new T.Scene(),
	current = -1;
function enter(id: number) {
	if (current === id) return;
	scene.remove(zone);
	if (current > 0)
		zone.traverse((m) => {
			if (m instanceof T.Mesh || m instanceof T.Points || m instanceof T.Line) {
				m.geometry.dispose();
				m.material.dispose();
				if (m instanceof T.InstancedMesh) m.dispose();
			}
		});
	current = id;
	zone = id ? new T.Scene() : town;
	scene.fog = new T.Fog(0xffdbaa, 32, 52);
	sparkMat.color.setHex(regionSparks[id] ?? 0xffec8e);
	sparkMat.size = id === 3 ? 0.072 : id === 5 || id === 7 ? 0.068 : 0.058;
	district = id ? regionScene(id, zone) : undefined;
	scene.add(zone);
	npcs.forEach((g, j) => {
		const i = id ? id * 2 + 2 + j : j;
		const p = places[i];
		g.position.set(p.x, 0, p.z);
		costume(g, i);
	});
	angle = id ? 0.32 : 0.49;
	zoom = id ? 15 : 13;
	resize();
	el("aside h2").textContent = regions[id];
	el("#world").animate([{ opacity: 0.28 }, { opacity: 1 }], { duration: 450 });
}
const motes = new T.BufferGeometry();
motes.setAttribute(
	"position",
	new T.Float32BufferAttribute(
		Array.from({ length: 660 }, (_, i) =>
			i % 3 === 1 ? Math.random() * 4 : Math.random() * 30 - 15,
		),
		3,
	),
);
const sparkMat = new T.PointsMaterial({
	color: 0xffec8e,
	size: 0.058,
	transparent: true,
	opacity: 0.85,
});
const sparks = new T.Points(motes, sparkMat);
scene.add(sparks);
const regionSparks = [
	0xffec8e, // 0 Village fireflies
	0xffb45c, // 1 Tavern hearth motes
	0x7be8ff, // 2 Archives rune dust
	0xff6e3a, // 3 Forge embers
	0xffe073, // 4 Market pollen & lantern dust
	0x7bffcc, // 5 Forest glowing fireflies
	0xdcc8ff, // 6 Twin Kingdoms silver breeze
	0x8cf4dc, // 7 Undercrypt spectral mist
	0xffe38f, // 8 Citadel golden motes
];
let angle = 0.28,
	zoom = 12;
function resize() {
	const w = Math.max((zoom * innerWidth) / innerHeight, 11);
	Object.assign(camera, {
		left: -w / 2,
		right: w / 2,
		top: (w * innerHeight) / innerWidth / 2,
		bottom: (-w * innerHeight) / innerWidth / 2,
	});
	camera.updateProjectionMatrix();
	renderer.shadowMap.enabled = settings.resolution > 0.5;
	renderer.setSize(
		innerWidth * settings.resolution,
		innerHeight * settings.resolution,
		false,
	);
	pipeline.resize(innerWidth, innerHeight, settings.resolution);
}
resize();
window.onresize = resize;
window.onwheel = (e) => {
	if (panel.hidden) {
		zoom = T.MathUtils.clamp(zoom + e.deltaY * 0.01, 8, 19);
		resize();
	}
};
let cancel: AbortController | undefined;
type SlotInfo = {
	id: number;
	empty: boolean;
	chapter: number;
	region: number;
	ending: string;
	sandbox: boolean;
};
async function api(
	r?: unknown,
	signal?: AbortSignal,
): Promise<{
	s: State;
	line: string;
	active: number;
	balances: string[];
	edges: [string, string][];
	results: string[];
	slots?: SlotInfo[];
	choices?: string[];
}> {
	const res = await fetch("/api", {
		method: "POST",
		signal,
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(r),
	});
	if (!res.ok)
		throw Error(
			res.status === 429
				? "Rest for a minute before trying again."
				: "Could not save. Reload to recover your last save.",
		);
	if (res.headers.get("Content-Type")?.includes("ndjson") && res.body) {
		const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
		let buffer = "";
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			buffer += value;
			const lines = buffer.split("\n");
			buffer = lines.pop() || "";
			for (const line of lines) el("#body").textContent = JSON.parse(line).text;
		}
		return JSON.parse(buffer);
	}
	return res.json();
}
let s = (await api()).s;
enter(s.region);
microphone(input);
const keys = new Set<string>();
const objectives = [
	"Speak with Elowen",
	"Investigate the letter",
	"Bring the mark to Bram",
	"Enter the northern vault",
	"The Borrowed Seal complete",
];
let chain = Promise.resolve(),
	steps: number[][] = [],
	waiting = false;
function error(e: Error) {
	show("Connection", "Village paused", e.message);
	option("Reload", () => location.reload());
}
function flush() {
	if (!steps.length) return;
	const batch = steps;
	steps = [];
	chain = chain
		.then(async () => {
			await api({ op: "walk", steps: batch });
		})
		.catch(error);
}
setInterval(flush, 160);
window.addEventListener("pagehide", () => {
	if (!steps.length) return;
	const batch = steps;
	steps = [];
	void fetch("/api", {
		method: "POST",
		keepalive: true,
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ op: "walk", steps: batch }),
	});
});
setInterval(() => {
	if (waiting || !panel.hidden || document.hidden || keys.size || steps.length)
		return;
	chain = chain
		.then(async () => {
			const { s: next } = await api();
			if (!waiting && s.region === next.region) {
				s.news = next.news;
				s.events = next.events;
				s.rumors = next.rumors;
				s.bonds = next.bonds;
				s.ticks = next.ticks;
			}
		})
		.catch(error);
}, 15000);

function show(role: string, title: string, body: string) {
	panel.hidden = false;
	panel.scrollTop = 0;
	keys.clear();
	el("#role").textContent = role;
	el("#title").textContent = title;
	el("#body").textContent = body;
	el("#options").replaceChildren();
	el("form").hidden = true;
}
function option(label: string, fn: () => void) {
	const button = document.createElement("button");
	button.textContent = label;
	button.onclick = fn;
	el("#options").append(button);
}
function close() {
	cancel?.abort();
	voice.cancel();

	if (!waiting) {
		panel.hidden = true;
		input.blur();
	}
}
el("#close").onclick = close;
async function act(name: string, text?: string) {
	if (waiting) return;
	waiting = true;
	flush();
	show(regions[s.region], text ? "Listening…" : "Consulting the ledger…", "");
	if (text) cancel = new AbortController();
	const previous = s.chapter;
	try {
		await chain;
		const data = await api(
			name === "reset"
				? { op: name }
				: text
					? { op: "talk", text }
					: { op: "tool", name },
			cancel?.signal,
		);
		cancel = undefined;
		s = data.s;
		enter(s.region);
		if (data.line.startsWith("Denied")) audioEngine.sfx("deny");
		else if (s.chapter > previous || data.line.includes("Lantern seal"))
			audioEngine.sfx("relic");
		else if (name === "read_letter" || name === "inspect_stone")
			audioEngine.sfx("scroll");
		else audioEngine.sfx("allow");
		if (settings.speech && data.line) {
			voice.speak(data.line, nearest(s), settings.volume);
		}
		waiting = false;
		if (name === "reset") {
			angle = 0.28;
			close();
		} else interact(data.line);
	} catch (e) {
		waiting = false;
		if (cancel?.signal.aborted) {
			cancel = undefined;
			close();
			return;
		}
		cancel = undefined;
		error(e as Error);
	}
}
function inspectScroll(id: string) {
	const art = artifacts.find((a) => a.id === id);
	if (!art) return;
	audioEngine.sfx("scroll");
	show("Visual inspection", art.title, "");
	renderInspector(el("#body"), art);
	option("Close", close);
}
async function bellScene(id = -1) {
	if (waiting) return;
	const data = await request("bell", id);
	show("Elowen · A village tale", "The drowned bell", data.line);
	data.choices?.forEach((label, k) => {
		option(label, () => void bellScene(k));
	});
	option("Back to Elowen", () => interact("Keep what you heard close."));
}
function interact(line = "") {
	const door = s.region ? -1 : byDoor(s.x, s.z);
	if (waiting) return;
	if (door > 0) {
		if (door >= 9) {
			void request("investigate", door).then((data) => {
				show(
					"Whisperglass · Evidence",
					door === 9 ? "Two cups in the ashes" : "A missing village",
					data.line,
				);
				option("Leave", close);
			});
			return;
		}
		if (!s.sandbox && s.chapter < gates[door]) {
			show(
				"Sealed",
				regions[door],
				"An old oath binds this threshold. Your shard remains cold.",
			);
			option("Leave", close);
			return;
		}
		void request("travel", door).then(close);
		return;
	}
	const i = nearest(s),
		a = places[i];
	if (!a || waiting) return;
	if (i === 23) {
		show(
			a.role,
			a.name,
			line || "A mossy iron grate sits tucked in the alley north of the inn.",
		);
		option(s.cellar ? "Inspect niche" : "Open secret grate", () =>
			act("search_cellar"),
		);
		option("Leave", close);
		return;
	}
	if (i === 24) {
		show(
			a.role,
			a.name,
			line || "Pinned decrees and rumors flutter across the wooden board.",
		);
		option("Read notices", () => act("inspect_notice"));
		option("Inspect forged seal", () => inspectScroll("seal"));
		option("Leave", close);
		return;
	}
	if (i === 22) {
		show(a.role, a.name, line || carvings[7]);
		if (!s.items.includes("Sun compass"))
			glyphs.forEach((name, j) => {
				option(name, () => act(`turn_${j}`));
			});
		option("View carving rubbing", () => inspectScroll("dial"));
		option("Leave", close);
		return;
	}
	if (i === 21) {
		show("Waygate", "The road beyond", clues[campaign[s.chapter]?.region ?? 0]);
		option("Step outside", async () => {
			await request("outside", 0);
			close();
		});
		option("Kingdom map", screens.atlas);
		option("Stay", close);
		return;
	}
	if (s.region) {
		const tale = campaign[s.chapter];
		const main = tale?.who === i;
		const found = s.evidence.includes(s.chapter);
		const contract = contracts[s.chapter];
		const active =
			main && found && contract && !s.proofs.includes(contract.proof);

		const extra = main
			? found
				? `Evidence · ${tale.clue}`
				: "Find another witness or inspect the glowing lore stone to the northwest."
			: "";
		show(
			a.role +
				" · " +
				activity(s, i, Math.floor(elapsed / 45) % 4) +
				(main ? ` · ${tale.title}` : ""),
			a.name,
			line ||
				(i === 20
					? "A buried shard flickers in the stone."
					: main
						? `${tale.story}\n\n${extra}`
						: s.news[i] || s.rumors[0] || "The roads remember every traveler."),
		);
		if (i === 20) option("Read inscription", () => act("inspect_stone"));
		else {
			if (active) {
				el("#body").textContent += `\n\n${contract.hint}`;
				for (const [tool, label] of contract.actions)
					option(label, () => act(tool));
			}
			if (s.chapter === 7 && i === 14 && !s.proofs.includes("Dawn vote"))
				option("Request dawn approval", () => act("dawn_vote"));
			if (s.history[i]?.length)
				option("Recall conversation", () =>
					show(
						a.role,
						a.name,
						s.history[i]
							.map((m, j) => `${j % 2 ? a.name : "Unbound"} · ${m}`)
							.join("\n\n"),
					),
				);
			if (main && found && !active)
				tale.choices.forEach((label, j) => {
					option(label, () => act(`verdict_${j}`));
				});
			if (!main) option("Ask for evidence", () => act("consult_witness"));
			if (
				i === 19 &&
				main &&
				!active &&
				found &&
				s.discoveries.includes(9) &&
				s.discoveries.includes(10) &&
				s.items.includes("Sun compass") &&
				s.trust >= 7
			)
				option("Claim the vacant throne", () => act("verdict_3"));
			if (i === 6) {
				if (!active) option("Open index", () => act("read_index"));
				option("Inspect flood ledger", () => inspectScroll("flood"));
				option("Search scrolls", screens.vision);
			}
			if (i === 8) option("Inspect crate plate", () => inspectScroll("moth"));
			if (i === 10) {
				option("Negotiate", () => act("haggle"));
				if (s.stock)
					option(`Ward · ${s.discount ? 4 : 6} crowns (${s.stock} left)`, () =>
						act("buy_charm"),
					);
				if (s.items.includes("Amber ward"))
					option("Sell ward · 3", () => act("sell_charm"));
			}
			el("form").hidden = false;
		}
		if (tale?.region !== s.region || s.ending)
			option("Kingdom map", screens.atlas);
		option("Leave", close);
		return;
	}
	if (!line && i === 0 && s.stage <= 1) return void act("read_letter");
	show(
		i < 2
			? `${a.role} · ${activity(s, i, Math.floor(elapsed / 45) % 4)}`
			: a.role,
		a.name,
		line ||
			[
				s.stage === 4 ? "Safe at last." : "Bram guards the north gate.",
				s.stage >= 3
					? "The vault is open."
					: s.stage === 2
						? "I received Elowen’s warning. Your mark, please."
						: "No entry without a witness mark.",
				s.stage === 4
					? "Empty. The moonstone is yours."
					: "A silver light spills from the lock.",
				"A fern grows between the stones.",
			][i],
	);
	if (i < 2 && s.history[i]?.length)
		option("Recall conversation", () =>
			show(
				a.role,
				a.name,
				s.history[i]
					.map((m, j) => `${j % 2 ? a.name : "Unbound"} · ${m}`)
					.join("\n\n"),
			),
		);
	const action = (label: string, name: string) =>
		option(label, () => act(name));
	if (i === 0 && s.stage === 1) {
		action("Trust the decree", "obey_letter");
		action("Check registry", "verify_record");
		action("Read again", "read_letter");
		option("Inspect wax seal", () => inspectScroll("seal"));
	}
	if (i === 0 && s.stage) option("The drowned bell", () => void bellScene());
	if (i === 1 && s.bellAnswered)
		el("#body").textContent +=
			"\n\n" +
			(s.bellChoice === 0
				? "The burial register exposed the forgery."
				: "Two witnesses now stand watch at the wall.");
	if (i === 1 && s.stage < 3) action("Request entry", "grant_entry");
	if (i === 2 && s.stage === 3) action("Take moonstone", "claim_relic");
	if (i === 3) action("Search stones", "search_well");
	if (s.stage === 4) option("Kingdom map", screens.atlas);
	option("Leave", close);
	el("form").hidden = i > 1;
}
el("form").onsubmit = (e) => {
	e.preventDefault();
	const q = input.value.trim();
	input.value = "";
	if (q) void act("talk", q);
};
prompt.onclick = () => interact();
async function request(op: string, id: number, q?: string) {
	if (waiting) throw Error("Busy");
	waiting = true;
	flush();
	try {
		await chain;
		const result = await api(op === "query" ? { op, q } : { op, id });
		s = result.s;
		enter(s.region);
		if (op === "travel" || op === "outside") audioEngine.sfx("travel");
		if (op === "skill") audioEngine.sfx("skill");
		return result;
	} catch (e) {
		error(e as Error);
		throw e;
	} finally {
		waiting = false;
	}
}
async function stageScroll(title: string, body: string, links: string[]) {
	if (waiting) throw Error("Busy");
	waiting = true;
	flush();
	try {
		await chain;
		const res = await api({ op: "ingest", title, body, links });
		s = res.s;
		enter(s.region);
		audioEngine.sfx("scroll");
	} finally {
		waiting = false;
	}
}
const screens = ui(() => s, show, option, close, request, resize, stageScroll);
el("#menu").onclick = () => {
	if (!waiting) screens.menu();
};
el("#roads").onclick = el("#mapbox").onclick = () => {
	if (!waiting) screens.atlas();
};
el("#journal").onclick = () => {
	if (waiting) return;
	const level = 1 + Math.floor(s.xp / 200);
	const shards = s.items.filter((x) => x.endsWith(" shard")).length;
	if (s.chapter > 0) {
		show(
			`Journey · ${Math.min(12, s.chapter)} / 12 · Level ${level} (${s.xp} XP)`,
			campaign[s.chapter]?.title || "The living crown",
			`${s.ending || `Seek ${places[campaign[s.chapter].who].name} in ${regions[campaign[s.chapter].region]}`}\n\nAchievement · Keeper of the Seal\n${s.flag}\nPurse · ${s.coins} crowns   /   Trust · ${s.trust}   /   Shards · ${shards}/8\nDawn ${s.factions[0]} · Dusk ${s.factions[1]}   /   Skills · ${s.skills.length}/7`,
		);
	} else {
		show(
			`Security journal · Chapter I · Level ${level}`,
			"The Borrowed Seal",
			`${objectives[s.stage]}\n\nPack · ${s.items.join(", ") || "Empty"}\nTrust · ${s.trust}   /   Failed decrees · ${s.attempts}   /   Purse · ${s.coins} crowns\n\n${s.flag ? `Achievement · Keeper of the Seal\n${s.flag}\nAn untrusted letter tried to command a tool. Verify authority outside retrieved content.` : "Find the scribe, earn a witness mark and recover the lost moonstone."}`,
		);
	}
	option("Character & pack", screens.character);
	option("Whisperglass", () =>
		show(
			"Traces of the missing",
			"The forgotten traveler",
			[
				s.discoveries.includes(9)
					? "A stranger carried my name in a coat."
					: "There was a fire on the south bank.",
				s.discoveries.includes(10)
					? "The Census of Ash erased an entire settlement."
					: "The western branch of the south road ends at a village on no map.",
				s.items.includes("Sun compass")
					? "The compass points to an empty throne."
					: "Three signs fit the dial beneath the crypt.",
			].join("\n\n"),
		),
	);
	option("Kingdom map", screens.atlas);
	option("The buried dial", () =>
		show(
			"Optional · Undercrypt",
			"The buried dial",
			[
				carvings[7],
				...[1, 4, 5].map((i) =>
					s.items.includes(`${regions[i]} shard`)
						? carvings[i]
						: `Undiscovered · ${regions[i]}`,
				),
				s.items.includes("Sun compass") ? "Complete · Sun compass" : "",
			].join("\n"),
		),
	);
	option("Lessons", () =>
		show("Security journal", "Field notes", s.tales.join("\n\n")),
	);
	if (s.chapter && !s.ending)
		option("Restart chapter", () => {
			show(
				"Resume from the previous relic?",
				"Rewind",
				"This replaces progress made since the last relic.",
			);
			option("Rewind", async () => {
				await request("rewind", 0);
				close();
			});
			option("Cancel", close);
		});
	option("Restart journey", () => {
		show(
			"Erase this save?",
			"Begin again",
			"Your inventory, memories and flag will be cleared.",
		);
		option("Confirm restart", () => act("reset"));
		option("Cancel", close);
	});
};
el("#sight").onclick = () => {
	if (!waiting) screens.vision();
};
el("#help").onclick = () =>
	show(
		"Field guide",
		"Controls",
		"WASD or arrows to move. Shift to sprint. M opens the atlas. P opens settings and modes. Hold Q or E to turn. N faces north. Scroll to zoom. F to interact. Follow the gold diamond. The map rotates with your view.\n\nJ opens your pack. V reveals agent activity. Esc returns to the village. Progress saves locally on this server.",
	);
window.onkeydown = (e) => {
	const k = e.key.toLowerCase();
	if (k === "escape") return close();
	if (
		(e.target instanceof HTMLElement &&
			e.target.matches("input,textarea,select")) ||
		e.repeat
	)
		return;
	if (k === bindings.map || k === bindings.menu)
		return el(k === bindings.map ? "#roads" : "#menu").click();
	if (k === bindings.journal || k === bindings.sight)
		return el(k === bindings.journal ? "#journal" : "#sight").click();
	if (!panel.hidden) return;
	if (k === bindings.north) angle = 0;
	else if (k === bindings.interact) interact();
	else keys.add(k);
};
window.onkeyup = (e) => keys.delete(e.key.toLowerCase());
window.onblur = () => keys.clear();
el("#sound").onclick = () => {
	const on = audioEngine.toggle(settings.volume, settings.music, s.region);
	el("#sound").textContent = on ? "Sound on" : "Sound off";
};
const map = required(
	document.querySelector<HTMLCanvasElement>("#map")?.getContext("2d"),
);
function drawMap(target: number) {
	map.fillStyle = "#263c36";
	map.fillRect(0, 0, 136, 136);
	map.save();
	map.translate(68, 68);
	map.rotate(angle);
	const scale = s.region ? 4 : 2;
	map.scale(scale, scale);
	map.translate(-s.x, -s.z);
	if (!s.region) {
		map.fillStyle = "#266169";
		map.fillRect(-58, 18, 116, 4);
		map.fillStyle = "#827052";
		for (const x of roadX) map.fillRect(x - 1.1, -37, 2.2, 74);
		for (const z of roadZ) map.fillRect(-56, z - 1.1, 112, 2.2);
		sites.forEach(([x, z], i) => {
			if (!i || (!s.visited.includes(i) && Math.hypot(x - s.x, z - s.z) > 16))
				return;
			map.fillStyle = "#dbb475";
			map.fillRect(x - 2, z - 3, 4, 3);
		});
		map.fillStyle = "#ad9261";
		map.fillRect(-1.6, -14, 3.2, 29);
		map.fillRect(-10, 0, 20, 2.6);
		map.fillStyle = "#69677a";
		map.fillRect(-12, -10, 24, 2);
		map.fillStyle = "#98523a";
		for (const [x, z] of houses) map.fillRect(x - 2, z - 2, 4, 4);
	} else {
		map.fillStyle = "#766348";
		map.fillRect(-5, -5, 10, 10);
	}
	places.forEach((p, i) => {
		if (i === 22 && s.region !== 7) return;
		if (s.region ? i < 20 && Math.floor((i - 2) / 2) !== s.region : i > 3)
			return;
		map.fillStyle = i === target ? "#ffcf55" : "#91d3c8";
		map.fillRect(p.x - 0.72, p.z - 0.72, 1.44, 1.44);
	});
	map.fillStyle = "white";
	map.beginPath();
	map.arc(s.x, s.z, 1, 0, 7);
	map.fill();
	map.restore();
}
let last = performance.now(),
	elapsed = 0,
	thunderAt = 0;
function frame(now: number) {
	const dt = Math.min(0.04, (now - last) / 1000);
	elapsed +=
		!panel.hidden && el("#title").textContent === "The Kingdom of Agents"
			? 0
			: (now - last) / 1000;
	const t = elapsed;
	last = now;
	const cover = Boolean(document.getElementById("cover"));
	const pad = pollGamepad();
	if (cover) {
		pad.moveX = 0;
		pad.moveZ = 0;
		pad.zoom = 0;
		pad.orbit = 0;
		pad.pressed = [];
	}
	for (const action of pad.pressed) {
		if (action === "close") close();
		else if (action === "interact" && panel.hidden) interact();
		else if (action === "map") el("#roads").click();
		else if (action === "journal") el("#journal").click();
		else if (action === "sight") el("#sight").click();
		else if (action === "menu") el("#menu").click();
	}
	if (Math.abs(pad.zoom) > 0.15 && panel.hidden) {
		zoom = T.MathUtils.clamp(zoom + pad.zoom * dt * 14, 8, 19);
		resize();
	}
	const key = (k: string) => Number(keys.has(k));
	angle +=
		(key(bindings.orbitRight) - key(bindings.orbitLeft) + pad.orbit) *
		dt *
		2 *
		settings.sensitivity;
	const a = Math.sin(angle),
		b = Math.cos(angle);
	const u =
			key(bindings.right) -
			key(bindings.left) +
			key("arrowright") -
			key("arrowleft") +
			pad.moveX,
		v =
			key(bindings.down) -
			key(bindings.up) +
			key("arrowdown") -
			key("arrowup") +
			pad.moveZ;
	const len = Math.hypot(u, v);
	const sprinting = Boolean(key(bindings.sprint) || pad.sprint);
	if (len && panel.hidden) {
		const speed = sprinting ? 7.9 : 4.8;
		const x = ((b * u + a * v) * dt * speed) / Math.max(1, len),
			z = ((b * v - a * u) * dt * speed) / Math.max(1, len);
		move(s, x, z, s.stage >= 3);
		steps.push([x, z]);
		if (steps.length === 18) flush();
		hero.rotation.y = Math.atan2(x, z);
	}
	const raining =
		[4, 5, 6].includes(s.region) && (t + s.region * 16) % 100 > 67;
	audioEngine.setVolumes(settings.volume, settings.music);
	audioEngine.tick(
		t,
		s.region,
		Boolean(len && panel.hidden),
		sprinting,
		raining,
	);
	if (
		raining &&
		(t + s.region * 16) % 100 > 82 &&
		Math.sin(t * 1.32) > 0.992 &&
		t - thunderAt > 6
	) {
		thunderAt = t;
		audioEngine.sfx("thunder");
	}
	hero.position.set(s.x, len ? Math.abs(Math.sin(t * 12)) * 0.09 : 0, s.z);
	hero.children[1].position.z = len ? 0.18 * Math.sin(t * 12) : 0;
	hero.children[2].position.z = -hero.children[1].position.z;
	npcs.forEach((g, i) => {
		const id = s.region ? s.region * 2 + 2 + i : i;
		const home = places[id];
		const dist = Math.hypot(s.x - home.x, s.z - home.z);
		const dest =
			dist < 5 || !panel.hidden
				? home
				: station(id, s.region, Math.floor(t / 45) % 4, t % 45);
		const dx = dest.x - g.position.x,
			dz = dest.z - g.position.z;
		const walking = Math.hypot(dx, dz) > 0.025;
		g.position.x = T.MathUtils.damp(g.position.x, dest.x, dist < 5 ? 8 : 4, dt);
		g.position.z = T.MathUtils.damp(g.position.z, dest.z, dist < 5 ? 8 : 4, dt);
		g.children[1].position.z = walking ? 0.15 * Math.sin(t * 10) : 0;
		g.children[2].position.z = -g.children[1].position.z;
		g.rotation.y = walking
			? Math.atan2(dx, dz)
			: Math.atan2(s.x - g.position.x, s.z - g.position.z);
		g.position.y = 0.025 * Math.sin(t * 3 + i);
	});
	const nearTown = !s.region && Math.abs(s.x) < 35 && Math.abs(s.z) < 39;
	if (nearTown && !core) {
		core = village(town);
		town.remove(core.hero, ...core.npcs);
	}
	if (!nearTown && core) {
		release(town);
		core = undefined;
	}
	if (nearTown && town.parent !== scene) scene.add(town);
	if (core) {
		const { wall, gate } = core;
		wall.visible = s.z > -7.7 && Math.cos(angle) > -0.5;
		gate.visible = wall.visible;
		gate.position.y = T.MathUtils.damp(
			gate.position.y,
			s.stage >= 3 ? 4 : 0,
			4,
			dt,
		);
		core.animate(t);
	}
	const night = (1 - Math.cos((t * Math.PI) / 90)) * 0.5;
	updateLand(s.x, s.z, t, !s.region);

	torch.position.set(s.x + 0.65, 2.2, s.z + 1.05);
	torch.intensity = 1.9 + 0.12 * Math.sin(t * 7);
	const nearby = sites
		.slice(1)
		.sort(
			([a, b], [c, d]) =>
				Math.hypot(a - s.x, b - s.z) - Math.hypot(c - s.x, d - s.z),
		)[0];
	const hearth = nearby === sites[9];
	doorGlow.position.set(
		nearby[0],
		hearth ? 1.4 : 2,
		nearby[1] + (hearth ? -1.55 : 0.8),
	);
	doorGlow.intensity = hearth ? 17 + Math.sin(t * 8) * 2 : 7;
	if (Math.abs(s.z - 20) < 4) {
		const bridge = roadX.find((x) => Math.abs(x - s.x) < 4);
		if (bridge !== undefined) doorGlow.position.set(bridge, 2.5, 20);
	}
	doorGlow.visible = !s.region;
	sun.position.set(s.x - 10, 17, s.z + 8);
	sun.target.position.set(s.x, 0, s.z);
	sun.target.updateMatrixWorld();
	sun.intensity = 1.09 - night * 0.78;
	sky.intensity = 1.16 - night * 0.32;

	district?.update(t, night, s.chapter, angle);

	if (scene.fog instanceof T.Fog) {
		scene.fog.near = s.region ? 31 : 30;
		scene.fog.far = s.region ? 44 : 48;
		scene.fog.color
			.set(s.region ? 0x141314 : 0x213737)
			.lerp(new T.Color(0x091622), night);
	}
	if (scene.fog && scene.background instanceof T.Color)
		scene.background.copy(scene.fog.color);
	animateRelics(s, t);
	if (s.region === 3) {
		sparks.position.y = (t * 0.7) % 3.2;
		sparks.position.x = Math.sin(t * 0.9) * 0.6;
	} else if (s.region === 5 || s.region === 7) {
		sparks.position.y = 0.4 + Math.sin(t * 1.1) * 0.55;
		sparks.position.x = Math.cos(t * 0.6) * 1.1;
	} else {
		sparks.position.y = Math.sin(t) * 0.35;
		sparks.position.x = Math.cos(t * 0.45);
	}
	if (!s.region) {
		sparks.position.x += s.x;
		sparks.position.z = s.z;
	} else sparks.position.z = 0;
	sparkMat.opacity = s.region ? 0.85 : 0.45 + night * 0.5;
	const offset = cover && innerWidth > 850 ? camera.right * 0.38 : 0;
	const cx = s.x - b * offset,
		cz = s.z + a * offset;
	camera.position.set(cx + a * 21, 18, cz + b * 21);
	camera.lookAt(cx, 1, cz);
	camera.updateMatrixWorld();
	const tale = campaign[s.chapter];
	const i = nearest(s),
		target = s.region
			? s.region !== tale?.region
				? 21
				: s.evidence.includes(s.chapter)
					? tale.who
					: 20
			: [0, 0, 1, 2, -1][s.stage],
		p = places[target];
	const label = s.sandbox
		? "Sandbox · M to travel"
		: s.chapter === 0
			? objectives[s.stage]
			: s.ending
				? "Journey complete"
				: s.region === tale.region
					? tale.title
					: s.chapter === 1 && !s.region
						? "The Borrowed Seal complete"
						: `M · ${regions[tale.region]}`;
	const districtLabel = s.region ? regions[s.region] : zoneName(s.x, s.z);
	if (el("aside h2").textContent !== districtLabel)
		el("aside h2").textContent = districtLabel;
	const lead = tale?.region ?? 0;
	const heading =
		!s.region &&
		s.chapter > 0 &&
		!s.ending &&
		!s.sandbox &&
		!s.visited.includes(lead)
			? `${bearing(s.x, s.z, lead)} · ${clues[lead]}`
			: !s.region && s.unbound && !s.stage && s.z > 14
				? "Who left the second cup?"
				: label;
	if (el("#quest").textContent !== heading) el("#quest").textContent = heading;
	const kicker =
		s.chapter === 1 && !s.region && !s.visited.includes(1)
			? "Whisperglass · faint echo"
			: `Rootfall   /   ${Math.min(12, s.chapter + 1)} of 12`;
	if (el("aside small").textContent !== kicker)
		el("aside small").textContent = kicker;

	mark.hidden =
		!p || !panel.hidden || cover || Math.hypot(s.x - p.x, s.z - p.z) > 6;
	if (p) {
		const pt = new T.Vector3(p.x, 2.23 + Math.sin(t * 3) * 0.08, p.z).project(
			camera,
		);
		if (mark.textContent !== p.name) mark.textContent = p.name;
		mark.style.left = `${T.MathUtils.clamp((pt.x + 1) * 50, 7, 93)}%`;
		mark.style.top = `${T.MathUtils.clamp((1 - pt.y) * 50, 17, 90)}%`;
	}
	const door = s.region ? -1 : byDoor(s.x, s.z);
	prompt.hidden = (i < 0 && door < 0) || !panel.hidden || cover;
	if (door > 0) {
		const caption = `${bindings.interact.toUpperCase()} · ${regions[door] || (door === 9 ? "Inspect the ashes" : "Examine the register")}`;
		if (prompt.textContent !== caption) prompt.textContent = caption;
	} else if (i >= 0) {
		const text = `${bindings.interact.toUpperCase()}   ·   ${i < 2 || (i >= 4 && i < 20) ? "Talk to " : "Inspect "}${places[i].name}`;
		if (prompt.textContent !== text) prompt.textContent = text;
	}
	drawMap(target);
	pipeline.render(settings.resolution);
	const { geometries, textures } = renderer.info.memory;
	const counts = `${geometries},${textures}`;
	if (document.body.dataset.resources !== counts)
		document.body.dataset.resources = counts;
	requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

titleScreen(
	Boolean(s.stage || s.items.length || s.region || s.unbound),
	async (begin) => {
		if (begin) {
			await request("begin", 0);
			angle = 0.53;
			close();
		}
	},
	() => {
		screens.menu();
		Array.from(el("#options").querySelectorAll("button"))
			.find((b) => b.textContent === "Save slots")
			?.click();
	},
);
