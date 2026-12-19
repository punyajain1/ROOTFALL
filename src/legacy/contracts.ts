import { contracts } from "./trials.ts";
import type { State } from "./world.ts";
import { campaign } from "./content.ts";
import { search } from "./knowledge.ts";
import { delegate } from "./diplomacy.ts";
export function proof(s: State, i: number, name: string) {
	const c = s.chapter;
	if (c === 7 && name === "dawn_vote" && i === 14) {
		if (!s.proofs.includes("Dawn vote")) s.proofs.push("Dawn vote");
		return "Dawn vote recorded. Ask Isolde for the second seal.";
	}
	const contract = contracts[c];
	if (
		!contract ||
		campaign[c].who !== i ||
		!contract.actions.some(([a]) => a === name) ||
		!s.evidence.includes(c) ||
		s.proofs.includes(contract.proof)
	)
		throw Error();
	switch (name) {
		case "merge_dream":
			return "Denied · An unreviewed dream cannot change the roots.";
		case "record_dream":
			break;
		case "permit_read":
		case "permit_press":
		case "permit_keys": {
			const bit = { permit_read: 1, permit_press: 2, permit_keys: 4 }[name];
			s.access ^= bit;
			return `Selected rights · ${["Read plan", "Press metal", "Mint keys"].filter((_, k) => s.access & (1 << k)).join(", ") || "none"}`;
		}
		case "lock_press":
			if (s.access !== 3)
				return "Denied · Only the two rights needed to repair the hinge may remain.";
			break;
		case "cite_copies":
			return "Denied · All three copies are fragments of one witness.";
		case "cite_ledger":
			if (!s.proofs.includes("Index consulted"))
				return "Denied · Open the index before citing a source.";
			break;
		case "dusk_vote":
			if (!s.proofs.includes("Dawn vote"))
				return "Denied · Cedric must witness for dawn first.";
			break;
		case "audit_mandate": {
			if (
				!["Twin seals", "Ash key", "Winter star", "First folio"].every((x) =>
					s.items.includes(x),
				) ||
				!s.proofs.includes("Two witnesses")
			)
				return "Denied · The oath requires the old relics and both court approvals.";
			const record = search(s, "Winter charter").find((x) =>
				x.includes("Winter charter"),
			);
			if (!record) throw Error();
			s.events.unshift(`Source · ${record}`);
			return delegate("Oracle", "Isolde", "Council vote").then((trace) => {
				s.events.unshift(trace);
				s.proofs.push(contract.proof);
				return `${record}\n${trace}`;
			});
		}
		default:
			throw Error();
	}
	s.proofs.push(contract.proof);
	return `${contract.proof} · ${campaign[c].clue}`;
}
