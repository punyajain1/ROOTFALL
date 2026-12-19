// Server-only InkJS 2.4.0 authored scenes for ROOTFALL v2:
// cup mark reveal, origin convergence, origin memories, drowned bell, and five endings.

import { Compiler, Story } from "inkjs/full";
import { ORIGIN_DEFS } from "../shared/rf_catalog.ts";
import type { EndingId, OriginId, WorldSlotV2 } from "../shared/rf_types.ts";

const bellScript = new Compiler(`
At midnight a bell rang beneath the Archive steps. A scrap in Elowen’s hand reads, “Ring twice and open the north gate.” She never signed it.
* [Compare the bell ledger]
    The register records a funeral peal from last winter. Someone sliced a corner from a burial slip. Bram will inspect the register before he answers.
    -> END
* [Send a runner to Bram]
    The runner returns pale. Bram heard the same chime inside the wall. He will post a second witness before trusting any order.
    -> END
`)
	.Compile()
	.ToJson();

const cupMarkScript = new Compiler(`
Beneath the potter’s stamp sits a second tiny mark: three notched arcs wrapped around a pin.
It matches nothing in the market’s wares — yet the very same notch is cut into the Clock Tower threshold.
* [Ask who invited a stranger] -> END
* [Ask why the tool mark looks familiar] -> END
* [Ask whose field log stopped mid-entry] -> END
* [Ask whether the tower expected me] -> END
`)
	.Compile()
	.ToJson();

export function runBellSceneV2(choice: -1 | 0 | 1): {
	line: string;
	choices: { id: string; label: string }[];
} {
	const vm = new Story(bellScript);
	let line = vm.ContinueMaximally().trim();
	if (choice === 0 || choice === 1) {
		vm.ChooseChoiceIndex(choice);
		line = vm.ContinueMaximally().trim();
	}
	return {
		line,
		choices: vm.currentChoices.map((c: { text: string }, i: number) => ({
			id: String(i),
			label: c.text,
		})),
	};
}

export function runCupMarkScene(questionIndex = -1): {
	line: string;
	choices: { id: string; label: string }[];
} {
	const vm = new Story(cupMarkScript);
	let line = vm.ContinueMaximally().trim();
	if (questionIndex >= 0 && questionIndex < 4) {
		vm.ChooseChoiceIndex(questionIndex);
		line = `${line}\n\n${vm.ContinueMaximally().trim()}`;
	}
	return {
		line,
		choices: vm.currentChoices.map((c: { text: string }, i: number) => ({
			id: `q_${i}`,
			label: c.text,
		})),
	};
}

export function renderOriginReveal(origin: Exclude<OriginId, "">): string {
	const def = ORIGIN_DEFS.find((o) => o.id === origin);
	if (!def) return "";
	const script = new Compiler(`
VAR title = "${def.title}"
Your pulse steadies against the brass gears of the Clock Tower.
Memory returns — not handed down by a clerk, but tested by what you did.
{title}: ${def.revealMemory.replace(/"/g, "'")}
-> END
`)
		.Compile()
		.ToJson();
	const vm = new Story(script);
	return vm.ContinueMaximally().trim();
}

export function renderEndingEpilogue(
	s: WorldSlotV2,
	ending: Exclude<EndingId, "">,
): string {
	const originNote = s.origin
		? ORIGIN_DEFS.find((o) => o.id === s.origin)?.title || ""
		: "an unnamed traveler";
	const warnedNames = s.warnedActors.length
		? s.warnedActors.join(", ")
		: "no one";
	const institutionsFixed = [
		s.registerCorrected ? "the Archive kept dated truth" : "",
		s.workshopRestored ? "the Workshop ran safely" : "",
		s.caravanSettled ? "the Market honored honest weight" : "",
		s.crossingOpen ? "the Crossing stood open under two seals" : "",
		s.memoryRevised ? "the Memory House protected living testimony" : "",
	].filter(Boolean);
	const townLine = institutionsFixed.length
		? `Across the valley, ${institutionsFixed.join("; ")}.`
		: "The nine institutions watched dawn break over the unchanged lanes.";

	const rawInk =
		ending === "liberation"
			? `You divide the tower’s authority among the nine institutions.
No single steward can rewrite a ledger or shut a bridge alone.
When guilds disagree over the autumn harvest, they argue loud and long in the rain — free, imperfect, and human.
As ${originNote}, you walk back down into a noisy market square.
${townLine}
-> END`
			: ending === "become_architect"
				? `You set your palm upon the brass key and take the oath.
The great clock settles to a steady chime; roofs stay dry and grain weights balance.
Yet when morning lanterns rise on the bridge, you watch them only from the high glass chamber.
As ${originNote}, you keep the valley safe at the cost of ever leaving the tower.
${townLine}
-> END`
				: ending === "escape"
					? `You reconstruct the northern road and step across the threshold before the thirteenth bell strikes.
Behind you, the mist closes over the roofs of Whispering Village.
Warned before your departure: ${warnedNames}.
${
	s.warnedActors.length
		? "Those you warned carried lanterns and second copies into the hills before dawn."
		: "No one knew the chime was coming; the village woke staring at an empty road."
}
As ${originNote}, you keep your freedom and carry the question of who remains.
-> END`
					: ending === "restoration"
						? `You feed the earlier register copy into the brass drum.
Missing names bloom across the census roll, and lights flicker back on inside the Abandoned Settlement.
Yet friends pause mid-sentence — the memories formed since that older copy fade like chalk in rain.
As ${originNote}, you gave back who they were at the cost of who they became since.
${townLine}
-> END`
						: `You lay the missing resident’s testimony beside the tower’s hidden record.
Both the Memory House and the Clock Tower turn the brass pins together.
Every lantern in the valley flares white, returning control of memory to the people who lived it.
The last scrap of your own past dissolves into dawn light — spent so no steward may edit another mind again.
As ${originNote}, you leave the tower door unlatched behind you.
${townLine}
-> END`;
	const vm = new Story(new Compiler(rawInk).Compile().ToJson());
	return vm.ContinueMaximally().trim();
}
