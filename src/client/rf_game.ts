// Main ROOTFALL v2 browser client.
// Orchestrates Three.js open-world streaming, adaptive laptop graphics, interiors,
// NPC rigs, True Sight / Whisperglass / Memory Lantern / Knowledge Lens overlays,
// fog map, journal, investigation board, audio, and /api/v2 sync.

import * as T from "three";
import { createAudio } from "../legacy/audio.ts";
import {
	bindingLabels,
	defaultBindings,
	loadBindings,
	saveBindings,
	type BindingKey,
	type Bindings,
} from "../legacy/controls.ts";
import {
	ABILITY_LABELS,
	ENCOUNTER_DEFS,
	FIND_DEFS,
	NPC_BY_ID,
	NPC_DEFS,
	QUEST_DEFS,
} from "../shared/rf_catalog.ts";
import {
	buildDistantTower,
	buildEncounterVignette,
	buildFindBeacon,
	buildHeroRig,
	buildInteriorScene,
	buildQuestBadge,
	populateFloorNpcs,
	type AnimatedPart,
} from "./rf_buildings.ts";
import { openTravelerSelect, type TravelerSelection } from "./rf_character_select.ts";
import { startIntroMontage, type IntroController } from "./rf_intro.ts";
import { WorldChunkStreamer, disposeGroup } from "./rf_chunks_v2.ts";
import {
	AdaptiveGraphics,
	GRAPHICS_PRESETS,
	loadGraphicsPreference,
	saveGraphicsPreference,
} from "../shared/rf_graphics.ts";
import {
	renderInvestigationBoard,
	renderJournalView,
	type JournalTab,
} from "./rf_journal_ui.ts";
import { renderFullMap } from "./rf_map_ui.ts";
import {
	SPRINT_SPEED,
	WALK_SPEED,
	movePlayerV2,
	nearestInteractive,
} from "../shared/rf_movement.ts";
import { courierPosition, scheduledActorPose } from "../shared/rf_npc_sim.ts";
import {
	BRIDGES,
	CHUNK_SIZE,
	LOCATIONS,
	ROAD_SEGMENTS,
	WORLD_MAX_X,
	WORLD_MIN_X,
	heightAt,
	riverCenterZ,
	zoneLabel,
} from "../shared/rf_world_map.ts";
import { createPipeline } from "../legacy/post.ts";
import { hotbar } from "../legacy/hud.ts";
import type {
	ActionReplyV2,
	GraphicsMode,
	NpcId,
	ToolAbility,
	WorldSlotV2,
} from "../shared/rf_types.ts";

function reqEl<E extends HTMLElement>(sel: string): E {
	const found = document.querySelector<E>(sel);
	if (!found) throw Error(`Missing element ${sel}`);
	return found;
}

const canvas = reqEl<HTMLCanvasElement>("#world");
const panel = reqEl<HTMLElement>("article");
const roleEl = reqEl<HTMLElement>("#role");
const titleEl = reqEl<HTMLElement>("#title");
const bodyEl = reqEl<HTMLElement>("#body");
const optionsEl = reqEl<HTMLElement>("#options");
const formEl = reqEl<HTMLFormElement>("form");
const inputEl = reqEl<HTMLInputElement>("form input");
const promptEl = reqEl<HTMLButtonElement>("#prompt");
const markEl = reqEl<HTMLElement>("#mark");
const zoneEl = reqEl<HTMLElement>("aside h2");
const kickerEl = reqEl<HTMLElement>("aside small");
const questEl = reqEl<HTMLElement>("#quest");
const sideQuestEl = reqEl<HTMLElement>("#sidequest");
const captionEl = reqEl<HTMLElement>("#caption");
const miniCtx = reqEl<HTMLCanvasElement>("#map").getContext("2d");

const renderer = new T.WebGLRenderer({ canvas, antialias: false });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;

const scene = new T.Scene();
scene.background = new T.Color(0x0a1414);
scene.fog = new T.Fog(0x0a1414, 34, 68);
const camera = new T.OrthographicCamera(-12, 12, 8, -8, 0.1, 140);

const sun = new T.DirectionalLight(0xc2d4e8, 0.92);
sun.position.set(-16, 26, 12);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
	left: -26,
	right: 26,
	top: 26,
	bottom: -26,
	far: 85,
});
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.normalBias = 0.04;
const hemi = new T.HemisphereLight(0x7d9bb5, 0x2c2822, 1.0);
const lanternLight = new T.PointLight(0xffb861, 11, 11);
const doorGlow = new T.PointLight(0xf3b860, 15, 11);
scene.add(sun, hemi, lanternLight, doorGlow);

const pipeline = createPipeline(renderer, scene, camera);
const audio = createAudio();
const graphics = new AdaptiveGraphics(loadGraphicsPreference(), "medium");
const streamer = new WorldChunkStreamer(scene);
const distantTower = buildDistantTower();
scene.add(distantTower);

let hero = buildHeroRig("oxblood_wayfarer");
let heroAppearance = "oxblood_wayfarer";
scene.add(hero);

function setHeroAppearance(id: WorldSlotV2["appearanceId"]): void {
	if (heroAppearance === id) return;
	heroAppearance = id;
	const pos = hero.position.clone();
	const rotY = hero.rotation.y;
	scene.remove(hero);
	disposeGroup(hero);
	hero = buildHeroRig(id);
	hero.position.copy(pos);
	hero.rotation.y = rotY;
	scene.add(hero);
}

const npcGroup = new T.Group();
scene.add(npcGroup);
const propBeaconGroup = new T.Group();
scene.add(propBeaconGroup);
const overlayGroup = new T.Group();
scene.add(overlayGroup);
let interiorGroup: T.Group | undefined;
let interiorAnimated: AnimatedPart[] = [];
let interiorUpdate:
	| ((t: number, night: number, stage: number, angle: number) => void)
	| undefined;
let interiorIsOutside = false;
let interiorRegionId = 0;
let npcRigs = new Map<string, T.Group>();
let currentFloorRendered = "";

// Ambient fireflies / rain / dust motes
const moteGeo = new T.BufferGeometry();
moteGeo.setAttribute(
	"position",
	new T.Float32BufferAttribute(
		Array.from({ length: 720 }, (_, i) =>
			i % 3 === 1 ? Math.random() * 6 : Math.random() * 44 - 22,
		),
		3,
	),
);
const moteMat = new T.PointsMaterial({
	color: 0xffdf8c,
	size: 0.08,
	transparent: true,
	opacity: 0.72,
});
const motes = new T.Points(moteGeo, moteMat);
scene.add(motes);

