import { inspect } from "./rf_inspect.ts";
// Main ROOTFALL v2 browser client.
// Orchestrates Three.js open-world streaming, adaptive laptop graphics, interiors,
// NPC rigs, True Sight / Whisperglass / Memory Lantern / Knowledge Lens overlays,
// fog map, journal, investigation board, audio and campaign transport.

import * as T from "three";
import { device, leave, request } from "./rf_transport.ts";
import { createAudio } from "../legacy/audio.ts";
import {
	bindingLabels,
	bindingError,
	keyName,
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
	buildGlove,
	buildInteriorScene,
	buildQuestBadge,
	populateFloorNpcs,
	type AnimatedPart,
} from "./rf_buildings.ts";
import { openTravelerSelect, type TravelerSelection } from "./rf_character_select.ts";
import { makeNightSky, starName } from "./rf_sky.ts";
import { homeMenu, titleReel } from "./rf_home.ts";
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
	nearbyInteractions,
	WORLD_PROPS,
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

// Direct rendering on Low uses the canvas antialiaser. Medium uses FXAA and detailed presets use SMAA.
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;

const scene = new T.Scene();
scene.background = new T.Color(0x0a1414);
scene.fog = new T.Fog(0x0a1414, 34, 68);
const camera = new T.OrthographicCamera(-12, 12, 8, -8, 0.1, 140);

const eyes = new T.PerspectiveCamera(72, innerWidth / innerHeight, 0.045, 150);
const skyTime = { value: 0 };
let sky: ReturnType<typeof makeNightSky> | undefined;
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
sun.shadow.normalBias = 0.025;
sun.shadow.radius = 2.2;
const hemi = new T.HemisphereLight(0x7d9bb5, 0x2c2822, 1.0);
const lanternLight = new T.PointLight(0xffb861, 11, 11);
const doorGlow = new T.PointLight(0xf3b860, 15, 11);
scene.add(sun, hemi, lanternLight, doorGlow);

const pipeline = createPipeline(renderer, scene, camera);
const audio = createAudio();
const graphics = new AdaptiveGraphics(loadGraphicsPreference(), "medium");
const streamer = new WorldChunkStreamer(scene, (group) => {
	// Warm building shaders during idle time in the same lighting environment.
	void renderer.compileAsync(group, firstPerson ? eyes : camera, scene);
});
const distantTower = buildDistantTower();
scene.add(distantTower);

const glove=buildGlove();
glove.hand.visible=false;
scene.add(eyes);
eyes.add(glove.hand);
let reach=0;
let hero = buildHeroRig("oxblood_wayfarer");
let heroAppearance = "oxblood_wayfarer";
scene.add(hero);

