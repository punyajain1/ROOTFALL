// Tabbed Evidence Journal (Main Story | Side Quests | Evidence | World)
// and interactive Investigation Board. Keeps user theories separate from facts.

import {
	ABILITY_LABELS,
	ENCOUNTER_DEFS,
	FIND_DEFS,
	INSTITUTION_DEFS,
	INVESTIGATION_DEFS,
	NPC_BY_ID,
	ORIGIN_DEFS,
	QUEST_DEFS,
} from "../shared/rf_catalog.ts";
import { LOCATION_BY_ID } from "../shared/rf_world_map.ts";
import type { InvestigationId, OriginId, ToolAbility, WorldSlotV2 } from "../shared/rf_types.ts";

export type JournalTab = "story" | "quests" | "evidence" | "pack" | "world";

function pixelIconSvg(kind: "seal" | "item" | "tool" | "coin" | "oil"): string {
	if (kind === "seal")
		return '<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><rect x="1" y="1" width="6" height="6" fill="#791926"/><rect x="2" y="2" width="4" height="4" fill="#c34937"/><rect x="3" y="3" width="2" height="2" fill="#f3d57e"/></svg>';
	if (kind === "coin")
		return '<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><rect x="2" y="1" width="4" height="6" fill="#935526"/><rect x="1" y="2" width="6" height="4" fill="#edb854"/><rect x="3" y="2" width="2" height="2" fill="#fff1bc"/></svg>';
	if (kind === "oil")
		return '<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><rect x="3" y="0" width="2" height="2" fill="#866747"/><rect x="2" y="2" width="4" height="5" fill="#227378"/><rect x="2" y="4" width="4" height="2" fill="#f3d57e"/><rect x="3" y="3" width="1" height="1" fill="#fff1bc"/></svg>';
	if (kind === "tool")
		return '<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><rect x="3" y="0" width="2" height="2" fill="#edb854"/><rect x="1" y="2" width="6" height="4" fill="#227378"/><rect x="3" y="3" width="2" height="2" fill="#81ebdc"/><rect x="3" y="6" width="2" height="2" fill="#935526"/></svg>';
	return '<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><rect x="1" y="1" width="6" height="6" fill="#45342a"/><rect x="2" y="2" width="4" height="4" fill="#a9997a"/><rect x="2" y="3" width="3" height="1" fill="#211715"/></svg>';
}