let angle = 0.42;
let zoom = 14.5;
let bindings: Bindings = loadBindings();
let captureBinding: BindingKey | "" = "";
let activeTool: ToolAbility | "" = "";
const soundVolume = 0.4;
const musicVolume = 0.55;
let activeNpcTalk: NpcId | "" = "";
let hasLegacySaves = false;
let hasV2Saves = false;
let lastSlots: ActionReplyV2["slots"] = [];
let s: WorldSlotV2;
let waiting = false;
let pendingSteps: [number, number][] = [];
let apiChain = Promise.resolve();
let abortTalk: AbortController | undefined;
let coverOpen = true;
let previewOpen = false;
let activeIntro: IntroController | undefined;
let currentJournalTab: JournalTab = "story";
let elapsed = 0;
let lastFrameMs = performance.now();
let captionTimer = 0;

function showCaption(text: string): void {
	if (!text) return;
	captionEl.textContent = text;
	captionEl.hidden = false;
	captionTimer = 6;
}

function applyGraphicsConfig(): void {
	const cfg = graphics.config();
	renderer.shadowMap.enabled = cfg.shadows;
	if (sun.shadow.mapSize.x !== cfg.shadowSize) {
		sun.shadow.mapSize.set(cfg.shadowSize, cfg.shadowSize);
		if (sun.shadow.map) {
			sun.shadow.map.dispose();
			sun.shadow.map = null;
		}
	}
	renderer.setSize(
		Math.max(1, Math.round(innerWidth * cfg.resolution)),
		Math.max(1, Math.round(innerHeight * cfg.resolution)),
		false,
	);
	pipeline.resize(innerWidth, innerHeight, cfg.resolution, cfg.bloomStrength, cfg.bloom);
	streamer.setPreset(cfg.id);
	const w = Math.max((zoom * innerWidth) / innerHeight, 12);
	Object.assign(camera, {
		left: -w / 2,
		right: w / 2,
		top: (w * innerHeight) / innerWidth / 2,
		bottom: (-w * innerHeight) / innerWidth / 2,
	});
	camera.updateProjectionMatrix();
	document.body.dataset.graphics = `${graphics.mode}:${graphics.effective}`;
	document.body.dataset.resolution = String(cfg.resolution);
}

window.addEventListener("resize", applyGraphicsConfig);
window.addEventListener("wheel", (e) => {
	if (panel.hidden && !coverOpen) {
		zoom = T.MathUtils.clamp(zoom + e.deltaY * 0.01, 9, 22);
		applyGraphicsConfig();
	}
});

async function apiV2(
	body: Record<string, unknown>,
	signal?: AbortSignal,
): Promise<ActionReplyV2> {
	const res = await fetch("/api/v2", {
		method: "POST",
		signal,
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
	if (res.status === 409) {
		const data = (await res.json()) as ActionReplyV2;
		return data;
	}
	if (!res.ok) {
		const err = await res.json().catch(() => ({ error: "Request failed" }));
		throw Error(String((err as { error?: string }).error || "Save error"));
	}
	if (res.headers.get("Content-Type")?.includes("ndjson") && res.body) {
		const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
		let buf = "";
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			buf += value;
			const lines = buf.split("\n");
			buf = lines.pop() || "";
			for (const line of lines) {
				try {
					bodyEl.textContent = (JSON.parse(line) as { text: string }).text;
				} catch {
					/* ignore partial */
				}
			}
		}
		return JSON.parse(buf) as ActionReplyV2;
	}
	return (await res.json()) as ActionReplyV2;
}

function showPanel(role: string, title: string, body: string): void {
	panel.hidden = false;
	panel.scrollTop = 0;
	keys.clear();
	roleEl.textContent = role;
	titleEl.textContent = title;
	bodyEl.textContent = body;
	optionsEl.replaceChildren();
	formEl.hidden = true;
}

function addBtn(label: string, onClick: () => void, primary = false): void {
	const b = document.createElement("button");
	b.textContent = label;
	if (primary) b.className = "primary";
	b.onclick = onClick;
	optionsEl.append(b);
}

function closePanel(): void {
	abortTalk?.abort();
	abortTalk = undefined;
	activeNpcTalk = "";
	panel.hidden = true;
	inputEl.blur();
}
reqEl<HTMLButtonElement>("#close").onclick = closePanel;

function flushSteps(): void {
	if (!pendingSteps.length || coverOpen) return;
	const batch = pendingSteps;
	pendingSteps = [];
	apiChain = apiChain
		.then(async () => {
			const res = await apiV2({ op: "walk", steps: batch });
			s.rev = res.s.rev;
			s.discoveredLocations = res.s.discoveredLocations;
			s.exploredChunks = res.s.exploredChunks;
		})
		.catch(() => {
			/* keep playing seamlessly; next action syncs */
		});
}
setInterval(flushSteps, 200);
window.addEventListener("pagehide", () => {
	if (!pendingSteps.length) return;
	const batch = pendingSteps;
	pendingSteps = [];
	void fetch("/api/v2", {
		method: "POST",
		keepalive: true,
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ op: "walk", steps: batch }),
	});
});

// Low-frequency simulation poll so delayed courier tasks resolve live even while idling!
setInterval(() => {
	if (waiting || coverOpen || previewOpen || activeIntro?.active || document.hidden || keys.size || pendingSteps.length) return;
	apiChain = apiChain
		.then(async () => {
			const res = await apiV2({ op: "load" });
			if (!waiting && res.s && res.hasV2Saves) {
				const prevOpen = s.archivePassageOpen;
				s = res.s;
				if (!prevOpen && s.archivePassageOpen) {
					showCaption("Iron bolts slide open along the Archive passage wall.");
				}
			}
		})
		.catch(() => undefined);
}, 10000);

const questBadgeGroup = new T.Group();
scene.add(questBadgeGroup);

function refreshQuestBadges(): void {
	questBadgeGroup.clear();
	for (const q of QUEST_DEFS) {
		const st = s.quests[q.id]?.status;
		if (st !== "available" && st !== "active") continue;
		const a = s.actors[q.giver];
		if (!a || a.floorId !== s.floorId) continue;
		const badge = buildQuestBadge(st);
		badge.position.set(a.x, heightAt(a.x, a.z, s.floorId) + 2.85, a.z);
		questBadgeGroup.add(badge);
	}
}

function rebuildFloorScene(): void {
	if (currentFloorRendered === s.floorId) {
		refreshQuestBadges();
		return;
	}
	currentFloorRendered = s.floorId;
	if (interiorGroup) {
		disposeGroup(interiorGroup);
		interiorGroup = undefined;
		interiorAnimated = [];
		interiorUpdate = undefined;
		interiorIsOutside = false;
		interiorRegionId = 0;
	}
	npcGroup.clear();
	propBeaconGroup.clear();
	questBadgeGroup.clear();
	npcRigs.clear();

	const surface = s.floorId === "surface";
	distantTower.visible = surface;
	streamer.setSeed(s.seed);
	if (!surface) {
		streamer.clearAll();
		const built = buildInteriorScene(s.floorId);
		interiorGroup = built.group;
		interiorAnimated = built.animated;
		interiorUpdate = built.updateRegion;
		interiorIsOutside = built.isOutsideRegion;
		interiorRegionId = built.regionId;
		scene.add(interiorGroup);
		zoom = 13.8;
		angle = 0.25;
	} else {
		streamer.update(s.x, s.z, elapsed, true, true);
		zoom = 14.5;
	}
	npcRigs = populateFloorNpcs(npcGroup, s);
	refreshQuestBadges();
	for (const f of FIND_DEFS) {
		if (f.floorId !== s.floorId || s.discoveredFinds.includes(f.id)) continue;
		const beacon = buildFindBeacon();
		beacon.position.set(f.x, heightAt(f.x, f.z, s.floorId) + 0.55, f.z);
		beacon.userData.findId = f.id;
		propBeaconGroup.add(beacon);
	}
	if (surface) {
		for (const enc of ENCOUNTER_DEFS) {
			const st = s.encounters[enc.id];
			if (st && (st.status === "resolved" || st.status === "declined")) continue;
			const vignette = buildEncounterVignette(enc.id);
			vignette.position.set(enc.x, heightAt(enc.x, enc.z, "surface"), enc.z);
			propBeaconGroup.add(vignette);
		}
	}
	applyGraphicsConfig();
}

