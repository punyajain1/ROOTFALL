import { social } from "./routines.ts";
import { type State, places } from "./world.ts";
import { campaign } from "./content.ts";
export function restore(raw: Partial<State> | null | undefined, base: State) {
	const safe = raw && typeof raw === "object" ? raw : {};
	const s = { ...base, ...safe };
	if (safe.stage === 4 && safe.chapter === undefined) {
		s.chapter = 1;
		s.xp = Math.max(s.xp, 100);
	}
	s.visited = Array.isArray(safe.visited)
		? [...safe.visited]
		: [...base.visited];
	s.items = Array.isArray(safe.items) ? [...safe.items] : [...base.items];
	s.skills = Array.isArray(safe.skills) ? [...safe.skills] : [...base.skills];
	s.evidence = Array.isArray(safe.evidence)
		? [...safe.evidence]
		: [...base.evidence];
	s.proofs = Array.isArray(safe.proofs) ? [...safe.proofs] : [...base.proofs];
	s.tales = Array.isArray(safe.tales) ? [...safe.tales] : [...base.tales];
	s.rumors = Array.isArray(safe.rumors) ? [...safe.rumors] : [...base.rumors];
	s.transactions = Array.isArray(safe.transactions)
		? [...safe.transactions]
		: [...base.transactions];
	s.events = Array.isArray(safe.events) ? [...safe.events] : [...base.events];
	s.dial = Array.isArray(safe.dial) ? [...safe.dial] : [...base.dial];
	s.rep = Array.isArray(safe.rep) ? [...safe.rep] : [...base.rep];
	while (s.rep.length < 22) s.rep.push(0);
	s.bonds = Array.isArray(safe.bonds) ? [...safe.bonds] : [...base.bonds];
	while (s.bonds.length < 9) s.bonds.push(0);
	s.news = Array.isArray(safe.news) ? [...safe.news] : [...base.news];
	while (s.news.length < 20) s.news.push("");
	s.factions = Array.isArray(safe.factions)
		? [...safe.factions]
		: [...base.factions];
	while (s.factions.length < 2) s.factions.push(0);
	s.memories =
		safe.memories &&
		typeof safe.memories === "object" &&
		!Array.isArray(safe.memories)
			? { ...safe.memories }
			: {};
	s.history = Array.isArray(safe.history)
		? safe.history.map((h) => (Array.isArray(h) ? [...h] : []))
		: base.history.map(() => []);
	while (s.history.length < 22) s.history.push([]);
	s.bellChoice =
		safe.bellChoice === 0 || safe.bellChoice === 1 ? safe.bellChoice : -1;
	s.bellAnswered = s.bellChoice !== -1 && safe.bellAnswered === true;
	s.cellar = Boolean(safe.cellar);
	s.rev =
		typeof safe.rev === "number" && safe.rev >= 0 ? Math.floor(safe.rev) : 0;
	s.customScrolls = Array.isArray(safe.customScrolls)
		? safe.customScrolls
				.filter(
					(c) =>
						c &&
						typeof c === "object" &&
						typeof c.title === "string" &&
						typeof c.body === "string",
				)
				.slice(0, 6)
				.map((c) => ({
					title: c.title.slice(0, 70),
					body: c.body.slice(0, 1024),
					links: Array.isArray(c.links)
						? c.links.slice(0, 6).map((l) => String(l).slice(0, 48))
						: [],
				}))
		: [];
	return s;
}
// One low-frequency social turn per active session. No background model requests.
export function advance(s: State, now = Date.now()): boolean {
	const tick = Math.floor(now / 45000);
	if (tick <= s.ticks) return false;
	s.ticks = tick;
	social(s, tick);
	if (s.bellChoice !== -1 && !s.bellAnswered) {
		s.bellAnswered = true;
		const response =
			s.bellChoice === 0
				? "I matched the signature to a burial slip. The bell cannot command this gate."
				: "I posted a second witness at the wall. Neither of us will answer the bell alone.";
		s.news[1] = response;
		const message = `Bram → Elowen · ${response}`;
		s.rumors = [message, ...s.rumors].slice(0, 12);
		s.events = [message, ...s.events].slice(0, 96);
		return true;
	}
	const a = 2 * s.region + (s.region ? 2 : 0),
		b = a + 1;
	const [from, to] = tick % 2 ? [a, b] : [b, a];
	const rumor = s.ending
		? "The roads are quiet. Travelers speak of the final mandate."
		: (s.rep[from] || 0) < 0 || (from < 2 && s.trust < 0)
			? "Mind the traveler. A ruling was refused."
			: s.items.includes("Sun compass")
				? "A hidden compass woke beneath the crypt."
				: s.chapter
					? `${campaign[Math.min(s.chapter - 1, 11)].relic} has changed hands.`
					: s.stage >= 2
						? "Elowen sent word of a false decree."
						: "A seal was copied at dawn.";
	s.news[from] = rumor;
	const line = `${places[from].name} → ${places[to].name} · ${rumor}`;
	s.rumors = [line, ...s.rumors].slice(0, 12);
	s.events = [line, ...s.events].slice(0, 96);
	return true;
}