export function renderJournalView(
	host: HTMLElement,
	s: WorldSlotV2,
	activeTab: JournalTab,
	handlers: {
		onTab: (tab: JournalTab) => void;
		onTrack: (id: InvestigationId | "") => void;
		onAcceptQuest: (id: string) => void;
		onTrackQuest: (id: string) => void;
		onDeclineQuest: (id: string) => void;
		onSetTheory: (theory: OriginId) => void;
		onOpenBoard: () => void;
	},
): void {
	host.replaceChildren();
	const activeQuests = Object.values(s.quests).filter((q) => q.status === "active").length;
	const availQuests = Object.values(s.quests).filter((q) => q.status === "available").length;
	const doneQuests = Object.values(s.quests).filter((q) => q.status === "completed").length;

	const summary = document.createElement("div");
	summary.className = "rf-stats";
	summary.textContent = `${s.travelerName} · ${s.coins}c · ${s.xp} XP · Seals ${s.seals.length} · Quests ${doneQuests}/${QUEST_DEFS.length} (${activeQuests} active, ${availQuests} open) · Finds ${s.discoveredFinds.length}/${FIND_DEFS.length}`;
	host.append(summary);

	const tabs = document.createElement("div");
	tabs.className = "rf-tabs";
	for (const [id, label] of [
		["story", "Main Story"],
		["quests", `Side Quests (${availQuests + activeQuests})`],
		["evidence", `Evidence (${s.evidence.length})`],
		["pack", `Pack (${s.items.length + s.seals.length})`],
		["world", "World & Guilds"],
	] as const) {
		const b = document.createElement("button");
		b.type = "button";
		b.textContent = label;
		b.setAttribute("aria-pressed", String(activeTab === id));
		if (activeTab === id) b.className = "rf-tab-active";
		b.onclick = () => handlers.onTab(id);
		tabs.append(b);
	}
	host.append(tabs);

	if (activeTab === "story") {
		const originBox = document.createElement("div");
		originBox.className = "rf-card";
		const oHead = document.createElement("strong");
		oHead.textContent = s.origin
			? `Confirmed Origin: ${ORIGIN_DEFS.find((o) => o.id === s.origin)?.title}`
			: "Your past is still a mystery";
		originBox.append(oHead);
		if (!s.origin) {
			const note = document.createElement("p");
			note.textContent =
				"Pin a theory to revisit as you find clues. Only evidence can prove it.";
			const sel = document.createElement("select");
			sel.ariaLabel = "Personal theory";
			for (const [val, label] of [
				["", "No theory pinned"],
				["forbidden_outsider", "Theory: Invited outsider?"],
				["forgotten_creator", "Theory: Former builder?"],
				["trapped_investigator", "Theory: Trapped inspector?"],
				["architect_experiment", "Theory: Tower experiment?"],
			] as const) {
				const opt = document.createElement("option");
				opt.value = val;
				opt.textContent = label;
				opt.selected = s.playerTheory === val;
				sel.append(opt);
			}
			sel.onchange = () => handlers.onSetTheory(sel.value as OriginId);
			originBox.append(note, sel);
		}
		host.append(originBox);

		for (const def of INVESTIGATION_DEFS) {
			const st = s.investigations[def.id];
			const card = document.createElement("div");
			card.className = "rf-card";
			const top = document.createElement("div");
			top.className = "rf-row-between";
			const t = document.createElement("strong");
			t.textContent = `${s.trackedInvestigation === def.id ? "✦ " : ""}${def.title} [${st.status}]`;
			const trackBtn = document.createElement("button");
			trackBtn.textContent = s.trackedInvestigation === def.id ? "Tracked" : "Track";
			trackBtn.onclick = () => handlers.onTrack(def.id);
			top.append(t, trackBtn);
			const p = document.createElement("p");
			p.textContent = st.consequence || def.question;
			card.append(top, p);
			host.append(card);
		}
	} else if (activeTab === "quests") {
		const ordered = [...QUEST_DEFS].sort((a, b) => {
			const rank = (id: string) => {
				const st = s.quests[id]?.status;
				return st === "active" ? 0 : st === "available" ? 1 : st === "completed" ? 2 : 3;
			};
			return rank(a.id) - rank(b.id);
		});
		for (const q of ordered) {
			const st = s.quests[q.id]?.status || "hidden";
			if (st === "hidden") continue;
			const loc = LOCATION_BY_ID[q.locationId];
			const card = document.createElement("div");
			card.className = `rf-card ${st === "active" ? "rf-primary" : st === "available" ? "rf-quest-open" : ""}`;
			const top = document.createElement("div");
			top.className = "rf-row-between";
			const title = document.createElement("strong");
			title.textContent = `${st === "available" ? "! " : st === "active" ? "✦ " : "✓ "}${q.title} [${st}]`;
			top.append(title);
			const actions = document.createElement("div");
			actions.className = "rf-mini-actions";
			if (st === "available") {
				const acc = document.createElement("button");
				acc.textContent = "Accept";
				acc.onclick = () => handlers.onAcceptQuest(q.id);
				const dec = document.createElement("button");
				dec.textContent = "Skip";
				dec.onclick = () => handlers.onDeclineQuest(q.id);
				actions.append(acc, dec);
			} else if (st === "active") {
				const tr = document.createElement("button");
				tr.textContent = s.trackedSideQuest === q.id ? "Tracked" : "Track";
				tr.onclick = () => handlers.onTrackQuest(q.id);
				actions.append(tr);
			}
			top.append(actions);
			const desc = document.createElement("p");
			desc.textContent = `${q.prompt} — ${NPC_BY_ID[q.giver].name} at ${loc.name} · Reward: +${q.rewardXp} XP, +${q.rewardCoins}c`;
			card.append(top, desc);
			host.append(card);
		}
	} else if (activeTab === "evidence") {
		if (!s.evidence.length) {
			const empty = document.createElement("p");
			empty.textContent = "No evidence logged yet. Inspect the warm cups at your camp.";
			host.append(empty);
		} else {
			for (const e of s.evidence) {
				const card = document.createElement("div");
				card.className = `rf-card ${e.reliability === "copy" ? "rf-copy" : e.reliability === "rumor" ? "rf-rumor" : "rf-primary"}`;
				const head = document.createElement("strong");
				head.textContent = e.title;
				const source = document.createElement("small");
				source.className = "rf-provenance";
				source.textContent = `${e.reliability} · ${e.sourceRoot.replace(/[_:]+/g, " ")}`;
				const body = document.createElement("p");
				body.textContent = `${e.summary}${e.dated ? ` (${e.dated})` : ""}`;
				card.append(head, source, body);
				host.append(card);
			}
		}
		if (s.tasks.length) {
			const tTitle = document.createElement("h4");
			tTitle.textContent = "Courier Deliveries";
			host.append(tTitle);
			for (const task of s.tasks.slice().reverse()) {
				const rem = Math.max(0, Math.round(task.dueAt - s.simTime));
				const row = document.createElement("div");
				row.className = "rf-card";
				row.textContent = `${NPC_BY_ID[task.sender].name} → ${NPC_BY_ID[task.recipient].name} · ${task.label} · ${task.status === "pending" ? `In transit (~${rem}s)` : task.status}`;
				host.append(row);
			}
		}
	} else if (activeTab === "pack") {
		const meta = document.createElement("div");
		meta.className = "rf-pack-meta";
		meta.innerHTML = `<span>Purse: <strong>${Number(s.coins)} crowns</strong></span><span>Seals: <strong>${s.seals.length}</strong></span><span>Carried: <strong>${s.items.length}</strong></span>`;
		host.append(meta);

		const toolsHead = document.createElement("h4");
		toolsHead.textContent = "Investigation Tools";
		host.append(toolsHead);
		const toolsGrid = document.createElement("div");
		toolsGrid.className = "rf-pack-grid";
		for (const ab of Object.keys(ABILITY_LABELS) as ToolAbility[]) {
			const owned = s.unlockedAbilities.includes(ab);
			const slot = document.createElement("div");
			slot.className = `rf-item-slot${owned ? " rf-item-active" : " rf-item-locked"}`;
			slot.title = owned ? ABILITY_LABELS[ab].desc : "Not yet discovered";
			slot.innerHTML = `${pixelIconSvg("tool")}<span><strong>${ABILITY_LABELS[ab].name}</strong><small>${owned ? `Key [${ABILITY_LABELS[ab].key}]` : "Locked"}</small></span>`;
			toolsGrid.append(slot);
		}
		host.append(toolsGrid);

		const itemsHead = document.createElement("h4");
		itemsHead.textContent = "Satchel & Seals";
		host.append(itemsHead);
		const grid = document.createElement("div");
		grid.className = "rf-pack-grid";
		const purseSlot = document.createElement("div");
		purseSlot.className = "rf-item-slot";
		purseSlot.innerHTML = `${pixelIconSvg("coin")}<span><strong>Crowns ×${Number(s.coins)}</strong><small>Currency</small></span>`;
		grid.append(purseSlot);

		for (const seal of s.seals) {
			const slot = document.createElement("div");
			slot.className = "rf-item-slot";
			slot.innerHTML = `${pixelIconSvg("seal")}<span><strong></strong><small>Authority Seal</small></span>`;
			slot.querySelector("strong")?.append(seal.replace(/_/g, " "));
			grid.append(slot);
		}
		for (const item of s.items) {
			const kind = /oil|lamp|lantern/i.test(item) ? "oil" : /seal|wax/i.test(item) ? "seal" : "item";
			const slot = document.createElement("div");
			slot.className = "rf-item-slot";
			slot.innerHTML = `${pixelIconSvg(kind)}<span><strong></strong><small>Satchel</small></span>`;
			slot.querySelector("strong")?.append(item);
			grid.append(slot);
		}
		host.append(grid);

		if (s.sealToken) {
			const rec = document.createElement("div");
			rec.className = "rf-card rf-primary";
			rec.textContent = `Verified Seal Receipt: ${s.sealToken}`;
			host.append(rec);
		}
	} else {
		const abTitle = document.createElement("h4");
		abTitle.textContent = "Abilities";
		host.append(abTitle);
		const abLine = document.createElement("p");
		abLine.textContent = s.unlockedAbilities
			.map((a) => `${ABILITY_LABELS[a].name} [${ABILITY_LABELS[a].key}]`)
			.join(" · ");
		host.append(abLine);

		const encLine = document.createElement("p");
		encLine.textContent = `Encounters resolved: ${Object.values(s.encounters).filter((e) => e.status === "resolved").length}/${ENCOUNTER_DEFS.length} · Hidden finds: ${s.discoveredFinds.length}/${FIND_DEFS.length}`;
		host.append(encLine);

		const instTitle = document.createElement("h4");
		instTitle.textContent = "Nine Institutions";
		host.append(instTitle);
		for (const inst of INSTITUTION_DEFS) {
			const line = document.createElement("small");
			line.style.display = "block";
			line.style.marginTop = "3px";
			line.textContent = `${inst.name} — ${NPC_BY_ID[inst.primaryActor].name} (${s.actors[inst.primaryActor].activity})`;
			host.append(line);
		}
	}
}

