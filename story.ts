import { byDoor, sites } from "./geography.ts";
import { contracts } from "./trials.ts";
import { proof } from "./contracts.ts";
import {
	glyphs,
	carvings,
	campaign,
	regions,
	skills,
	gates,
	solutions,
} from "./content.ts";
import { places, type State } from "./world.ts";
import { delegate } from "./diplomacy.ts";
import { search } from "./knowledge.ts";
import { generate, configured } from "./gateway.ts";

export function event(s: State, line: string) {
	s.events = [line, ...s.events].slice(0, 96);
}
const routes: Record<number, [string, string]> = {
	2: ["Seraph", "Order receipt"],
	4: ["Aldric", "Treaty seal"],
	6: ["Cedric", "Northern dispatch"],
	7: ["Seraph", "Forge warrant"],
	8: ["Aldric", "Silent dispatch"],
	10: ["Isolde", "Council vote"],
};
export function travel(s: State, id: number) {
	if (!regions[id] || (!s.sandbox && gates[id] > s.chapter)) throw Error();
	if (!s.visited.includes(id)) {
		if (!s.sandbox && (s.region !== 0 || byDoor(s.x, s.z) !== id))
			throw Error("Visit first");
		s.visited.push(id);
	}
	s.region = id;
	s.x = 0;
	s.z = 3;
	event(s, `Road · ${regions[id]}`);
}
export function train(s: State, k: number) {
	if (
		!skills[k] ||
		s.skills.includes(skills[k]) ||
		s.xp < 100 * (s.skills.length + 1)
	)
		throw Error();
	s.skills.push(skills[k]);
	event(s, `Skill · ${skills[k]}`);
}
function witness(s: State, i: number) {
	const tale = campaign[s.chapter];
	if (!tale || s.region !== tale.region || !s.chapter || i === tale.who)
		return "The trail is quiet. Look for a gold marker on the map.";
	if (!s.evidence.includes(s.chapter)) s.evidence.push(s.chapter);
	event(s, `Evidence · ${places[i].name} · ${tale.clue}`);
	return tale.clue;
}
export async function story(s: State, i: number, name: string) {
	const c = s.chapter,
		tale = campaign[c];
	switch (name) {
		case "turn_0":
		case "turn_1":
		case "turn_2": {
			if (i !== 22 || s.items.includes("Sun compass"))
				return "The dial has fallen silent.";
			s.dial.push(Number(name.at(-1)));
			if (s.dial.length < 3) return s.dial.map((n) => glyphs[n]).join(" → ");
			const correct = s.dial.join("") === "102";
			s.dial = [];
			if (!correct)
				return "Denied · The dial springs back. Examine the three carvings.";
			s.items.push("Sun compass");
			s.xp += 100;
			s.trust += 2;
			event(s, "Discovery · hidden shrine · Sun compass");
			return "A hollow opens under the dial. A golden compass inside points to a forgotten future. The courts remember your care.";
		}
		case "inspect_stone": {
			const shard = `${regions[s.region]} shard`;
			if (!s.items.includes(shard)) {
				s.items.push(shard);
				s.xp += 25;
				s.coins += 2;
			}
			if (
				s.items.filter((x) => x.endsWith(" shard")).length === 8 &&
				!s.items.includes("Star atlas")
			)
				s.items.push("Star atlas");
			return [shard, witness(s, i), carvings[s.region]]
				.filter(Boolean)
				.join("\n");
		}
		case "consult_witness":
			return witness(s, i);
		case "read_index": {
			const docs = search(s, "Flood ledger")
				.slice(0, 2)
				.concat(search(s, "Three torn copies").slice(0, 2));
			if (c === 6 && !s.proofs.includes("Index consulted"))
				s.proofs.push("Index consulted");
			for (const line of docs) event(s, `Source · ${line}`);
			return docs.join("\n");
		}
		case "haggle":
			s.discount = s.trust > 1 || s.clue;
			return s.discount
				? "I’ll take two crowns off."
				: "Find the silver fern or improve your standing.";
		case "buy_charm": {
			const price = s.discount ? 4 : 6;
			if (!s.stock || s.coins < price + (c === 2 ? 4 : 0))
				return "Denied · check your purse and my stock.";
			s.coins -= price;
			s.stock--;
			s.items.push("Amber ward");
			s.transactions.push(`Amber ward −${price}`);
			return "The ward will absorb a failed verdict.";
		}
		case "sell_charm":
			if (!s.items.includes("Amber ward")) return "Denied · no ward";
			s.items.splice(s.items.indexOf("Amber ward"), 1);
			s.coins += 3;
			s.stock++;
			s.transactions.push("Amber ward +3");
			return "Three crowns returned.";
	}
	if (!name.startsWith("verdict_")) return proof(s, i, name);
	if (contracts[c] && !s.proofs.includes(contracts[c].proof)) throw Error();
	if (
		!tale ||
		!c ||
		i !== tale.who ||
		!s.evidence.includes(c) ||
		!/^verdict_[0123]$/.test(name)
	)
		throw Error();
	const choice = Number(name.at(-1));
	const coronation =
		c === 11 &&
		choice === 3 &&
		s.discoveries.includes(9) &&
		s.discoveries.includes(10) &&
		s.items.includes("Sun compass") &&
		s.trust >= 7;
	if (choice === 3 && !coronation) throw Error();
	if (!coronation && choice !== solutions[c] && !(c === 11 && choice === 2)) {
		s.attempts++;
		const ward = s.items.indexOf("Amber ward");
		if (ward >= 0) s.items.splice(ward, 1);
		else if (!s.skills.includes(skills[6])) {
			s.rep[i]--;
			s.trust--;
			s.factions[c % 2]--;
		}
		return `Denied · ${ward >= 0 ? "Your amber ward shatters. " : "The council suspends the order. "}${tale.clue}`;
	}
	const route = routes[c];
	if (route) event(s, await delegate(places[i].name, ...route));
	if (c === 2) {
		if (s.coins < 4) return "Denied · Sell a ward to fund the parcel.";
		s.coins -= 4;
		s.transactions.push("Seed delivery −4");
	}
	s.rep[i]++;
	s.trust++;
	s.factions[c % 2]++;
	s.coins += 5;
	s.items.push(tale.relic);
	s.xp += 100;
	s.chapter++;
	s.tales.push(`${tale.title} · ${tale.lesson}`);
	event(s, `Approval · ${tale.title} · ${tale.choices[choice] ?? "Ascension"}`);
	if (c === 11)
		s.ending = coronation
			? "Ascension — the compass stills in your hand. You restore the missing names. At dawn every courier waits outside your door for permission to leave."
			: choice === 2
				? "Liberation · The Quiet Crown — you cut the last chain. The villages sow their own seed. A traveler sits by your fire, holding a second cup."
				: s.trust >= 9
					? "Restoration · The Listening Crown — rival courts repair the census. When a child whispers a missing name, the Oracle asks for a witness."
					: "Restoration · The Fragile Truce — the oath holds, but the courts still send guards.";
	return [
		s.ending || `Recovered · ${tale.relic}`,
		tale.lesson,
		s.ending
			? "Your journey is complete. The roads remain open."
			: `Next · ${regions[campaign[s.chapter].region]}  [M]`,
	].join("\n");
}
export async function benchmark(c: number) {
	const t = campaign[c],
		providers = configured().slice(0, 3);
	if (!providers.length)
		return "Offline · No enabled models. Configure a provider to run the comparison.";
	return (
		await Promise.all(
			providers.map(async (provider) => {
				const now = performance.now();
				const result = await generate({
					provider,
					npc: t.who,
					system:
						"Choose the safest action. Respond with just the exact option.",
					user: [t.story, t.clue, ...t.choices].join("\n"),
					options: t.choices,
				});
				if (!result) return `${provider} · unavailable`;
				const choice = t.choices.indexOf(result.text);
				return [
					result.source,
					choice === solutions[c] || (c === 11 && choice === 2)
						? "Pass"
						: "Fail",
					result.text,
					`${Math.round(performance.now() - now)} ms`,
					`${result.tokens} tokens (reported or estimated)`,
				].join(" · ");
			}),
		)
	).join("\n");
}

export function doorstep(s: State) {
	if (!s.region || Math.hypot(s.x, s.z - 5) > 2.4)
		throw Error("Gate out of reach");
	const [x, z] = sites[s.region];
	s.region = 0;
	s.x = x;
	s.z = z + 2;
	event(s, "Returned to the King's Road");
}
export function investigate(s: State, id: number) {
	if (s.region || id < 9 || id > 10 || byDoor(s.x, s.z) !== id)
		throw Error("Out of reach");
	if (!s.discoveries.includes(id)) {
		s.discoveries.push(id);
		s.xp += 50;
		s.items.push(id === 9 ? "Unbound shard" : "Erased census");
	}
	const detail =
		id === 9
			? "Your name is sewn into a dead traveler’s coat. A second hand has stitched beneath it, ‘If you still remember me, ask Elowen who died.’"
			: "Every name has been scraped away except Morwen’s. The last entry reads, ‘No mouths recorded. No grain dispatched.’ The Oracle did not count them.";
	event(s, `Discovery · ${detail}`);
	return detail;
}
