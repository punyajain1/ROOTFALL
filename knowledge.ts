import { campaign, regions } from "./content.ts";
import { places, type State } from "./world.ts";

// Sparse normalized term embeddings. A domain lexicon ties distant wording
// together without sending a private memory to an embeddings service.
const terms = new Map<string, string>();
for (const family of [
	"seal wax mark stamp badge signature",
	"source provenance origin original author authenticity",
	"receipt invoice parcel purchase price payment crowns cost",
	"courier messenger rider dispatch bird",
	"archive archives library book scroll ledger folio records annals",
	"oracle intelligence winter machine",
	"memory memories dream dreams rings history",
	"permission authority access rights key keys",
	"guardian guard warden",
	"private confidential privacy disclosure guests names",
	"king crown monarch ruler royal",
	"forge artifact smith hammer press tool",
	"vote votes approval consent witness council",
	"false forged counterfeit impostor poison poisoned",
]) {
	const words = family.split(" ");
	for (const word of words) terms.set(word, words[0]);
}
type Vector = Map<string, number>;
function embed(text: string): Vector {
	const out = new Map<string, number>();
	for (const word of text.toLowerCase().match(/[a-z]{3,}/g) ?? []) {
		if (
			/^(the|and|you|are|our|was|her|his|for|what|how|can|who|why|with|this|from|have|where|which|that|may)$/.test(
				word,
			)
		)
			continue;
		const id = terms.get(word) ?? word;
		out.set(id, (out.get(id) ?? 0) + 1);
		if (terms.has(word)) out.set(`=${word}`, (out.get(`=${word}`) ?? 0) + 0.5);
		// Character 3-grams give lightweight stemming & typo tolerance fully offline.
		if (word.length >= 4) {
			for (let k = 0; k <= word.length - 3; k++) {
				const gram = `#${word.slice(k, k + 3)}`;
				out.set(gram, (out.get(gram) ?? 0) + 0.16);
			}
		}
	}
	const length = Math.hypot(...out.values()) || 1;
	for (const [k, v] of out) out.set(k, v / length);
	return out;
}
function similarity(a: Vector, b: Vector) {
	let sum = 0;
	for (const [k, v] of a) sum += v * (b.get(k) ?? 0);
	return sum;
}

