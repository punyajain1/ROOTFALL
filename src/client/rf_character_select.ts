// Traveler selection screen (appearance, name, cosmetic starting knack).
// IMPORTANT: Never assigns or offers story Origin selection!

import {
	RANDOM_TRAVELER_NAMES,
	STARTING_KNACKS,
	TRAVELER_ARCHETYPES,
} from "../shared/rf_catalog.ts";
import type { StartingKnackId, TravelerAppearanceId } from "../shared/rf_types.ts";

export type TravelerSelection = {
	travelerName: string;
	appearanceId: TravelerAppearanceId;
	startingKnack: StartingKnackId;
};

export function openTravelerSelect(
	initial: TravelerSelection,
	handlers: {
		onPreviewChange: (sel: TravelerSelection) => void;
		onConfirm: (sel: TravelerSelection) => void;
		onBack: () => void;
	},
): () => void {
	const current: TravelerSelection = { ...initial };
	const root = document.createElement("div");
	root.id = "traveler-select";
	root.setAttribute("role", "dialog");
	root.ariaLabel = "Choose Your Traveler";
	root.ariaModal = "true";

	const card = document.createElement("section");
	card.className = "rf-sel-panel";

	const kicker = document.createElement("div");
	kicker.className = "caps";
	kicker.textContent = "A new journey";
	const h2 = document.createElement("h2");
	h2.textContent = "Choose Your Traveler";
	const note = document.createElement("p");
	note.className = "rf-sel-note";
	note.textContent =
		"Choose what you carry. Your past will surface on the road.";

	// Name row
	const nameRow = document.createElement("div");
	nameRow.className = "rf-sel-row";
	const nameLabel = document.createElement("label");
	nameLabel.textContent = "Name";
	const nameInput = document.createElement("input");
	nameInput.maxLength = 28;
	nameInput.value = current.travelerName || "Traveler";
	nameInput.ariaLabel = "Traveler name";
	nameInput.oninput = () => {
		current.travelerName = nameInput.value.trim().slice(0, 28) || "Traveler";
	};
	const randBtn = document.createElement("button");
	randBtn.type = "button";
	randBtn.textContent = "Random";
	randBtn.onclick = () => {
		const pick =
			RANDOM_TRAVELER_NAMES[
				Math.floor(Math.random() * RANDOM_TRAVELER_NAMES.length)
			];
		nameInput.value = pick;
		current.travelerName = pick;
	};
	nameRow.append(nameLabel, nameInput, randBtn);

	// Archetype look cards
	const archHead = document.createElement("h4");
	archHead.textContent = "Appearance & Gear";
	const archGrid = document.createElement("div");
	archGrid.className = "rf-sel-grid";
	const archBtns = new Map<TravelerAppearanceId, HTMLButtonElement>();
	for (const a of TRAVELER_ARCHETYPES) {
		const b = document.createElement("button");
		b.type = "button";
		b.className = `rf-sel-choice${a.id === current.appearanceId ? " rf-sel-active" : ""}`;
		const swatch = document.createElement("i");
		swatch.className = "rf-sel-swatch";
		swatch.style.background = a.accentHex;
		const textWrap = document.createElement("span");
		const t = document.createElement("strong");
		t.textContent = a.title;
		const sub = document.createElement("small");
		sub.textContent = a.subtitle;
		textWrap.append(t, sub);
		b.append(swatch, textWrap);
		b.onclick = () => {
			current.appearanceId = a.id;
			for (const [id, el] of archBtns) {
				el.classList.toggle("rf-sel-active", id === a.id);
				el.setAttribute("aria-pressed", String(id === a.id));
			}
			handlers.onPreviewChange({ ...current });
		};
		b.setAttribute("aria-pressed", String(current.appearanceId === a.id));
		archBtns.set(a.id, b);
		archGrid.append(b);
	}

	// Non-origin Starting Knack
	const knackHead = document.createElement("h4");
	knackHead.textContent = "Starting knack";
	const knackGrid = document.createElement("div");
	knackGrid.className = "rf-sel-knacks";
	const knackBtns = new Map<StartingKnackId, HTMLButtonElement>();
	for (const k of STARTING_KNACKS) {
		const b = document.createElement("button");
		b.type = "button";
		b.className = `rf-sel-choice${k.id === current.startingKnack ? " rf-sel-active" : ""}`;
		const t = document.createElement("strong");
		t.textContent = k.title;
		const sub = document.createElement("small");
		sub.textContent = k.desc;
		b.append(t, sub);
		b.onclick = () => {
			current.startingKnack = k.id;
			for (const [id, el] of knackBtns) {
				el.classList.toggle("rf-sel-active", id === k.id);
				el.setAttribute("aria-pressed", String(id === k.id));
			}
			handlers.onPreviewChange({ ...current });
		};
		b.setAttribute("aria-pressed", String(current.startingKnack === k.id));
		knackBtns.set(k.id, b);
		knackGrid.append(b);
	}

	const actions = document.createElement("div");
	actions.className = "rf-sel-actions";
	const backBtn = document.createElement("button");
	backBtn.type = "button";
	backBtn.textContent = "Back";
	backBtn.onclick = () => {
		cleanup();
		handlers.onBack();
	};
	const startBtn = document.createElement("button");
	startBtn.type = "button";
	startBtn.className = "primary";
	startBtn.textContent = "Begin Journey";
	startBtn.onclick = () => {
		current.travelerName = nameInput.value.trim().slice(0, 28) || "Traveler";
		cleanup();
		handlers.onConfirm({ ...current });
	};
	actions.append(backBtn, startBtn);

	card.append(kicker, h2, note, nameRow, archHead, archGrid, knackHead, knackGrid, actions);
	root.append(card);
	document.body.append(root);
	handlers.onPreviewChange({ ...current });
	startBtn.focus({ preventScroll: true });

	const cleanup = () => {
		root.remove();
	};
	return cleanup;
}