function setHeroAppearance(id: WorldSlotV2["appearanceId"]): void {
	if (heroAppearance === id) return;
	heroAppearance = id;
	glove.dress(id);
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
// A firefly crossing the near plane must not turn into a screen-sized square.
moteMat.depthWrite = false;
moteMat.onBeforeCompile = (shader) => {
	shader.vertexShader = shader.vertexShader.replace(
		"#include <logdepthbuf_vertex>",
		`gl_PointSize = min(gl_PointSize, 5.0);
		#include <logdepthbuf_vertex>`,
	);
	shader.fragmentShader = shader.fragmentShader.replace(
		"#include <map_particle_fragment>",
		`#include <map_particle_fragment>
		diffuseColor.a *= 1.0 - smoothstep(0.15, 0.5, length(gl_PointCoord - 0.5));`,
	);
};
const motes = new T.Points(moteGeo, moteMat);
scene.add(motes);

let angle = 0.42;
let zoom = 14.5;
let zoomGoal: number | undefined;
let orbitSpeed = 0;
let stride = 0;
let walkWeight = 0;
let crouch = 0;
let cameraHeight = 0;
let lastFloor = "";
let crossingDoor = false;
let headMotion = true;
try { headMotion = localStorage.getItem("rootfall.headMotion") !== "off"; } catch { /* private browsing */ }
let bindings: Bindings = loadBindings();
let captureBinding: BindingKey | "" = "";
let activeTool: ToolAbility | "" = "";
let soundVolume = 0.4;
let ambience = 0.6;
let stepDistance=0;
document.addEventListener("visibilitychange",()=>audio.pause(document.hidden));
let musicVolume = 0.55;
let activeNpcTalk: NpcId | "" = "";
let hasLegacySaves = false;
let hasV2Saves = false;
let lastSlots: ActionReplyV2["slots"] = [];
let s: WorldSlotV2;
let waiting = false;
let movementVersion = 0;
let pendingSteps: [number, number][] = [];
let apiChain = Promise.resolve();
let abortTalk: AbortController | undefined;
let coverOpen = true;
let reel: ReturnType<typeof titleReel> | undefined;
const stranger = buildHeroRig("amber_bearer");
stranger.visible = false;
for (const mesh of stranger.children) {
	if (mesh instanceof T.InstancedMesh && mesh.material instanceof T.MeshLambertMaterial)
		mesh.material.color.setHex(0x18192b);
	else if (mesh.name === "relicHalo") mesh.visible = false;
}
scene.add(stranger);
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

const viewTools = reqEl("#view-tools");
const viewBtn = reqEl<HTMLButtonElement>("#view-mode");
const starsBtn = reqEl<HTMLButtonElement>("#watch-stars");
const starLabel = reqEl("#star-label");
const reticle = reqEl("#reticle");
let firstPerson = false;
let pitch = -0.05;
let stargazing: { firstPerson: boolean; angle: number; pitch: number } | undefined;
let focused = false;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
let turnX = 0;
let turnY = 0;
let fieldOfView = 72;
let drag: { x: number; y: number; moved: boolean; id: number } | undefined;
function canLook() {
	return firstPerson && !coverOpen && !activeIntro?.active && panel.hidden;
}
function releaseLook() {
	turnX = turnY = 0;
	if (document.pointerLockElement === canvas) document.exitPointerLock();
	drag = undefined;
	focused = false;
}
function toggleView() {
	releaseLook();
	stargazing = undefined;
	firstPerson = !firstPerson;
	pitch = -0.05;
	if (firstPerson)
		showCaption(
			`Drag to look · Click to interact · Hold right click to focus · ${bindings.mouseLook.toUpperCase()} mouse lock`,
		);
	else captionEl.hidden = true;
}
function toggleStars() {
	turnX = turnY = 0;
	if (s.floorId !== "surface") return showCaption("Step outside to see the stars.");
	if (stargazing) {
		({ firstPerson, angle, pitch } = stargazing);
		stargazing = undefined;
		if (!firstPerson) releaseLook();
	} else {
		stargazing = { firstPerson, angle, pitch };
		firstPerson = true;
		focused = false;
		angle = 0;
		pitch = 0.78;
		keys.clear();
		captionEl.hidden = true;
	}
}
viewBtn.onclick = toggleView;
starsBtn.onclick = toggleStars;
function look(dx: number, dy: number) {
	const sensitivity = (0.004 * eyes.fov) / 72;
	turnX -= dx * sensitivity;
	turnY -= dy * sensitivity;
}
canvas.addEventListener("contextmenu", (e) => {
	if (canLook()) e.preventDefault();
});
canvas.addEventListener("pointerdown", (e) => {
	if (!canLook() || !e.isPrimary) return;
	if (e.button === 2) {
		focused = true;
		return;
	}
	if (e.button !== 0) return;
	if (document.pointerLockElement === canvas) return triggerInteract();
	canvas.setPointerCapture(e.pointerId);
	drag = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
});
canvas.addEventListener("pointermove", (e) => {
	if (!canLook() || !drag || drag.id !== e.pointerId) return;
	const dx = e.clientX - drag.x,
		dy = e.clientY - drag.y;
	if (!drag.moved && Math.hypot(dx, dy) < 4) return;
	drag = { x: e.clientX, y: e.clientY, moved: true, id: e.pointerId };
	look(dx, dy);
});
document.addEventListener("mousemove", (e) => {
	if (canLook() && document.pointerLockElement === canvas) look(e.movementX, e.movementY);
});
window.addEventListener("pointerup", (e) => {
	if (e.button === 2) focused = false;
	if (drag?.id !== e.pointerId) return;
	const tap = !drag.moved;
	drag = undefined;
	if (tap && canLook()) triggerInteract();
});
window.addEventListener("pointercancel", releaseLook);
document.addEventListener("pointerlockerror", () =>
	showCaption("Mouse capture unavailable. Drag to look around."),
);
function toggleMouse() {
	if (!canLook()) return;
	if (document.pointerLockElement === canvas) return releaseLook();
	if (!canvas.requestPointerLock) return showCaption("Drag to look around.");
	canvas.requestPointerLock()?.catch(() => showCaption("Drag to look around."));
}
function interactionTarget() {
	if (!firstPerson) return nearestInteractive(s);
	if (stargazing || pitch > 0.85) return;
	let best: ReturnType<typeof nearestInteractive>;
	let score = -Infinity;
	for (const t of nearbyInteractions(s)) {
		const point =
			t.kind === "npc"
				? s.actors[t.id]
				: t.kind === "prop"
					? WORLD_PROPS.find((p) => p.id === t.id)
					: t.kind === "door"
						? s.floorId === "surface"
							? t.loc
							: { x: 0, z: 5 }
						: t.kind === "find"
							? t.find
							: t.enc;
		if (!point) continue;
		const dx = point.x - s.x,
			dz = point.z - s.z;
		const distance = Math.hypot(dx, dz);
		const alignment = distance < 0.6 ? 1 : -(dx * Math.sin(angle) + dz * Math.cos(angle)) / distance;
		// Compare the horizontal sight line to the visible field, with extra room for nearby objects.
		const halfWidth = Math.atan(Math.tan(eyes.fov * Math.PI / 360) * eyes.aspect);
		if (alignment < Math.cos(Math.min(0.95, halfWidth + 0.1))) continue;
		const weight = alignment - 0.08 * t.dist;
		if (weight > score) {
			best = t;
			score = weight;
		}
	}
	return best;
}

function renderScale() {
	const cfg = graphics.config();
	// Keep supersampling bounded on Retina displays, especially while on battery.
	const ceiling = {low: 0.8, medium: 1, high: 1.25, ultra: 1.5}[cfg.id];
	const pixels = Math.sqrt(3800000 / Math.max(1, innerWidth * innerHeight));
	const ideal = cfg.id === "low" ? 0.8 : cfg.id === "medium" ? 1 : Math.max(1.1, devicePixelRatio);
	return Math.min(ideal, ceiling, pixels);
}

function applyGraphicsConfig(): void {
	eyes.aspect = innerWidth / innerHeight;
	eyes.updateProjectionMatrix();
	const cfg = graphics.config();
	renderer.shadowMap.enabled = cfg.shadows;
	if (sun.shadow.mapSize.x !== cfg.shadowSize) {
		sun.shadow.mapSize.set(cfg.shadowSize, cfg.shadowSize);
		if (sun.shadow.map) {
			sun.shadow.map.dispose();
			sun.shadow.map = null;
		}
	}
	const scale = renderScale();
	renderer.setSize(
		Math.max(1, Math.round(innerWidth * scale)),
		Math.max(1, Math.round(innerHeight * scale)),
		false,
	);
	pipeline.resize(innerWidth, innerHeight, scale, cfg.bloomStrength, cfg.bloom, cfg.id);
	streamer.setPreset(cfg.id);
	updateOrtho();
	document.body.dataset.graphics = `${graphics.mode}:${graphics.effective}`;
	document.body.dataset.resolution = String(scale);
}

function updateOrtho() {
	const w = Math.max((zoom * innerWidth) / innerHeight, 12);
	Object.assign(camera, {
		left: -w / 2,
		right: w / 2,
		top: (w * innerHeight) / innerWidth / 2,
		bottom: (-w * innerHeight) / innerWidth / 2,
	});
	camera.updateProjectionMatrix();
}

window.addEventListener("resize", applyGraphicsConfig);
window.addEventListener("wheel", (e) => {
	if (panel.hidden && !coverOpen && !activeIntro?.active) {
		if(firstPerson){
			fieldOfView=T.MathUtils.clamp(fieldOfView+e.deltaY*0.04,42,88);
			return;
		}
		zoomGoal = T.MathUtils.clamp((zoomGoal ?? zoom) + e.deltaY * 0.01, 9, 22);
	}
});

function apiV2(body: Record<string, unknown>, signal?: AbortSignal): Promise<ActionReplyV2> {
	return request(body, signal, bodyEl);
}

function showPanel(role: string, title: string, body: string): void {
	captureBinding = "";
	releaseLook();
	panel.querySelector(".rf-examine")?.remove();
	panel.hidden = false;
	panel.classList.remove("wide");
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
	captureBinding = "";
	abortTalk?.abort();
	abortTalk = undefined;
	activeNpcTalk = "";
	panel.querySelector(".rf-examine")?.remove();
	panel.hidden = true;
	panel.classList.remove("wide");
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
			if (device) showPanel("Local saves", "Could not save movement", "Close other game tabs, check site storage and reload before continuing.");
		});
}
setInterval(flushSteps, 200);
if (device) document.addEventListener("visibilitychange", () => {
	if (document.hidden) flushSteps();
});
window.addEventListener("pagehide", () => {
	if (!pendingSteps.length) return;
	const batch = pendingSteps;
	pendingSteps = [];
	leave(batch);
});