function syncResponse(res: ActionReplyV2): void {
	s = res.s;
	setHeroAppearance(s.appearanceId);
	hasLegacySaves = Boolean(res.hasLegacySaves);
	hasV2Saves = Boolean(res.hasV2Saves);
	if (res.slots) lastSlots = res.slots;
	if (res.soundCue) showCaption(res.soundCue);
	rebuildFloorScene();
}

async function runOp(
	payload: Record<string, unknown>,
	onDone?: (res: ActionReplyV2) => void,
): Promise<void> {
	if (waiting) return;
	waiting = true;
	flushSteps();
	try {
		await apiChain;
		const res = await apiV2({ ...payload, expectedRev: s.rev });
		syncResponse(res);
		if (res.line?.startsWith("Denied")) audio.sfx("deny");
		else if (res.soundCue) audio.sfx("allow");
		onDone?.(res);
	} catch (e) {
		showPanel("Notice", "Action paused", e instanceof Error ? e.message : "Error");
		addBtn("Close", closePanel);
	} finally {
		waiting = false;
	}
}

function renderReplyDialog(res: ActionReplyV2, repeatFn: (choiceId: string) => void): void {
	showPanel(res.role || "Whispering Village", res.title || "Note", res.line || "");
	for (const c of res.choices || []) {
		addBtn(c.label, () => repeatFn(c.id));
	}
	if (activeNpcTalk) formEl.hidden = false;
	addBtn("Close", closePanel);
}

function triggerInteract(): void {
	if (waiting || !panel.hidden || coverOpen) return;
	const target = nearestInteractive(s);
	if (!target) return;
	if (target.kind === "door") {
		void runOp({ op: "door" }, () => {
			audio.sfx("travel");
			closePanel();
		});
		return;
	}
	if (target.kind === "find") {
		void runOp({ op: "collect_find", findId: target.find.id }, (res) => {
			audio.sfx("relic");
			// Remove beacon immediately
			const obj = propBeaconGroup.children.find(
				(c) => c.userData.findId === target.find.id,
			);
			if (obj) propBeaconGroup.remove(obj);
			renderReplyDialog(res, () => undefined);
		});
		return;
	}
	if (target.kind === "encounter") {
		const openEnc = (choiceId = "") =>
			void runOp(
				{ op: "encounter", encounterId: target.enc.id, choiceId: choiceId || undefined },
				(res) => renderReplyDialog(res, (c) => openEnc(c)),
			);
		openEnc();
		return;
	}
	if (target.kind === "prop") {
		const openProp = (sub = "") =>
			void runOp(
				{ op: "interact_prop", propId: target.id, sub: sub || undefined },
				(res) => renderReplyDialog(res, (c) => openProp(c)),
			);
		openProp();
		return;
	}
	if (target.kind === "npc") {
		activeNpcTalk = target.id;
		const askActor = (action = "greet") =>
			void runOp(
				{ op: "actor_action", actorId: target.id, action },
				(res) => renderReplyDialog(res, (c) => askActor(c)),
			);
		askActor("greet");
	}
}

formEl.onsubmit = (e) => {
	e.preventDefault();
	const text = inputEl.value.trim();
	if (!text || !activeNpcTalk || waiting) return;
	inputEl.value = "";
	const speaker = activeNpcTalk;
	abortTalk = new AbortController();
	bodyEl.textContent = "Listening…";
	waiting = true;
	void apiV2(
		{ op: "talk", actorId: speaker, text, expectedRev: s.rev },
		abortTalk.signal,
	)
		.then((res) => {
			syncResponse(res);
			bodyEl.textContent = res.line;
		})
		.catch(() => {
			bodyEl.textContent = "Conversation cancelled.";
		})
		.finally(() => {
			waiting = false;
			abortTalk = undefined;
		});
};
promptEl.onclick = triggerInteract;

// Full-screen UI screens
function openMap(): void {
	showPanel("Atlas · M", "Map of Whispering Village & Beyond", "");
	panel.classList.add("wide");
	const closeWrap = () => {
		panel.classList.remove("wide");
		closePanel();
	};
	reqEl<HTMLButtonElement>("#close").onclick = closeWrap;
	renderFullMap(bodyEl, s, {
		onFastTravel: (id) =>
			void runOp({ op: "fast_travel", locationId: id }, (res) => {
				if (res.line.startsWith("Denied")) {
					showPanel("Waygate Locked", "Unexplored", res.line);
					addBtn("Back to Map", openMap);
				} else {
					audio.sfx("travel");
					captionEl.hidden = true;
					closeWrap();
				}
			}),
		onAddMarker: (x, z, label, note) =>
			void runOp({ op: "map_add_marker", x, z, label, note }, () => openMap()),
		onRemoveMarker: (id) =>
			void runOp({ op: "map_remove_marker", id }, () => openMap()),
		onAddNote: (note) =>
			void runOp({ op: "map_add_note", note }, () => openMap()),
	});
}

function openJournal(tab: JournalTab = currentJournalTab): void {
	currentJournalTab = tab;
	panel.classList.remove("wide");
	reqEl<HTMLButtonElement>("#close").onclick = closePanel;
	showPanel("Evidence Journal · J", "Field Notes, Quests & Verified Facts", "");
	renderJournalView(bodyEl, s, currentJournalTab, {
		onTab: (t) => openJournal(t),
		onTrack: (id) =>
			void runOp({ op: "track_investigation", id }, () => openJournal("story")),
		onAcceptQuest: (id) =>
			void runOp({ op: "accept_quest", questId: id }, () => openJournal("quests")),
		onTrackQuest: (id) =>
			void runOp({ op: "track_quest", questId: id }, () => openJournal("quests")),
		onDeclineQuest: (id) =>
			void runOp({ op: "decline_quest", questId: id }, () => openJournal("quests")),
		onSetTheory: (theory) =>
			void runOp({ op: "set_theory", theory }, () => openJournal("story")),
		onOpenBoard: openBoard,
	});
	addBtn("Investigation Board [B]", openBoard);
	addBtn("Knowledge Lens [2]", openKnowledgeLens);
	addBtn("Close", closePanel);
}