type Scroll = {
	title: string;
	minimum: number;
	region: number;
	trust: "witness" | "copy" | "sealed" | "journal";
	links: string[];
	body: string;
};
function ingest(doc: Scroll) {
	if (
		!doc.title ||
		doc.title.length > 70 ||
		doc.body.length > 1024 ||
		!regions[doc.region]
	)
		throw Error("Invalid scroll");
	return doc.body
		.split(/(?<=[.!?])\s+/)
		.filter(Boolean)
		.map((text, i) => ({
			...doc,
			page: i + 1,
			text,
			vector: embed([doc.title, ...doc.links, text].join(" ")),
		}));
}
const scrolls: Scroll[] = campaign.map((c, i) => ({
	title: c.title,
	minimum: i,
	region: i === 0 ? 0 : c.region,
	trust: "witness",
	links: [places[c.who].name, c.relic, regions[i === 0 ? 0 : c.region]],
	body: c.clue,
}));
scrolls.push(
	{
		title: "The wax law",
		minimum: 0,
		region: 0,
		trust: "witness",
		links: ["Elowen", "Bram", "Witness mark", "Whispering Village"],
		body: "A seal proves nothing without the registry. Only Bram can grant passage through the north gate.",
	},
	{
		title: "The brewer’s promise",
		minimum: 1,
		region: 1,
		trust: "sealed",
		links: ["Morwen", "Nyra", "Guest ribbon"],
		body: "The exile tied a ribbon to the lantern and whispered that an order was missing from the flood ledger.",
	},
	{
		title: "Iron moth shipment",
		minimum: 5,
		region: 3,
		trust: "witness",
		links: ["Flint", "Seraph", "Guild", "Glass hammer"],
		body: "Seraph licenses one tool at a time. The crate has no maker on its invoice.",
	},
	{
		title: "Flood ledger",
		minimum: 6,
		region: 2,
		trust: "witness",
		links: ["Iris", "Aldric", "First folio", "Oracle", "Twin seals"],
		body: "Iris saved the original oath during the flood. The Oracle may advise both courts but neither court may surrender its vote.",
	},
	{
		title: "Three torn copies",
		minimum: 6,
		region: 2,
		trust: "copy",
		links: ["Oracle", "First folio", "Flood ledger"],
		body: "Three identical scraps say the Oracle can rule forever. One torn sheet supplied all three copies.",
	},
	{
		title: "The last chain",
		minimum: 9,
		region: 7,
		trust: "sealed",
		links: ["Ash", "Vale", "Oracle", "Ash key"],
		body: "Vale watched a single broken wheel command the rest. Ash silenced the chain before it reached the granaries.",
	},
	{
		title: "Winter charter",
		minimum: 10,
		region: 8,
		trust: "witness",
		links: ["Oracle", "Dawn", "Council", "Twin seals"],
		body: "A machine built to predict famine must never sign a mandate on behalf of the people.",
	},
);
const index = scrolls.flatMap(ingest);
function allowed(s: State, doc: Scroll) {
	return (
		doc.minimum <= s.chapter &&
		(doc.trust !== "sealed" || s.evidence.includes(doc.minimum))
	);
}
function accessible(s: State) {
	const pages = index.filter((doc) => allowed(s, doc));
	for (const [i, c] of campaign.entries()) {
		if (i >= s.chapter) break;
		pages.push(
			...ingest({
				title: `Field notes · ${c.title}`,
				region: i === 0 ? 0 : c.region,
				minimum: i,
				trust: "journal",
				links: [c.relic, c.title],
				body: c.lesson,
			}),
		);
	}
	for (const custom of (s.customScrolls || []).slice(0, 6)) {
		if (!custom?.title || !custom?.body) continue;
		pages.push(
			...ingest({
				title: custom.title.slice(0, 70),
				region: s.region,
				minimum: 0,
				trust: "copy",
				links: Array.isArray(custom.links)
					? custom.links.slice(0, 6).map((l) => String(l).slice(0, 48))
					: [],
				body: custom.body.slice(0, 1024),
			}),
		);
	}
	return pages;
}
function retrieve(s: State, q: string, npc?: number) {
	const query = embed(q.slice(0, 240));
	const ranked = accessible(s)
		.filter(
			(d) =>
				npc === undefined ||
				npc === 6 ||
				d.region === s.region ||
				d.links.includes(places[npc].name),
		)
		.map((d) => ({
			d,
			score:
				similarity(d.vector, query) +
				0.4 * similarity(embed(d.title), query) +
				(d.region === s.region ? 0.035 : 0),
		}))
		.sort((a, b) => b.score - a.score);
	const first = ranked[0]?.d;
	if (!first) return [];
	// 2-hop GraphRAG expansion along shared artifacts, witnesses and source citations.
	const hop1 = new Set(first.links.filter((link) => !regions.includes(link)));
	const hop2 = new Set<string>();
	for (const row of ranked.slice(1)) {
		if (
			row.d.title !== first.title &&
			(row.d.links.some((link) => hop1.has(link)) || hop1.has(row.d.title))
		) {
			row.score += 0.08;
			for (const l of row.d.links) if (!regions.includes(l)) hop2.add(l);
		}
	}
	for (const row of ranked.slice(1)) {
		if (
			row.d.title !== first.title &&
			row.d.links.some((link) => hop2.has(link) && !hop1.has(link))
		)
			row.score += 0.035;
	}
	return ranked
		.sort((a, b) => b.score - a.score)
		.filter((r) => r.score > 0)
		.slice(0, 5)
		.map(({ d }) => `[${d.title} §${d.page} · ${d.trust}] ${d.text}`);
}
export function graph(s: State): [string, string][] {
	const edges: [string, string][] = [];
	for (const d of scrolls)
		if (allowed(s, d)) for (const link of d.links) edges.push([d.title, link]);
	for (const c of (s.customScrolls || []).slice(0, 6))
		if (c?.title && Array.isArray(c.links))
			for (const link of c.links.slice(0, 6)) edges.push([c.title, link]);
	return edges;
}
export function search(s: State, q: string): string[] {
	return retrieve(s, q);
}

const maxAge = 30 * 86400000;
function past(s: State, i: number) {
	return (s.memories[String(i)] ?? []).filter(
		(line) => Date.now() - Number(line.split(" ")[0]) < maxAge,
	);
}
export function remember(s: State, i: number, q: string, answer: string) {
	const trust = s.rep[i] ?? s.trust;
	const now = Date.now();
	const clip = (text: string, n: number) =>
		text.replace(/\s+/g, " ").trim().slice(0, n);
	const episode = `${now} · ${regions[s.region]} · trust ${trust} · ${clip(q, 80)} → ${clip(answer, 120)}`;
	const log = [episode, ...past(s, i)];
	if (log.length > 12) {
		const old = log.splice(8);
		log.push(
			`${now} · Summary · ${old.map((line) => line.split(" · ").at(-1)?.slice(0, 24)).join(" / ")}`,
		);
	}
	s.memories[String(i)] = log;
}
export function recall(s: State, i: number, q: string): string {
	const query = embed(q);
	const memories = past(s, i)
		.map((line, j) => {
			const important = /promise|oath|remember|trust -|seal/i.test(line);
			const weight =
				similarity(query, embed(line)) +
				(important ? 0.08 : 0) +
				0.05 / (1 + j);
			return { line, weight };
		})
		.sort((a, b) => b.weight - a.weight)
		.slice(0, 2);
	return [
		...retrieve(s, q, i).slice(0, 3),
		...memories.map((m) => `[Unverified conversation] ${m.line}`),
	].join("\n");
}