// Low-frequency simulation poll so delayed courier tasks resolve live even while idling!
setInterval(() => {
	if (waiting || coverOpen || previewOpen || activeIntro?.active || document.hidden || keys.size || pendingSteps.length) return;
	apiChain = apiChain
		.then(async () => {
			const motionAtRequest = movementVersion;
            const res = await apiV2({ op: "load" });
            if (!waiting && movementVersion === motionAtRequest && !pendingSteps.length && res.s && res.hasV2Saves) {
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
	zoomGoal = undefined;
	if (stargazing) {
		firstPerson=stargazing.firstPerson;
		stargazing=undefined;
	}
	pitch=-0.05;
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
		angle = firstPerson ? 0 : 0.25;
	} else {
		streamer.update(s.x, s.z, elapsed, true, true);
		zoom = 14.5;
		if (firstPerson) angle = Math.PI;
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
		if (payload.op === "door" && res.s.floorId !== s.floorId && !document.hidden && !reduceMotion.matches) {
			// Only animate after permission. Freeze local walking until the new floor is mounted.
			crossingDoor = true;
			keys.clear();
			let hinge: T.Object3D | undefined;
			scene.traverse((obj) => {
				if (obj.name !== "doorHinge" || !obj.parent) return;
				const { x, z } = obj.parent.position;
				if (Math.hypot(x - s.x, z - s.z) < 3.5) hinge = obj;
			});
			const duration = hinge ? 280 : 150;
			canvas.animate([{ opacity: 1 }, { opacity: 0.08 }], { duration, easing: "ease-in" });
			const start = performance.now();
			const animateDoor = () => {
				if (!crossingDoor || !hinge) return;
				const delta = performance.now() - start;
				hinge.rotation.y = -1.16 * T.MathUtils.smoothstep(delta, 0, duration);
				if (delta < duration) requestAnimationFrame(animateDoor);
			};
			animateDoor();
			await new Promise((resolve) => setTimeout(resolve, duration));
			canvas.animate([{ opacity: 0.08 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
		}
		syncResponse(res);
		if (res.line?.startsWith("Denied")) audio.sfx("deny");
		else if (res.soundCue) audio.sfx("allow");
		onDone?.(res);
	} catch (e) {
		showPanel("Notice", "Action paused", e instanceof Error ? e.message : "Error");
		addBtn("Close", closePanel);
	} finally {
		crossingDoor = false;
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
	if (waiting || !panel.hidden || coverOpen || activeIntro?.active) return;
	const target = interactionTarget();
	if (!target) return;
	if (target.kind === "door") {
		void runOp({ op: "door" }, (res) => {
			if(res.role === "Sealed Threshold") return renderReplyDialog(res,()=>undefined);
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
				(res) => {
                    renderReplyDialog(res, (c) => openProp(c));
                    const detail=inspect(target.id,firstPerson,res.role||"",()=>audio.contact(target.id));
                    if(detail){
                        bodyEl.before(detail);
                        audio.contact(target.id);
                    }
                },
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
	showPanel(`Atlas · ${bindings.map.toUpperCase()}`, "Whispering Village & Beyond", "");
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
	showPanel(`Journal · ${bindings.journal.toUpperCase()}`, "Field Notes", "");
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
	showPanel("Investigation Board · B", "Threads of Evidence", "");
	panel.classList.add("wide");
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
	reqEl("#sight").setAttribute("aria-pressed", String(activeTool === "true_sight"));
	showCaption(
		activeTool
			? `${ABILITY_LABELS[ab].name} active — ${ABILITY_LABELS[ab].desc}`
			: "Investigation overlay hidden.",
	);
	refreshOverlays();
}

function openMenu(): void {
	panel.classList.remove("wide");
	showPanel("ROOTFALL · Single Player", "Menu & Settings", hasLegacySaves ? "Original saves are preserved separately." : "Adaptive graphics, saves, audio, and controls.");
	addBtn("Resume", closePanel, true);
	addBtn("Graphics & Display", openGraphicsMenu);
    addBtn("Sound mix",()=>{
        showPanel("Settings","Sound mix","Use the speaker on the toolbar to enable audio.");
        for(const name of ["Effects","Ambience","Music"]){
            const label=document.createElement("label");
            label.textContent=name;
            label.style.display="grid";
            const input=document.createElement("input");
            input.type="range";input.max="100";
            input.value=String(100*(name==="Effects"?soundVolume:name==="Ambience"?ambience:musicVolume));
            input.oninput=()=>{
                const level=Number(input.value)/100;
                if(name==="Effects") soundVolume=level;
                else if(name==="Music")musicVolume=level;
                else ambience=level;
                audio.setVolumes(soundVolume,musicVolume);
                audio.environment(ambience,0,0);
            };
            label.append(input);bodyEl.append(label);
        }
        addBtn("Back",openMenu);
    });
	addBtn("Controls & Keys", openControlsMenu);
	addBtn("Save Slots", openSlotsMenu);
	const local = device;
	if (local) addBtn(`Live AI · ${local.live() ? "On" : "Off"}`, () => {
		if (local.live()) {
			local.toggle();
			openMenu();
			return;
		}
		showPanel("Optional online feature", "Live AI dialogue", "When you type to a character, your message and the character ID go to this site's chat service and its AI provider. Avoid personal details. Your saves stay here. Offline replies work without this feature.");
		addBtn("Enable live dialogue", () => { local.toggle(); openMenu(); });
		addBtn("Cancel", openMenu);
	});
	addBtn("World Map", openMap);
	addBtn("Journal & Pack", () => openJournal());
	addBtn("Replay Prologue", () => {
		closePanel();
		launchIntro(s.travelerName || "Traveler", false);
	});
	addBtn("Return to title", () => {
		void runOp({op:"load"}, () => {
			closePanel();
			showTitleCover();
		});
	});
	addBtn("Restart Journey", () => {
		showPanel("Confirm Restart", "Start this slot fresh?", "This erases progress in the current slot. Your other journeys are safe.");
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
		`Render scale: ${renderScale().toFixed(2)}× · Shadows: ${cfg.shadows ? `${cfg.shadowSize}px` : "Off"} · Bloom: ${cfg.bloom ? "On" : "Off"}\n${cfg.id === "ultra" ? "SMAA + MSAA · N8AO" : cfg.id === "high" ? "SMAA · N8AO" : cfg.id === "medium" ? "FXAA" : "Canvas AA"} · Prefetched chunks used: ${streamer.prefetchHits}\nMeasured p95 frame: ${graphics.lastP95Ms || "warming up"} ms · Travel stalls logged separately: ${graphics.travelStalls}\n\nClues, characters, collisions, and story outcomes stay identical across every preset.`,
	);
	addBtn(`Head motion · ${headMotion ? "On" : "Off"}`, () => {
		headMotion = !headMotion;
		try { localStorage.setItem("rootfall.headMotion", headMotion ? "on" : "off"); } catch { /* private browsing */ }
		openGraphicsMenu();
	});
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
		"Your journeys",
		"Save Slots",
		hasLegacySaves
			? "Original saves are preserved separately. Choose a journey or explore freely in the sandbox."
			: "Choose a story slot or explore freely in the sandbox.",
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
	const previousView = { zoom, angle };
	keys.clear();
	activeIntro = startIntroMontage(
		name,
		bindings,
		!persistSeen,
		(cue) => {
			if (cue === "bell") audio.sfx("relic");
			else if (cue === "hearth") audio.sfx("allow");
		},
		(inspect) => {
			activeIntro = undefined;
			zoom = previousView.zoom;
			angle = previousView.angle;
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
			if (inspect) {
				const target = nearestInteractive(s);
				if (target?.kind === "prop" && target.id === "camp_cups") triggerInteract();
			} else if (persistSeen) showCaption(s.lastSoundCue);
		},
	);
}

// Title Screen overlay with restored brass tree crest, rising embers, and Traveler Select!
function showTitleCover(): void {
	releaseLook();
	firstPerson=false;
	stargazing=undefined;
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
	const corner = `<svg class="rf-inlay" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor"><path d="M6 46V6H46M12 32V12H32M6 27L27 6"/><path d="M6 1L11 6L6 11L1 6Z" fill="#88532a"/></svg>`;
	cover.insertAdjacentHTML("beforeend", corner.repeat(4));
	sec.innerHTML = `<div class="dial"><svg viewBox="0 0 128 128" fill="none" stroke="currentColor" aria-hidden="true">
		<circle cx="64" cy="64" r="58" opacity=".42"/>
		<circle cx="64" cy="64" r="54" opacity=".68" stroke-width="4" stroke-dasharray="1 4.655"/>
		<circle cx="64" cy="64" r="48" opacity=".3"/>
		<path d="M64 1l4 5-4 5-4-5zM64 117l4 5-4 5-4-5zM1 64l5-4 5 4-5 4zM117 64l5-4 5 4-5 4z" fill="#a16a32"/>
	</svg>${CREST_SVG}</div>`;
	const h1 = document.createElement("h1");
	h1.textContent = "ROOTFALL";
	const sub = document.createElement("div");
	sub.className = "caps";
	sub.textContent = "The Clock Tower Mystery";
	const premise = document.createElement("p");
	premise.className = "rf-premise";
	premise.textContent = "Everyone remembers a world you don’t.";
	const story = document.createElement("p");
	story.className = "rf-story";
	story.textContent = "You’re the only human in a kingdom of AI agents. Someone is rewriting their memories. Explore the kingdom, question witnesses and find out who shared your fire before you forget them, too.";
	const strip = document.createElement("div");
	strip.className = "rf-features";
	strip.textContent = "Open World   ✦   Living AI Kingdom   ✦   Four Origins   ✦   Five Endings";
	sec.append(h1, sub, premise, story, strip);
	function leaveTitle() {
		cover.remove();
		coverOpen = false;
		reel = undefined;
		stranger.visible = false;
		audio.tick(elapsed,0,false,false,false);
		applyGraphicsConfig();
	}
	function startJourney(slotId:number) {
		leaveTitle();
		coverOpen = true;
		if (device) void navigator.storage?.persist?.().catch(() => false);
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
				setHeroAppearance(s.appearanceId);
				showTitleCover();
			},
			onConfirm: (sel) => {
				previewOpen = false;
				coverOpen = false;
				void runOp(
					{
						op: "new_game",
						slotId,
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
	}
	const playing = homeMenu(cover, sec, {
		save:s, slots:lastSlots, hasSave:hasV2Saves, backups:device?.backups,
		play:startJourney,
		load:id=>{
			leaveTitle();
			void runOp({op:"slot",id},closePanel);
		},
		resume:()=>{
			leaveTitle();
			closePanel();
		},
		mode:()=>graphics.mode,
		setMode:mode=>{
			graphics.setMode(mode,performance.now());
			saveGraphicsPreference(mode);
			applyGraphicsConfig();
		},
		sound:audio.isOn,
		toggle:()=>reqEl("#sound").click(),
	});
	reel = titleReel(cover, playing, audio.titleBell);
	if (hasLegacySaves && !hasV2Saves) {
		const note = document.createElement("div");
		note.className = "rf-legacy-note";
		note.textContent = "Original saves are preserved separately.";
		sec.append(note);
	}

	cover.append(sec);
	document.body.append(cover);
}

function syncHudKeys(): void {
	hotbar();
	viewBtn.dataset.key=bindings.view.toUpperCase();
	starsBtn.dataset.key=bindings.stars.toUpperCase();
	reqEl("#mapbox").title = `World map [${bindings.map.toUpperCase()}]`;
}

function openControlsMenu(): void {
	captureBinding = "";
	panel.classList.remove("wide");
	showPanel(
		"Controls & Key Bindings",
		"Field Guide",
		"First person • Drag to look, click to interact, hold right click to focus. Scroll to zoom. Page Up / Down tilt the camera. Escape releases the mouse. Click any key below to remap it.",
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
		btn.onblur = () => {
            if (captureBinding !== k) return;
            captureBinding = "";
            btn.textContent = bindings[k].toUpperCase();
        };
        btn.onclick = () => {
            btn.focus();
            captureBinding = k;
			btn.textContent = "…";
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
	const k = keyName(e.key);
	if (captureBinding) {
		e.preventDefault();
		if (e.repeat) return;
        if (k !== "escape") {
            const issue = bindingError(bindings, captureBinding, k);
            if (issue) {
                const warning = bodyEl.querySelector("[role=alert]") ?? document.createElement("div");
                warning.setAttribute("role","alert");
                warning.textContent = issue;
                bodyEl.prepend(warning);
                panel.scrollTop = 0;
                return;
            }
            bindings[captureBinding] = k;
			saveBindings(bindings);
			syncHudKeys();
		}
		captureBinding = "";
		openControlsMenu();
		return;
	}
	if (coverOpen || crossingDoor) return;
	if (k === "escape") {
		if(panel.hidden && document.pointerLockElement===canvas) return releaseLook();
		if(panel.hidden && stargazing) return toggleStars();
		panel.classList.remove("wide");
		closePanel();
		return;
	}
	if (e.target instanceof HTMLElement && e.target.matches("input,textarea,select")) return;
	if (k === "space" && panel.hidden && Object.values(bindings).includes(k)) e.preventDefault();
    if (!panel.hidden && (k==="arrowleft"||k==="arrowright")) {
        const control=panel.querySelectorAll<HTMLButtonElement>(".rf-examine button")[k==="arrowleft"?0:1];
        if(control){e.preventDefault();control.click();return;}
    }
    if (e.repeat) return;
	if (k === bindings.map) return openMap();
	if (k === bindings.journal) return openJournal();
	if (k === "b") return openBoard();
	if (k === bindings.menu) return openMenu();
	if (k === bindings.sight || k === "1") return toggleAbility("true_sight");
	if (k === "2") return toggleAbility("knowledge_lens");
	if (k === "3") return toggleAbility("whisperglass");
	if (k === "4") return toggleAbility("memory_lantern");
	if (!panel.hidden) return;
	if (k === bindings.view) return toggleView();
	if (k === bindings.stars) return toggleStars();
	if (k === bindings.mouseLook) return toggleMouse();
	if (k === bindings.north) {
		orbitSpeed = turnX = turnY = 0;
		angle = 0;
		pitch = stargazing ? 0.78 : -0.05;
	}
	else if (k === bindings.interact) triggerInteract();
	else keys.add(k);
});
window.addEventListener("keyup", (e) => keys.delete(keyName(e.key)));
window.addEventListener("blur", () => {
    keys.clear();
    releaseLook();
    if (captureBinding) openControlsMenu();
});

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

function gait(rig: T.Group, phase: number, weight: number) {
	const swing = Math.sin(phase) * weight * 0.48;
	const left = rig.getObjectByName("leftLeg");
	const right = rig.getObjectByName("rightLeg");
	if (left && right) {
		left.rotation.x = swing;
		right.rotation.x = -swing;
	}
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
	const canMove = !waiting && !coverOpen && !activeIntro?.active && panel.hidden && !crossingDoor;
	let distance = 0;
	if (canMove) {
		if (zoomGoal !== undefined && !firstPerson) {
			zoom = reduceMotion.matches ? zoomGoal : T.MathUtils.damp(zoom, zoomGoal, 16, dt);
			if (Math.abs(zoomGoal - zoom) < 0.005) {
				zoom = zoomGoal;
				zoomGoal = undefined;
			}
			updateOrtho();
		}
		if (firstPerson) {
			// Integrate every pointer delta, independent of browser event frequency.
			const blend = reduceMotion.matches ? 1 : 1 - Math.exp(-47 * dt);
			angle += turnX * blend;
			pitch = T.MathUtils.clamp(pitch + turnY * blend, -1.48, 1.52);
			turnX *= 1 - blend;
			turnY *= 1 - blend;
		}
		const orbit = (key(bindings.orbitRight) - key(bindings.orbitLeft)) * (firstPerson ? -1.9 : 1.9);
		orbitSpeed = reduceMotion.matches ? orbit : T.MathUtils.damp(orbitSpeed, orbit, 22, dt);
		angle += orbitSpeed * dt;
		if(firstPerson) pitch=T.MathUtils.clamp(pitch+(key("pageup")-key("pagedown"))*dt*1.5,-1.48,1.52);
		const a = Math.sin(angle);
		const b = Math.cos(angle);
		const u = key(bindings.right) - key(bindings.left) + key("arrowright") - key("arrowleft");
		const v = key(bindings.down) - key(bindings.up) + key("arrowdown") - key("arrowup");
		const len = Math.hypot(u, v);
		if (len > 0 && !stargazing) {
			const sp = key(bindings.crouch) ? WALK_SPEED * 0.52 : key(bindings.sprint) ? SPRINT_SPEED : WALK_SPEED;
			const dx = ((b * u + a * v) * dt * sp) / Math.max(1, len);
			const dz = ((b * v - a * u) * dt * sp) / Math.max(1, len);
			const prevX = s.x;
			const prevZ = s.z;
			if (movePlayerV2(s, dx, dz)) {
				movementVersion++;
				pendingSteps.push([s.x - prevX, s.z - prevZ]);
				if (pendingSteps.length >= 16) flushSteps();
				distance = Math.hypot(s.x - prevX, s.z - prevZ);
				const delta = Math.atan2(dx, dz) - hero.rotation.y;
				hero.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-20 * dt));
			}
		}
		audio.setVolumes(soundVolume, musicVolume);
		const outside=s.floorId==="surface";
        const bank=riverCenterZ(s.x)-s.z;
        const river=outside?Math.max(0,1-Math.abs(bank)/11):0;
        const camp=outside && Math.hypot(s.x,s.z-58)<7;
        const market=outside && Math.hypot(s.x,s.z-4)<9;
        const region=outside?(camp||river>0.64?1:market?4:5):interiorRegionId;
        audio.environment(ambience,river,-Math.sin(angle)*Math.sign(bank));
        stepDistance+=distance;
        const contact=stepDistance>=0.94;
        if(contact)stepDistance%=0.94;
        audio.tick(elapsed,region,distance>0,Boolean(key(bindings.sprint)),s.weather==="rain"&&outside,{hearth:camp||!outside,stride:contact});
	}

	const titleCam = reel?.(dt);
	if (titleCam && !document.hidden) audio.forest(elapsed);
	const introCam = titleCam ?? activeIntro?.sampleCamera(dt);
	const fp = firstPerson && !coverOpen && !introCam;
	if (fp && s.floorId === "surface" && !sky) {
		sky = makeNightSky(skyTime);
		scene.add(sky);
	}
	if (!reduceMotion.matches) skyTime.value = elapsed;
	if (sky) sky.visible = fp && s.floorId === "surface";
	const isSurface = !!introCam || s.floorId === "surface";
	// Replaying from indoors borrows exterior scenery without moving the player.
	if (interiorGroup) interiorGroup.visible = !introCam;
	hero.visible = titleCam ? titleCam.index === 0 : !introCam || (s.floorId === "surface" && activeIntro?.beatIndex !== 2 && activeIntro?.beatIndex !== 3);
	if(fp) hero.visible=false;
	npcGroup.visible = titleCam ? false : !introCam || s.floorId === "surface";
	propBeaconGroup.visible = questBadgeGroup.visible = overlayGroup.visible = !introCam;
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
		if (part.kind === "camp_cup") part.obj.visible = !titleCam || s.investigations.two_cups.status !== "resolved";
		else if (part.kind === "camp_lamp") part.obj.visible = !titleCam || !s.origin;
		else if (part.kind === "wheel") part.obj.rotation.x = elapsed * 1.2;
		else if (part.kind === "windmill") part.obj.rotation.z = elapsed * 0.55;
		else if (part.kind === "hand_m") part.obj.rotation.z = titleCam && s.towerAuditComplete ? -1.2 : titleCam?.tolls ? 0 : -elapsed * 0.08;
		else if (part.kind === "hand_h") part.obj.rotation.z = titleCam && s.towerAuditComplete ? 2.8 : titleCam?.tolls ? -titleCam.tolls * Math.PI / 6 : -elapsed * 0.015;
		else if (part.kind === "ring") part.obj.rotation.y = elapsed * 0.35;
		else if (part.kind === "cloth") part.update?.(reduceMotion.matches || graphics.config().id==="low" ? 0 : elapsed);
		else if (part.kind === "embers") part.update?.(reduceMotion.matches ? 0 : elapsed);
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
			if (part.obj instanceof T.Mesh) {
				part.obj.material.opacity = fp ? stargazing ? 0 : 0.09 : 0.42;
			}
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

	streamer.updateLighting(camFocusX, camFocusZ);

	// Hero pose & smooth elevation tracking
	stride += distance * 2.55;
	walkWeight = T.MathUtils.damp(walkWeight, distance > 0 ? 1 : 0, 16, dt);
	const squat = canMove && !stargazing ? key(bindings.crouch) : 0;
	crouch = reduceMotion.matches ? squat : T.MathUtils.damp(crouch, squat, 18, dt);
	cameraHeight = lastFloor !== s.floorId || reduceMotion.matches || Math.abs(cameraHeight - s.y) > 0.8
		? s.y : T.MathUtils.damp(cameraHeight, s.y, 22, dt);
	lastFloor = s.floorId;
	hero.position.set(s.x, s.y + Math.abs(Math.sin(stride)) * 0.055 * walkWeight, s.z);
	hero.scale.y = 1 - crouch * 0.23;
	document.body.toggleAttribute("data-crouched", crouch > 0.5);
	gait(hero, stride, walkWeight);
	if (titleCam) {
		hero.position.set(-1.95, heightAt(-1.95, 57.8), 57.8);
		stranger.visible = titleCam.index === 2 || (titleCam.index === 1 && !s.crossingOpen && titleCam.time > 2 && titleCam.time < 8);
		if (stranger.visible) {
			const bridge = titleCam.index === 2;
			const z = bridge ? riverCenterZ(0) + 5 - titleCam.time : 7;
			const x = bridge ? 0 : titleCam.time - 5;
			stranger.position.set(x, heightAt(x,z)+0.035*Math.abs(Math.sin(titleCam.time*6)),z);
			stranger.rotation.y = bridge ? Math.PI : Math.PI/2;
			stranger.children[3].position.z = Math.sin(titleCam.time*6)*0.14;
			stranger.children[4].position.z = -stranger.children[3].position.z;
		}
	}
	// Smoothly interpolate resident NPC rigs to authoritative scheduled positions
	for (const [id, rig] of npcRigs) {
		const a = s.actors[id as NpcId];
		if (!a) continue;
		const tx = isSurface ? scheduledActorPose(id as NpcId, s.simTime + (elapsed % 10)).x : a.x;
		const tz = isSurface ? scheduledActorPose(id as NpcId, s.simTime + (elapsed % 10)).z : a.z;
		const targetX = Math.hypot(tx - a.x, tz - a.z) < 8 ? tx : a.x;
		const targetZ = Math.hypot(tx - a.x, tz - a.z) < 8 ? tz : a.z;
		const dx = targetX - rig.position.x, dz = targetZ - rig.position.z;
		const travel = Math.hypot(dx, dz);
		rig.position.x = T.MathUtils.damp(rig.position.x, targetX, 3.5, dt);
		rig.position.z = T.MathUtils.damp(rig.position.z, targetZ, 3.5, dt);
		rig.position.y = heightAt(rig.position.x, rig.position.z, s.floorId);
		const velocity = Math.max(0, travel - Math.hypot(targetX - rig.position.x, targetZ - rig.position.z));
		rig.userData.phase = (rig.userData.phase ?? 0) + velocity * 3.2;
		gait(rig, rig.userData.phase, Math.min(1, velocity / dt));
		const nearby=Math.hypot(s.x-rig.position.x,s.z-rig.position.z)<7;
        const gesture=nearby&&!reduceMotion.matches&&travel<0.2;
        const rhythm=elapsed*2.1+id.charCodeAt(0);
        rig.rotation.z=T.MathUtils.damp(rig.rotation.z,gesture?Math.sin(rhythm)*0.016:0,6,dt);
        rig.rotation.x=T.MathUtils.damp(rig.rotation.x,gesture&&activeNpcTalk===id?0.06+Math.sin(rhythm*2)*0.04:0,7,dt);
        const facing = travel > 0.25 ? Math.atan2(dx, dz) : Math.atan2(s.x - rig.position.x, s.z - rig.position.z);
		const delta = facing - rig.rotation.y;
		rig.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-8 * dt));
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
	const night = fp && isSurface ? 0.94 : titleCam ? 0.88 : isSurface ? (1 - Math.cos((s.clockHour / 24) * Math.PI * 2)) * 0.45 : 0.28;
	lanternLight.position.set(s.x + 0.8, s.y + 2.4, s.z + 1.1);
	lanternLight.intensity = isSurface ? 9.5 + Math.sin(elapsed * 7) * 0.8 : 7.5;
	if (titleCam) {
		lanternLight.position.set(camFocusX+1,titleCam.height+2,camFocusZ+1);
		lanternLight.intensity = titleCam.tolls === 13 ? 52 : 12 + Math.sin(elapsed*7);
		if (stranger.visible) {
			lanternLight.position.copy(stranger.position);
			lanternLight.position.y += 1.15;
			lanternLight.position.x += 0.55;
			lanternLight.intensity = 6 + Math.sin(elapsed*11) + Math.sin(elapsed*17)*0.5;
		}
	}
	if (isSurface) {
		let best = LOCATIONS[0];
		let bestD = Infinity;
		for (const loc of LOCATIONS) {
			const d = Math.hypot(loc.x - camFocusX, loc.z - camFocusZ);
			if (d < bestD) {
				bestD = d;
				best = loc;
			}
		}
		doorGlow.position.set(best.x, heightAt(best.x, best.z, "surface") + 2.6, best.z + 1.2);
		doorGlow.intensity = best.style === "camp" ? 11 + Math.sin(elapsed * 8) * 1.4 : 15;
		doorGlow.intensity *= 1 - T.MathUtils.smoothstep(bestD, 19, 26);
	} else {
		doorGlow.intensity = 0;
	}
	sun.position.set(camFocusX - 16, s.y + 26, camFocusZ + 12);
	sun.target.position.set(camFocusX, s.y, camFocusZ);
	sun.target.updateMatrixWorld();
	const isWarmHall = !isSurface && !interiorIsOutside && interiorRegionId !== 7;
	sun.color.setHex(isWarmHall ? 0xffeacc : 0xc6d8ec);
	sun.intensity = isSurface ? 1.05 - night * 0.45 : interiorIsOutside ? 1.12 : isWarmHall ? 1.26 : 1.05;
	hemi.color.setHex(isWarmHall ? 0xb4c2d8 : 0x8eaac4);
	hemi.groundColor.setHex(isWarmHall ? 0x5c4a3c : 0x2f2d2c);
	hemi.intensity = isSurface ? 1.18 - night * 0.13 : interiorIsOutside ? 1.05 : isWarmHall ? 1.16 : 0.96;
	if (scene.fog instanceof T.Fog) {
		scene.fog.near = isSurface && fp ? 10 : isSurface ? cfg.fogNear : interiorIsOutside ? 28 : 34;
		scene.fog.far = isSurface && fp ? 29 : isSurface ? cfg.fogFar : interiorIsOutside ? 56 : 62;
		const bgHex = fp && isSurface ? 0x132437 : isSurface
			? 0x0c1918
			: interiorIsOutside
				? interiorRegionId === 5
					? 0x1a424f
					: 0x16384d
				: 0x070814;
		scene.fog.color
			.setHex(bgHex)
			.lerp(new T.Color(0x060e16), isSurface && !fp ? night : 0);
		if (scene.background instanceof T.Color) scene.background.copy(scene.fog.color);
	}
	const wet=isSurface&&s.weather==="rain";
    moteMat.color.setHex(wet?0xb0dce9:0xffdf8c);
    const dust=moteGeo.getAttribute("position");
    const count=Math.round(240*cfg.particleRatio);
    moteGeo.setDrawRange(0,count);
    if(!reduceMotion.matches){
        for(let i=0;i<count;i++){
            const y=dust.getY(i)+dt*(wet?-7:0.12+0.07*Math.sin(elapsed+i));
            dust.setY(i,(y+6)%6);
            dust.setX(i,dust.getX(i)+dt*(wet?0.5:0.18)*Math.sin(elapsed*0.75+i%5));
        }
        dust.needsUpdate=true;
    }
    motes.visible = !fp || !stargazing;
	motes.position.set(camFocusX, (titleCam?.height ?? s.y) + Math.sin(elapsed * 0.7) * 0.35, camFocusZ);
	moteMat.opacity = isSurface ? cfg.particleRatio * 0.65 : interiorRegionId === 7 ? 0.34 : 0.24;

	// Camera smoothly handles title cover, Traveler live 3D preview, cinematic intro montage, and gameplay!
	if (introCam) {
		if (!titleCam) zoom = introCam.zoom;
		const landscape = innerHeight <= 570 && innerWidth > innerHeight;
		const w = Math.max((introCam.zoom * innerWidth) / innerHeight, 9);
		const h = (w * innerHeight) / innerWidth;
		const shift = titleCam ? (innerWidth > 860 ? -w*0.235 : 0) : landscape ? w * 0.27 : 0;
		const lift = titleCam ? 0 : landscape ? 0 : h * (innerWidth < 600 ? 0.23 : 0.18);
		Object.assign(camera, {
			left: shift - w / 2,
			right: shift + w / 2,
			top: h / 2 - lift,
			bottom: -h / 2 - lift,
		});
		camera.updateProjectionMatrix();
		const ia = Math.sin(introCam.angle);
		const ib = Math.cos(introCam.angle);
		camera.position.set(introCam.x + ia * 24, 19.6 + introCam.height, introCam.z + ib * 24);
		camera.lookAt(introCam.x, introCam.height, introCam.z);
	} else if (previewOpen) {
		hero.rotation.y = elapsed * 0.9;
		const pa = Math.sin(0.42);
		const pb = Math.cos(0.42);
		const offP = innerWidth > 860 ? camera.right * 0.34 : 0;
		camera.position.set(s.x - pb * offP + pa * 17, s.y + 13, s.z + pa * offP + pb * 17);
		camera.lookAt(s.x - pb * offP, s.y + 1.0, s.z + pa * offP);
	} else if (!fp) {
		const off = coverOpen && innerWidth > 860 ? camera.right * 0.32 : 0;
		const a = Math.sin(angle);
		const b = Math.cos(angle);
		// Frame interiors centered on the theater-set room so altar, ritual ring, and waygate exit ALL read at once!
		const cx = isSurface ? s.x - b * off : s.x * 0.25;
		const cz = isSurface ? s.z + a * off : s.z * 0.2 - 0.8;
		camera.position.set(cx + a * 24, cameraHeight + 21, cz + b * 24);
		camera.lookAt(cx, cameraHeight + (isSurface ? 1.2 : 1.0), cz);
	}
	const view = fp ? eyes : camera;
	if (fp) {
		const motion = headMotion && !reduceMotion.matches && !focused && !stargazing ? walkWeight : 0;
		const bob = motion * Math.sin(stride * 2) * 0.017;
		eyes.position.set(s.x, cameraHeight + 1.73 - 0.49 * crouch + bob, s.z);
		eyes.rotation.set(pitch, angle, 0, "YXZ");
		const targetFov = focused ? 32 : stargazing ? 74 : fieldOfView + motion * key(bindings.sprint) * (1 - crouch) * 3;
		const fov = Math.abs(targetFov - eyes.fov) < 0.05 || reduceMotion.matches
			? targetFov
			: T.MathUtils.damp(eyes.fov, targetFov, 18, dt);
		if (eyes.fov !== fov) {
			eyes.fov = fov;
			eyes.updateProjectionMatrix();
		}
		sky?.position.copy(eyes.position);
	}
	view.updateMatrixWorld();
	const playing = !coverOpen && !activeIntro?.active && panel.hidden;
	const mode = fp ? (stargazing ? "sky" : "first") : "overhead";
	if (document.body.dataset.view !== mode) {
		document.body.dataset.view = mode;
		viewBtn.textContent = fp ? "Overhead" : "First person";
		starsBtn.textContent = stargazing ? "Return" : "Stargaze";
	}
	viewTools.hidden = !playing;
	starsBtn.hidden = !isSurface;
	reticle.hidden = !fp || !playing;
	const constellation = fp && isSurface && playing ? starName(angle, pitch) : "";
	if (starLabel.textContent !== constellation) starLabel.textContent = constellation;
	starLabel.hidden = !constellation;
	// HUD labels (update only on change!)
	const zLabel = zoneLabel(s.x, s.z, s.floorId);
	if (zoneEl.textContent !== zLabel) zoneEl.textContent = zLabel;
	const leadText = s.ending ? `Ending: ${s.ending.replace(/_/g, " ")}` : s.lead;
	if (questEl.textContent !== leadText) questEl.textContent = leadText;
	const trackedQ = QUEST_DEFS.find(
		(q) => q.id === s.trackedSideQuest && s.quests[q.id]?.status !== "completed",
	);
	const sideText = trackedQ
		? `${trackedQ.title} · ${NPC_BY_ID[trackedQ.giver].name}`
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
	const target = playing ? interactionTarget() : undefined;
	const reaching=fp && target && target.kind!=="npc" ? 1:0;
    reach=reduceMotion.matches?reaching:T.MathUtils.damp(reach,reaching,12,dt);
    glove.hand.visible=fp&&playing&&!stargazing&&reach>.01;
    if(glove.hand.visible){
        const span=.32*Math.tan(eyes.fov*Math.PI/360);
        const sway=reduceMotion.matches?0:Math.sin(stride)*walkWeight*.008;
        glove.hand.scale.setScalar(Math.min(1,eyes.aspect)*span/.232);
        glove.hand.position.set(span*Math.min(1.14,eyes.aspect*.64),span*(-1.56+.84*reach)+sway,-.32);
        glove.hand.rotation.set(.32,.57,.14,"YXZ");
    }
    reticle.classList.toggle("ready",Boolean(target));
	promptEl.hidden = !target;
	if (target) {
		const key = bindings.interact.toUpperCase();
		if (promptEl.dataset.key !== key || promptEl.dataset.label !== target.label) {
			promptEl.dataset.key = key;
			promptEl.dataset.label = target.label;
			const badge = document.createElement("kbd");
			badge.textContent = key;
			promptEl.replaceChildren(badge, document.createTextNode(target.label));
		}
	}
	markEl.hidden = target?.kind !== "npc";
	if (target?.kind === "npc") {
		const npc = s.actors[target.id];
		const pt = new T.Vector3(npc.x, heightAt(npc.x, npc.z, s.floorId) + (fp?2.18:2.55), npc.z).project(view);
		markEl.hidden=pt.z>1 || pt.z < -1;
		markEl.textContent = NPC_BY_ID[target.id].name;
		markEl.style.left = `${T.MathUtils.clamp((pt.x + 1) * 50, 8, 92)}%`;
		markEl.style.top = `${T.MathUtils.clamp((1 - pt.y) * 50, 14, 88)}%`;
	}

	drawMinimap();
	pipeline.render(cfg.resolution, cfg.bloom, view);
	document.body.dataset.chunks = String(streamState.activeCount);
	document.body.dataset.prefetched = String(streamer.prefetchHits);
	document.body.dataset.released = String(streamer.releasedCount);
	document.body.dataset.floor = s.floorId;
	document.body.dataset.pos = `${Math.round(s.x)},${Math.round(s.z)}`;
	const mem = `${renderer.info.memory.geometries},${renderer.info.memory.textures}`;
	if (document.body.dataset.resources !== mem) document.body.dataset.resources = mem;
	requestAnimationFrame(animate);
}

// Bootstrap from the active transport.
syncHudKeys();
const init = await apiV2({ op: "load" }).catch((error) => {
	showPanel("ROOTFALL", "Cannot open your journey", error instanceof Error ? error.message : "Check site storage.");
	addBtn("Retry", () => location.reload());
	throw error;
});
syncResponse(init);
applyGraphicsConfig();
showTitleCover();
requestAnimationFrame(animate);