function openBoard(): void {
	panel.classList.add("wide");
	showPanel("Investigation Board · B", "Connect People, Places & Evidence", "");
	renderInvestigationBoard(bodyEl, s, {
		onAddLink: (from, to, note) =>
			void runOp({ op: "board_add_link", from, to, note }, () => openBoard()),
		onRemoveLink: (id) =>
			void runOp({ op: "board_remove_link", id }, () => openBoard()),
	});
	addBtn("Back to Journal", openJournal);
}

function openKnowledgeLens(): void {
	panel.classList.remove("wide");
	showPanel("Knowledge Lens · 2", "Compare Recorded Sources", "");
	const input = document.createElement("input");
	input.placeholder = "Search evidence, source root, date…";
	const out = document.createElement("div");
	const run = async () => {
		const res = await apiV2({ op: "query_lens", q: input.value.trim() });
		out.replaceChildren();
		for (const line of res.queryResults || []) {
			const div = document.createElement("div");
			div.className = "rf-card";
			div.textContent = line;
			out.append(div);
		}
	};
	const btn = document.createElement("button");
	btn.textContent = "Compare";
	btn.onclick = () => void run();
	input.onkeydown = (e) => {
		if (e.key === "Enter") void run();
		if (e.key !== "Escape") e.stopPropagation();
	};
	bodyEl.append(input, btn, out);
	void run();
	addBtn("Back to Journal", openJournal);
}

function toggleAbility(ab: ToolAbility): void {
	if (!s.unlockedAbilities.includes(ab)) {
		showCaption(`${ABILITY_LABELS[ab].name} not yet discovered — inspect relevant village sites.`);
		return;
	}
	if (ab === "knowledge_lens") {
		openKnowledgeLens();
		return;
	}
	activeTool = activeTool === ab ? "" : ab;
	showCaption(
		activeTool
			? `${ABILITY_LABELS[ab].name} active — ${ABILITY_LABELS[ab].desc}`
			: "Investigation overlay hidden.",
	);
	refreshOverlays();
}

function openMenu(): void {
	panel.classList.remove("wide");
	showPanel("ROOTFALL · Single Player", "Menu & Settings", hasLegacySaves ? "Note: Your original campaign saves are preserved separately and never mixed with this redesigned campaign." : "Adaptive graphics, saves, audio, and controls.");
	addBtn("Resume", closePanel, true);
	addBtn("Graphics & Display", openGraphicsMenu);
	addBtn("Controls & Keys", openControlsMenu);
	addBtn("Save Slots (v2)", openSlotsMenu);
	addBtn("World Map", openMap);
	addBtn("Journal & Pack", () => openJournal());
	addBtn("Replay Intro Montage", () => {
		closePanel();
		launchIntro(s.travelerName || "Traveler", false);
	});
	addBtn("Restart Slot (Fresh Camp)", () => {
		showPanel("Confirm Restart", "Start this slot fresh?", "Only this redesigned slot resets. Original legacy saves and provider budgets remain untouched.");
		addBtn("Confirm Restart", () =>
			void runOp({ op: "reset" }, () => {
				closePanel();
				showCaption("Restarted cleanly at Roadside Camp.");
			}),
		);
		addBtn("Cancel", openMenu);
	});
}

function openGraphicsMenu(): void {
	const cfg = graphics.config();
	showPanel(
		"Adaptive Graphics",
		`Mode: ${graphics.mode.toUpperCase()} (Active: ${cfg.label})`,
		`Render scale: ${cfg.resolution}× · Shadows: ${cfg.shadows ? `${cfg.shadowSize}px` : "Off"} · Bloom: ${cfg.bloom ? "On" : "Off"}\nMeasured p95 frame: ${graphics.lastP95Ms || "warming up"} ms · Travel stalls logged separately: ${graphics.travelStalls}\n\nClues, characters, collisions, and story outcomes stay identical across every preset.`,
	);
	for (const mode of ["auto", "low", "medium", "high", "ultra"] as GraphicsMode[]) {
		addBtn(
			`${graphics.mode === mode ? "◆ " : ""}${mode.toUpperCase()}${mode === "auto" ? ` (${GRAPHICS_PRESETS[graphics.effective].label})` : ""}`,
			() => {
				graphics.setMode(mode, performance.now());
				saveGraphicsPreference(mode);
				applyGraphicsConfig();
				openGraphicsMenu();
			},
		);
	}
	addBtn("Back", openMenu);
}

function openSlotsMenu(): void {
	showPanel(
		"Redesigned Saves (saves_v2)",
		"Save Slots",
		hasLegacySaves
			? "Earlier original campaign saves are preserved separately in `saves` and never appear here."
			: "Slots 1–3 are story campaigns; Slot 4 is an unlocked sandbox.",
	);
	for (let i = 0; i < 4; i++) {
		const info = lastSlots?.[i];
		const label =
			!info || info.empty
				? "Empty"
				: info.ending
					? `Ending: ${info.ending}`
					: `${info.discovered} sites · ${info.finds} finds`;
		addBtn(
			`${i === 3 ? "Sandbox" : `Slot ${i + 1}`} · ${label}`,
			() => void runOp({ op: "slot", id: i }, () => closePanel()),
		);
	}
	addBtn("Back", openMenu);
}

function refreshOverlays(): void {
	overlayGroup.clear();
	if (!activeTool) return;
	if (activeTool === "true_sight" || activeTool === "whisperglass") {
		const mat = new T.LineBasicMaterial({
			color: activeTool === "whisperglass" ? 0x72ebff : 0xffd272,
			transparent: true,
			opacity: 0.78,
		});
		if (activeTool === "whisperglass") {
			for (const task of s.tasks) {
				if (task.status !== "pending") continue;
				const pos = courierPosition(task, s);
				const orb = new T.Mesh(
					new T.OctahedronGeometry(0.42, 0),
					new T.MeshBasicMaterial({ color: 0x72ebff }),
				);
				orb.position.set(pos.x, heightAt(pos.x, pos.z, "surface") + 1.8, pos.z);
				overlayGroup.add(orb);
			}
		} else {
			// True Sight connects visible NPCs to player when near institutions
			for (const npc of NPC_DEFS) {
				const a = s.actors[npc.id];
				if (!a || a.floorId !== s.floorId) continue;
				const d = Math.hypot(s.x - a.x, s.z - a.z);
				if (d > 26) continue;
				const geo = new T.BufferGeometry().setFromPoints([
					new T.Vector3(s.x, s.y + 1.4, s.z),
					new T.Vector3(a.x, heightAt(a.x, a.z, s.floorId) + 1.6, a.z),
				]);
				overlayGroup.add(new T.Line(geo, mat));
			}
		}
	} else if (activeTool === "memory_lantern") {
		const ringGeo = new T.RingGeometry(1.1, 1.35, 24);
		const ringMat = new T.MeshBasicMaterial({
			color: 0xb69cff,
			side: T.DoubleSide,
			transparent: true,
			opacity: 0.65,
		});
		for (const npc of NPC_DEFS) {
			const a = s.actors[npc.id];
			if (!a || a.floorId !== s.floorId) continue;
			if (!a.memories.length && npc.id !== "maren" && npc.id !== "nyra") continue;
			const r = new T.Mesh(ringGeo, ringMat);
			r.rotation.x = -Math.PI / 2;
			r.position.set(a.x, heightAt(a.x, a.z, s.floorId) + 0.08, a.z);
			overlayGroup.add(r);
		}
	}
}