export function renderInvestigationBoard(
	host: HTMLElement,
	s: WorldSlotV2,
	handlers: {
		onAddLink: (from: string, to: string, note: string) => void;
		onRemoveLink: (id: string) => void;
	},
): void {
	host.replaceChildren();
	const hint = document.createElement("p");
	hint.textContent =
		"Choose two clues to connect them. These links are your theories.";
	hint.setAttribute("role", "status");
	const instruction = hint.textContent;
	host.append(hint);

	const board = document.createElement("div");
	board.className = "rf-board";
	const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	// The saved 600 × 420 layout overflows after several finds. Reflow only
	// the presentation, keeping the IDs and the player's links intact.
	const rows = 1 + Math.ceil((s.boardNodes.length - 1) / 2);
	board.style.height = `${rows * 112}px`;
	svg.setAttribute("viewBox", `0 0 100 ${rows * 112}`);
	svg.setAttribute("preserveAspectRatio", "none");
	svg.setAttribute("aria-hidden", "true");
	svg.setAttribute("class", "rf-board-svg");

	const nodes = s.boardNodes.map((n, index) => ({
		...n,
		x: index === 0 || (index === s.boardNodes.length - 1 && index % 2) ? 50 : index % 2 ? 25 : 75,
		y: 56 + Math.ceil(index / 2) * 112,
	}));
	const nodeMap = new Map(nodes.map((n) => [n.id, n]));
	for (const link of s.boardLinks) {
		const a = nodeMap.get(link.from);
		const b = nodeMap.get(link.to);
		if (!a || !b) continue;
		const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
		line.setAttribute("x1", String(a.x));
		line.setAttribute("y1", String(a.y));
		line.setAttribute("x2", String(b.x));
		line.setAttribute("y2", String(b.y));
		line.setAttribute("stroke", "#c34937");
		line.setAttribute("stroke-width", "2");
		line.setAttribute("vector-effect", "non-scaling-stroke");
		svg.append(line);
	}
	board.append(svg);

	let selected = "";
	for (const node of nodes) {
		const card = document.createElement("button");
		card.className = `rf-node rf-node-${node.kind}`;
		card.style.left = `${node.x}%`;
		card.style.top = `${node.y}px`;
		const kind = document.createElement("small");
		kind.textContent = node.kind;
		card.append(kind, document.createTextNode(node.label));
		card.setAttribute("aria-pressed", "false");
		card.onclick = () => {
			if (!selected) {
				selected = node.id;
				card.classList.add("rf-selected");
				card.setAttribute("aria-pressed", "true");
				hint.textContent = `Link “${node.label}” to another clue, or select it again to cancel.`;
			} else if (selected === node.id) {
				selected = "";
				card.classList.remove("rf-selected");
				card.setAttribute("aria-pressed", "false");
				hint.textContent = instruction;
			} else {
				handlers.onAddLink(selected, node.id, "Player connection");
				selected = "";
			}
		};
		board.append(card);
	}
	host.append(board);

	if (s.boardLinks.length) {
		const list = document.createElement("div");
		for (const link of s.boardLinks) {
			const row = document.createElement("div");
			row.className = "rf-chip";
			const a = nodeMap.get(link.from)?.label || link.from;
			const b = nodeMap.get(link.to)?.label || link.to;
			const span = document.createElement("span");
			span.textContent = `${a} ↔ ${b}`;
			const del = document.createElement("button");
			del.textContent = "Remove";
			del.onclick = () => handlers.onRemoveLink(link.id);
			row.append(span, del);
			list.append(row);
		}
		host.append(list);
	}
}