const CREST_SVG = `<svg class="crest" aria-hidden="true" viewBox="0 0 176 104" fill="none" stroke="currentColor"><defs><path id="twigs2" d="M88 81 Q80 66 72 64L52 54L43 39M52 54L39 53L31 45M63 59L62 45L47 28M62 45L67 34M87 62L72 48L71 37L66 27M87 48L78 39L77 23M85 75L75 69L60 68M88 75L77 83L62 86M88 74L80 91L71 98M82 63L68 54L67 47M78 83L71 78L56 77M68 54L62 54M78 30L83 22"/></defs><circle cx="88" cy="48" r="40" stroke-opacity=".38"/><circle cx="88" cy="48" r="43" stroke-dasharray="1 4"/><path d="M3 54H28L35 61H17M173 54H148L141 61H159M88 100V30"/><g stroke-width="2"><use href="#twigs2"/><use href="#twigs2" transform="translate(176) scale(-1 1)"/></g><path fill="currentColor" stroke="none" d="M88 0L91 14L98 18L91 21L88 34L85 21L78 18L85 14ZM88 58L93 81L88 96L83 81ZM46 40L38 34L36 22L45 30ZM130 40L138 34L140 22L131 30Z"/></svg>`;

function launchIntro(name: string, persistSeen = true): void {
	activeIntro?.stop();
	activeIntro = startIntroMontage(
		name,
		(cue) => {
			if (cue === "bell") audio.sfx("relic");
			else if (cue === "hearth") audio.sfx("allow");
		},
		() => {
			activeIntro = undefined;
			zoom = 14.5;
			angle = 0.42;
			applyGraphicsConfig();
			if (persistSeen && hasV2Saves) {
				apiChain = apiChain
					.then(async () => {
						const r = await apiV2({ op: "intro_seen" });
						if (r.s) s.rev = r.s.rev;
						s.introSeen = true;
					})
					.catch(() => undefined);
			}
			showCaption(s.lastSoundCue);
		},
	);
}

// Title Screen overlay with restored brass tree crest, rising embers, and Traveler Select!
function showTitleCover(): void {
	coverOpen = true;
	const cover = document.createElement("div");
	cover.id = "cover";
	cover.setAttribute("role", "dialog");
	cover.ariaLabel = "ROOTFALL";
	for (let i = 0; i < 42; i++) {
		const mote = document.createElement("i");
		mote.className = "ember";
		const size = 1 + (i % 3);
		mote.style.cssText = `width:${size}px;height:${size}px;left:${(i * 31) % 98}%;bottom:${(i * 47) % 75}%;animation-delay:-${(i * 7.37) % 10}s;animation-duration:${7 + (i % 6)}s`;
		cover.append(mote);
	}
	const sec = document.createElement("section");
	sec.innerHTML = CREST_SVG;
	const h1 = document.createElement("h1");
	h1.textContent = "ROOTFALL";
	const sub = document.createElement("div");
	sub.className = "caps";
	sub.textContent = "The Clock Tower Mystery";
	const p = document.createElement("p");
	p.textContent = "Two cups are still warm beside the cold ashes. Who remembers the names the town erased?";
	sec.append(h1, sub, p);

	if (hasLegacySaves && !hasV2Saves) {
		const note = document.createElement("div");
		note.className = "rf-legacy-note";
		note.textContent = "Earlier saves from the original campaign are preserved separately.";
		sec.append(note);
	}

	const startBtn = document.createElement("button");
	startBtn.textContent = "New Game";
	startBtn.className = "primary";
	startBtn.onclick = () => {
		cover.remove();
		previewOpen = true;
		const initialSel: TravelerSelection = {
			travelerName: "Traveler",
			appearanceId: "oxblood_wayfarer",
			startingKnack: "keen_eye",
		};
		openTravelerSelect(initialSel, {
			onPreviewChange: (sel) => setHeroAppearance(sel.appearanceId),
			onBack: () => {
				previewOpen = false;
				showTitleCover();
			},
			onConfirm: (sel) => {
				previewOpen = false;
				coverOpen = false;
				void runOp(
					{
						op: "new_game",
						slotId: 0,
						travelerName: sel.travelerName,
						appearanceId: sel.appearanceId,
						startingKnack: sel.startingKnack,
						introSeen: false,
					},
					() => {
						closePanel();
						launchIntro(sel.travelerName, true);
					},
				);
			},
		});
	};
	sec.append(startBtn);

	const contBtn = document.createElement("button");
	contBtn.id = "continue";
	contBtn.textContent = "Continue";
	contBtn.disabled = !hasV2Saves;
	contBtn.title = hasV2Saves
		? "Resume your redesigned save"
		: "No redesigned save yet — start a New Game";
	contBtn.onclick = () => {
		if (!hasV2Saves) return;
		cover.remove();
		coverOpen = false;
		closePanel();
	};
	sec.append(contBtn);

	const slotsBtn = document.createElement("button");
	slotsBtn.textContent = "Save Slots";
	slotsBtn.onclick = () => {
		cover.remove();
		coverOpen = false;
		openSlotsMenu();
	};
	sec.append(slotsBtn);

	cover.append(sec);
	document.body.append(cover);
}

function syncHudKeys(): void {
	hotbar();
	reqEl("#mapbox").title = `World map [${bindings.map.toUpperCase()}]`;
}

function openControlsMenu(): void {
	captureBinding = "";
	panel.classList.remove("wide");
	showPanel(
		"Controls & Key Bindings",
		"Field Guide",
		"Click any key button below to remap it. The tool tray and prompt update immediately.",
	);
	const grid = document.createElement("div");
	grid.className = "rf-bind-grid";
	for (const k of Object.keys(defaultBindings) as BindingKey[]) {
		const row = document.createElement("div");
		row.className = "rf-bind-row";
		const lbl = document.createElement("span");
		lbl.textContent = bindingLabels[k];
		const btn = document.createElement("button");
		btn.type = "button";
		btn.textContent = bindings[k].toUpperCase();
		btn.onclick = () => {
			captureBinding = k;
			btn.textContent = "…";
			btn.focus();
		};
		row.append(lbl, btn);
		grid.append(row);
	}
	bodyEl.append(grid);
	addBtn("Reset Defaults", () => {
		bindings = { ...defaultBindings };
		saveBindings(bindings);
		syncHudKeys();
		openControlsMenu();
	});
	addBtn("Back", openMenu);
}

// Keyboard & toolbar wiring
const keys = new Set<string>();
window.addEventListener("keydown", (e) => {
	const k = e.key.toLowerCase();
	if (captureBinding) {
		e.preventDefault();
		if (k !== "escape") {
			bindings[captureBinding] = k === " " ? "space" : k;
			saveBindings(bindings);
			syncHudKeys();
		}
		captureBinding = "";
		openControlsMenu();
		return;
	}
	if (k === "escape") {
		panel.classList.remove("wide");
		closePanel();
		return;
	}
	if (e.target instanceof HTMLElement && e.target.matches("input,textarea,select")) return;
	if (coverOpen || e.repeat) return;
	if (k === bindings.map) return openMap();
	if (k === bindings.journal) return openJournal();
	if (k === "b") return openBoard();
	if (k === bindings.menu) return openMenu();
	if (k === bindings.sight || k === "1") return toggleAbility("true_sight");
	if (k === "2") return toggleAbility("knowledge_lens");
	if (k === "3") return toggleAbility("whisperglass");
	if (k === "4") return toggleAbility("memory_lantern");
	if (!panel.hidden) return;
	if (k === bindings.north) angle = 0;
	else if (k === bindings.interact) triggerInteract();
	else keys.add(k);
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener("blur", () => keys.clear());

reqEl("#journal").onclick = () => openJournal();
reqEl("#roads").onclick = openMap;
reqEl("#mapbox").onclick = openMap;
reqEl("#sight").onclick = () => toggleAbility("true_sight");
reqEl("#help").onclick = openControlsMenu;
reqEl("#sound").onclick = () => {
	const on = audio.toggle(soundVolume, musicVolume, 0);
	reqEl("#sound").textContent = on ? "Sound on" : "Sound off";
};
reqEl("#menu").onclick = openMenu;

function drawMinimap(): void {
	if (!miniCtx) return;
	// Unexplored dark olive-pine ground matching reference minimap
	miniCtx.fillStyle = s.floorId === "surface" ? "#1d241c" : "#151924";
	miniCtx.fillRect(0, 0, 126, 126);
	miniCtx.save();
	miniCtx.translate(63, 63);
	miniCtx.rotate(angle);
	const sc = s.floorId === "surface" ? 1.85 : 5.8;
	miniCtx.scale(sc, sc);
	miniCtx.translate(-s.x, -s.z);
	if (s.floorId === "surface") {
		const explored = new Set(s.exploredChunks);
		miniCtx.fillStyle = "#36402e";
		for (const key of explored) {
			const [cx, cz] = key.split(",").map(Number);
			miniCtx.fillRect(cx * CHUNK_SIZE, cz * CHUNK_SIZE, CHUNK_SIZE + 0.5, CHUNK_SIZE + 0.5);
		}
		miniCtx.strokeStyle = "#144355";
		miniCtx.lineWidth = 4.6;
		miniCtx.beginPath();
		for (let x = WORLD_MIN_X; x <= WORLD_MAX_X; x += 6) {
			const rz = riverCenterZ(x);
			if (x === WORLD_MIN_X) miniCtx.moveTo(x, rz);
			else miniCtx.lineTo(x, rz);
		}
		miniCtx.stroke();
		miniCtx.strokeStyle = "#c9b68c";
		miniCtx.lineWidth = 2.4;
		for (const [x1, z1, x2, z2] of ROAD_SEGMENTS) {
			const mx = Math.floor(((x1 + x2) * 0.5) / CHUNK_SIZE);
			const mz = Math.floor(((z1 + z2) * 0.5) / CHUNK_SIZE);
			if (
				!s.sandbox &&
				!explored.has(`${mx},${mz}`) &&
				!explored.has(`${Math.floor(x1 / CHUNK_SIZE)},${Math.floor(z1 / CHUNK_SIZE)}`) &&
				!explored.has(`${Math.floor(x2 / CHUNK_SIZE)},${Math.floor(z2 / CHUNK_SIZE)}`)
			)
				continue;
			miniCtx.beginPath();
			miniCtx.moveTo(x1, z1);
			miniCtx.lineTo(x2, z2);
			miniCtx.stroke();
		}
		for (const br of BRIDGES) {
			miniCtx.fillStyle = "#d9b570";
			miniCtx.fillRect(br.x - 2, riverCenterZ(br.x) - 3, 4, 6);
		}
		for (const loc of LOCATIONS) {
			if (!s.sandbox && !s.discoveredLocations.includes(loc.id) && loc.id !== "clock_tower") continue;
			miniCtx.fillStyle = loc.tint;
			miniCtx.fillRect(loc.x - 1.5, loc.z - 1.5, 3, 3);
		}
	} else {
		miniCtx.fillStyle = s.floorId === "echo_caverns" || s.floorId === "waterfall_cave" ? "#454252" : "#5e5042";
		miniCtx.fillRect(-7.5, -6.5, 15, 13);
		miniCtx.fillStyle = "#81ebdc";
		miniCtx.fillRect(-1.2, -5.6, 2.4, 1.2);
		miniCtx.fillStyle = "#f3d57e";
		miniCtx.fillRect(-1.2, 4.4, 2.4, 1.4);
	}
	miniCtx.restore();
	// Centered cream player dot with dark ring + delicate inner brass rim
	miniCtx.strokeStyle = "#d9b57055";
	miniCtx.lineWidth = 1;
	miniCtx.beginPath();
	miniCtx.arc(63, 63, 59, 0, Math.PI * 2);
	miniCtx.stroke();
	miniCtx.fillStyle = "#170f0b";
	miniCtx.beginPath();
	miniCtx.arc(63, 63, 3.8, 0, Math.PI * 2);
	miniCtx.fill();
	miniCtx.fillStyle = "#fce6bc";
	miniCtx.beginPath();
	miniCtx.arc(63, 63, 2.4, 0, Math.PI * 2);
	miniCtx.fill();
}

function animate(now: number): void {
	const rawDtMs = now - lastFrameMs;
	lastFrameMs = now;
	const dt = Math.min(0.05, Math.max(0.001, rawDtMs / 1000));
	elapsed += dt;

	if (captionTimer > 0) {
		captionTimer -= dt;
		if (captionTimer <= 0) captionEl.hidden = true;
	}

	const key = (k: string) => Number(keys.has(k));
	if (!coverOpen && !activeIntro?.active && panel.hidden) {
		angle += (key(bindings.orbitRight) - key(bindings.orbitLeft)) * dt * 1.9;
		const a = Math.sin(angle);
		const b = Math.cos(angle);
		const u = key(bindings.right) - key(bindings.left) + key("arrowright") - key("arrowleft");
		const v = key(bindings.down) - key(bindings.up) + key("arrowdown") - key("arrowup");
		const len = Math.hypot(u, v);
		if (len > 0) {
			const sp = key(bindings.sprint) ? SPRINT_SPEED : WALK_SPEED;
			const dx = ((b * u + a * v) * dt * sp) / Math.max(1, len);
			const dz = ((b * v - a * u) * dt * sp) / Math.max(1, len);
			const prevX = s.x;
			const prevZ = s.z;
			if (movePlayerV2(s, dx, dz)) {
				pendingSteps.push([s.x - prevX, s.z - prevZ]);
				if (pendingSteps.length >= 16) flushSteps();
				hero.rotation.y = Math.atan2(dx, dz);
			}
		}
		audio.setVolumes(soundVolume, musicVolume);
		audio.tick(elapsed, 0, len > 0, Boolean(key(bindings.sprint)), s.weather === "rain" && s.floorId === "surface");
	}

	const introCam = activeIntro?.sampleCamera(dt);
	const isSurface = s.floorId === "surface";
	const camFocusX = introCam ? introCam.x : s.x;
	const camFocusZ = introCam ? introCam.z : s.z;
	// Hide coarse distant tower silhouette when the real detailed Clock Tower chunk is resident!
	distantTower.visible = isSurface && Math.hypot(camFocusX, camFocusZ + 24) > 36;
	const streamState = streamer.update(camFocusX, camFocusZ, elapsed, isSurface, Boolean(introCam));
	if (graphics.recordFrame(rawDtMs, now, { active: !coverOpen && !activeIntro?.active && panel.hidden && !document.hidden, traveling: streamState.traveling })) {
		applyGraphicsConfig();
	}

	// Update animated architectural parts & live regions.ts diorama animation + wall cutaways!
	if (!isSurface && interiorUpdate) {
		interiorUpdate(elapsed, 0.25, Math.min(4, s.seals.length), angle);
	}
	const allAnim = isSurface ? streamState.animated : interiorAnimated;
	for (const part of allAnim) {
		if (part.kind === "wheel") part.obj.rotation.x = elapsed * 1.2;
		else if (part.kind === "windmill") part.obj.rotation.z = elapsed * 0.55;
		else if (part.kind === "hand_m") part.obj.rotation.z = -elapsed * 0.08;
		else if (part.kind === "hand_h") part.obj.rotation.z = -elapsed * 0.015;
		else if (part.kind === "ring") part.obj.rotation.y = elapsed * 0.35;
		else if (part.kind === "flame") {
			if (part.obj instanceof T.PointLight) {
				part.obj.intensity = 17 + Math.sin(elapsed * 9) * 3;
			} else {
				part.obj.scale.y = 0.92 + Math.sin(elapsed * 9) * 0.14;
			}
		} else if (part.kind === "lantern" && part.baseY !== undefined) {
			part.obj.position.y = part.baseY + Math.sin(elapsed * 2 + (part.phase || 0)) * 0.12;
		} else if (part.kind === "barrier") {
			part.obj.rotation.z = s.crossingOpen ? 1.15 : 0;
		} else if (part.kind === "waterfall") {
			if (part.obj instanceof T.Mesh) {
				const mat = part.obj.material as T.MeshBasicMaterial;
				mat.opacity = 0.58 + Math.sin(elapsed * 7) * 0.12;
			} else {
				part.obj.position.y = Math.sin(elapsed * 6) * 0.08;
			}
		} else if (part.kind === "smoke" && part.baseX !== undefined && part.baseY !== undefined && part.baseZ !== undefined) {
			const life = (elapsed * 0.38 + (part.phase || 0)) % 1;
			part.obj.position.set(
				part.baseX + Math.sin(elapsed * 0.9 + (part.phase || 0)) * 0.25 + life * 0.55,
				part.baseY + life * 2.8,
				part.baseZ + Math.cos(elapsed * 0.7 + (part.phase || 0)) * 0.18,
			);
			const sc = 0.2 + life * 0.42;
			part.obj.scale.set(sc, sc * 0.85, sc);
		} else if (part.kind === "well") {
			part.obj.position.x = Math.sin(elapsed * 1.4) * 0.25;
			part.obj.position.z = Math.cos(elapsed * 1.1) * 0.25;
			part.obj.scale.x = 0.45 + Math.sin(elapsed * 2.2) * 0.18;
		}
	}

	// Hero pose & smooth elevation tracking
	hero.position.set(s.x, s.y + (pendingSteps.length ? Math.abs(Math.sin(elapsed * 12)) * 0.06 : 0), s.z);
	if (hero.children[2] && hero.children[3]) {
		const swing = pendingSteps.length ? Math.sin(elapsed * 12) * 0.15 : 0;
		hero.children[2].position.z = swing;
		hero.children[3].position.z = -swing;
	}

	// Smoothly interpolate resident NPC rigs to authoritative scheduled positions
	for (const [id, rig] of npcRigs) {
		const a = s.actors[id as NpcId];
		if (!a) continue;
		const tx = isSurface ? scheduledActorPose(id as NpcId, s.simTime + (elapsed % 10)).x : a.x;
		const tz = isSurface ? scheduledActorPose(id as NpcId, s.simTime + (elapsed % 10)).z : a.z;
		const targetX = Math.hypot(tx - a.x, tz - a.z) < 8 ? tx : a.x;
		const targetZ = Math.hypot(tx - a.x, tz - a.z) < 8 ? tz : a.z;
		rig.position.x = T.MathUtils.damp(rig.position.x, targetX, 3.5, dt);
		rig.position.z = T.MathUtils.damp(rig.position.z, targetZ, 3.5, dt);
		rig.position.y = heightAt(rig.position.x, rig.position.z, s.floorId);
		rig.rotation.y = Math.atan2(s.x - rig.position.x, s.z - rig.position.z);
	}

	// Gently bob beacons & floating quest badges
	for (const b of propBeaconGroup.children) {
		if (b instanceof T.Mesh) b.rotation.y = elapsed * 1.4;
	}
	for (const qb of questBadgeGroup.children) {
		qb.rotation.y = elapsed * 2.1;
		qb.position.y += Math.sin(elapsed * 3.2) * 0.004;
	}
	if (activeTool) refreshOverlays();

	// Relic halo gently hovers & rotates above the hero cowl (matches original reference screenshots!)
	const halo = hero.getObjectByName("relicHalo");
	if (halo) {
		const count = Math.min(7, 2 + s.seals.length + s.unlockedAbilities.length);
		halo.children.forEach((dot, i) => {
			dot.visible = i < count;
		});
		halo.rotation.y = Math.sin(elapsed * 0.9) * 0.22;
		halo.position.y = Math.sin(elapsed * 2.2) * 0.04;
	}

	// Lighting, fog & time of day — warm tabletop-diorama balance for regions.ts interiors!
	const cfg = graphics.config();
	const night = isSurface ? (1 - Math.cos((s.clockHour / 24) * Math.PI * 2)) * 0.45 : 0.28;
	lanternLight.position.set(s.x + 0.8, s.y + 2.4, s.z + 1.1);
	lanternLight.intensity = isSurface ? 9.5 + Math.sin(elapsed * 7) * 0.8 : 7.5;
	if (isSurface) {
		let best = LOCATIONS[0];
		let bestD = Infinity;
		for (const loc of LOCATIONS) {
			const d = Math.hypot(loc.x - s.x, loc.z - s.z);
			if (d < bestD) {
				bestD = d;
				best = loc;
			}
		}
		doorGlow.position.set(best.x, heightAt(best.x, best.z, "surface") + 2.6, best.z + 1.2);
		doorGlow.intensity = best.style === "camp" ? 11 + Math.sin(elapsed * 8) * 1.4 : 15;
		doorGlow.visible = bestD < 26;
	} else {
		doorGlow.visible = false;
	}
	sun.position.set(s.x - 16, s.y + 26, s.z + 12);
	sun.target.position.set(s.x, s.y, s.z);
	sun.target.updateMatrixWorld();
	const isWarmHall = !isSurface && !interiorIsOutside && interiorRegionId !== 7;
	sun.color.setHex(isWarmHall ? 0xffeacc : 0xc6d8ec);
	sun.intensity = isSurface ? 1.05 - night * 0.45 : interiorIsOutside ? 1.12 : isWarmHall ? 1.26 : 1.05;
	hemi.color.setHex(isWarmHall ? 0xb4c2d8 : 0x8eaac4);
	hemi.groundColor.setHex(isWarmHall ? 0x5c4a3c : 0x2f2d2c);
	hemi.intensity = isSurface ? 1.15 - night * 0.25 : interiorIsOutside ? 1.05 : isWarmHall ? 1.16 : 0.96;
	if (scene.fog instanceof T.Fog) {
		scene.fog.near = isSurface ? cfg.fogNear : interiorIsOutside ? 28 : 34;
		scene.fog.far = isSurface ? cfg.fogFar : interiorIsOutside ? 56 : 62;
		const bgHex = isSurface
			? 0x0c1918
			: interiorIsOutside
				? interiorRegionId === 5
					? 0x1a424f
					: 0x16384d
				: 0x070814;
		scene.fog.color
			.setHex(bgHex)
			.lerp(new T.Color(0x060e16), isSurface ? night : 0);
		if (scene.background instanceof T.Color) scene.background.copy(scene.fog.color);
	}
	motes.position.set(s.x, s.y + Math.sin(elapsed * 0.7) * 0.35, s.z);
	moteMat.opacity = isSurface ? cfg.particleRatio * 0.65 : interiorRegionId === 7 ? 0.34 : 0.24;

	// Camera smoothly handles title cover, Traveler live 3D preview, cinematic intro montage, and gameplay!
	if (introCam) {
		zoom = introCam.zoom;
		const w = Math.max((zoom * innerWidth) / innerHeight, 12);
		Object.assign(camera, {
			left: -w / 2,
			right: w / 2,
			top: (w * innerHeight) / innerWidth / 2,
			bottom: (-w * innerHeight) / innerWidth / 2,
		});
		camera.updateProjectionMatrix();
		const ia = Math.sin(introCam.angle);
		const ib = Math.cos(introCam.angle);
		camera.position.set(introCam.x + ia * 24, 21, introCam.z + ib * 24);
		camera.lookAt(introCam.x, 1.4, introCam.z);
	} else if (previewOpen) {
		hero.rotation.y = elapsed * 0.9;
		const pa = Math.sin(0.42);
		const pb = Math.cos(0.42);
		const offP = innerWidth > 860 ? camera.right * 0.34 : 0;
		camera.position.set(s.x - pb * offP + pa * 17, s.y + 13, s.z + pa * offP + pb * 17);
		camera.lookAt(s.x - pb * offP, s.y + 1.0, s.z + pa * offP);
	} else {
		const off = coverOpen && innerWidth > 860 ? camera.right * 0.32 : 0;
		const a = Math.sin(angle);
		const b = Math.cos(angle);
		// Frame interiors centered on the theater-set room so altar, ritual ring, and waygate exit ALL read at once!
		const cx = isSurface ? s.x - b * off : s.x * 0.25;
		const cz = isSurface ? s.z + a * off : s.z * 0.2 - 0.8;
		camera.position.set(cx + a * 24, s.y + 21, cz + b * 24);
		camera.lookAt(cx, s.y + (isSurface ? 1.2 : 1.0), cz);
	}
	camera.updateMatrixWorld();

	// HUD labels (update only on change!)
	const zLabel = zoneLabel(s.x, s.z, s.floorId);
	if (zoneEl.textContent !== zLabel) zoneEl.textContent = zLabel;
	const leadText = s.ending ? `Ending: ${s.ending.replace(/_/g, " ")}` : s.lead;
	if (questEl.textContent !== leadText) questEl.textContent = leadText;
	const trackedQ = QUEST_DEFS.find(
		(q) => q.id === s.trackedSideQuest && s.quests[q.id]?.status !== "completed",
	);
	const sideText = trackedQ
		? `Side: ${trackedQ.title} · ${NPC_BY_ID[trackedQ.giver].name}`
		: "";
	if (sideQuestEl.textContent !== sideText) {
		sideQuestEl.textContent = sideText;
		sideQuestEl.hidden = !sideText;
	}
	const kick = s.origin
		? `Rootfall · ${s.origin.replace(/_/g, " ")}`
		: `Rootfall · ${s.travelerName}`;
	if (kickerEl.textContent !== kick) kickerEl.textContent = kick;

	// Interactive prompt & floating marker (live key binding!)
	const target = !coverOpen && !activeIntro?.active && panel.hidden ? nearestInteractive(s) : undefined;
	promptEl.hidden = !target;
	if (target) {
		const txt = `${bindings.interact.toUpperCase()} · ${target.label}`;
		if (promptEl.textContent !== txt) promptEl.textContent = txt;
	}
	markEl.hidden = target?.kind !== "npc";
	if (target?.kind === "npc") {
		const npc = s.actors[target.id];
		const pt = new T.Vector3(npc.x, heightAt(npc.x, npc.z, s.floorId) + 2.55, npc.z).project(camera);
		markEl.textContent = NPC_BY_ID[target.id].name;
		markEl.style.left = `${T.MathUtils.clamp((pt.x + 1) * 50, 8, 92)}%`;
		markEl.style.top = `${T.MathUtils.clamp((1 - pt.y) * 50, 14, 88)}%`;
	}

	drawMinimap();
	pipeline.render(cfg.resolution, cfg.bloom);
	document.body.dataset.chunks = String(streamState.activeCount);
	document.body.dataset.released = String(streamer.releasedCount);
	document.body.dataset.floor = s.floorId;
	document.body.dataset.pos = `${Math.round(s.x)},${Math.round(s.z)}`;
	const mem = `${renderer.info.memory.geometries},${renderer.info.memory.textures}`;
	if (document.body.dataset.resources !== mem) document.body.dataset.resources = mem;
	requestAnimationFrame(animate);
}

// Bootstrap from /api/v2
syncHudKeys();
const init = await apiV2({ op: "load" });
syncResponse(init);
applyGraphicsConfig();
showTitleCover();
requestAnimationFrame(animate);
