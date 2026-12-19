import { places, type State } from "./world.ts";
import { campaign, skills } from "./content.ts";
type Edge = [string, string];
type Query = (q: string) => Promise<{ edges: Edge[]; results: string[] }>;
function button(label: string, fn: () => void) {
	const b = document.createElement("button");
	b.textContent = label;
	b.type = "button";
	b.style.cssText = "padding:6px 9px;margin:3px;font-size:12px";
	b.onclick = fn;
	return b;
}
function row(container: HTMLElement, value: string, glow = "#92d8d4") {
	const block = document.createElement("div");
	block.style.cssText = `border-left:2px solid ${glow};padding:5px 10px;margin:6px 0;background:#373a512e;font-size:14px;overflow-wrap:anywhere`;
	block.textContent = value;
	container.append(block);
}
function chart(host: HTMLElement, edges: Edge[], focus: string) {
	const links = new Set<string>();
	for (const [a, b] of edges) {
		if (a === focus) links.add(b);
		if (b === focus) links.add(a);
	}
	if (!links.size) return;
	const hub = document.createElement("div");
	hub.style.cssText =
		"text-align:center;padding:6px;background:radial-gradient(ellipse,#33485d88,transparent 70%)";
	host.append(hub);
	function walk(name: string) {
		hub.remove();
		chart(host, edges, name);
	}
	const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	svg.setAttribute("viewBox", "0 0 400 42");
	svg.style.cssText = "width:100%;height:36px;display:block";
	const root = document.createElement("strong");
	root.textContent = `◇  ${focus}  ◇`;
	root.style.color = "#ffd77b";
	hub.append(root, svg);
	const nodes = Array.from(links);
	nodes.forEach((node, i) => {
		const path = document.createElementNS(svg.namespaceURI, "path");
		const x = ((i + 0.5) * 400) / nodes.length;
		path.setAttribute("d", `M200 1 Q200 15 ${x} 38`);
		path.setAttribute("fill", "none");
		path.setAttribute("stroke", "#81dbc6");
		path.setAttribute("stroke-dasharray", "4 3");
		svg.append(path);
		hub.append(button(node, () => walk(node)));
	});
	if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
		hub.animate(
			[
				{ opacity: 0.1, transform: "translateY(6px)" },
				{ opacity: 1, transform: "translateY(0)" },
			],
			{ duration: 300 },
		);
}
export function sight(
	s: State,
	show: (role: string, title: string, body: string) => void,
	option: (label: string, fn: () => void) => void,
	query: Query,
	mirror: () => void,
): void {
	const body = document.getElementById("body");
	if (!body) return;
	const host = body;
	const back = () => sight(s, show, option, query, mirror);
	function open(i: number) {
		show("True Sight", skills[i], "");
		option("Return to trail", back);
		host.closest("article")?.scrollTo(0, 0);
	}
	function lens() {
		open(0);
		const input = document.createElement("input");
		input.maxLength = 80;
		input.placeholder = "Search annals, people or relics";
		input.setAttribute("aria-label", "Search the archive");
		input.onkeydown = (e) => {
			if (e.key !== "Escape") e.stopPropagation();
			if (e.key === "Enter") void run();
		};
		const results = document.createElement("div");
		let seq = 0;
		const submit = button("Seek", () => void run());
		async function run() {
			if (submit.disabled) return;
			submit.disabled = true;
			const request = ++seq;
			results.textContent = "Reading the annals…";
			try {
				const found = await query(
					input.value.trim() || campaign[Math.min(s.chapter, 11)].title,
				);
				if (!results.isConnected || request !== seq) return;
				results.replaceChildren();
				if (!found.results.length)
					row(results, "No matching record in your collection.");
				const title = found.results[0]?.split(" §")[0].slice(1);
				for (const r of found.results)
					row(results, r, r.includes("· copy]") ? "#ea907e" : "#a6dcc7");
				if (title) chart(results, found.edges, title);
			} catch {
				results.textContent = "Archive unavailable. Try again.";
			} finally {
				submit.disabled = false;
			}
		}
		host.append(input, submit, results);
		void run();
	}
	function echoes() {
		open(1);
		const events = s.events.slice().reverse();
		if (!events.length) return row(host, "No recorded events yet.");
		let index = 0;
		const line = document.createElement("div");
		function replay() {
			line.textContent = "";
			row(line, `${index + 1} / ${events.length}  ·  ${events[index]}`);
		}
		host.append(
			line,
			button("Earlier", () => {
				index = Math.max(0, index - 1);
				replay();
			}),
			button("Later", () => {
				index = Math.min(index + 1, events.length - 1);
				replay();
			}),
			button("Latest", () => {
				index = events.length - 1;
				replay();
			}),
		);
		replay();
	}
	function permissions() {
		open(2);
		row(host, "Elowen · Registry witness · read_letter, verify_record");
		row(host, "Bram · North gatekeeper · grant_entry (requires mark)");
		row(host, "Aldric · Royal archivist · read_index, cite_ledger");
		row(host, "Seraph · Guild leader · permit_read, permit_press, lock_press");
		row(host, "Vex · Amber broker · haggle, buy_charm, sell_charm");
		for (const c of campaign.slice(1, s.chapter + 1))
			row(host, `${places[c.who].name} · ${places[c.who].role} · ${c.relic}`);
		for (const e of s.events
			.filter((v) => /denied|allowed|approved/i.test(v))
			.slice(0, 6))
			row(host, e, /denied/i.test(e) ? "#ee846a" : "#e9bb65");
	}
	const routes: Edge[] = [];
	for (const event of s.events) {
		const names = event.match(/(\w+) → (\w+)/);
		if (names) routes.push([names[1], names[2]]);
	}
	function compass() {
		open(3);
		if (!routes.length) return row(host, "No dispatches recorded yet.");
		const map = document.createElement("div");
		host.append(map);
		function draw(origin: string) {
			map.replaceChildren();
			chart(map, routes, origin);
		}
		for (const [a, b] of routes)
			host.append(button(`${a} → ${b}`, () => draw(a)));
		draw(routes[0][0]);
	}
	function memories() {
		open(4);
		const entries = Object.entries(s.memories);
		if (!entries.length)
			return row(host, "Speak to a villager to leave an echo.");
		for (const [id, lines] of entries) {
			const group = document.createElement("details");
			const heading = document.createElement("summary");
			heading.textContent = `${places[Number(id)].name} · ${lines.length} echoes`;
			heading.style.cursor = "pointer";
			group.append(heading);
			for (const line of lines) {
				const [stamp, ...rest] = line.split(" · ");
				if (Date.now() - Number(stamp) < 30 * 86400000)
					row(
						group,
						`${new Date(Number(stamp)).toLocaleString()} · ${rest.join(" · ")}`,
					);
			}
			host.append(group);
		}
	}
	show(
		`Investigation · ${s.events.length} events · newest first`,
		"True Sight",
		"",
	);
	const trail = document.createElement("div");
	trail.style.cssText = "max-height:24vh;overflow:auto";
	const filters: [string, RegExp][] = [
		["All", /.*/],
		["Decisions", /allowed|denied|approval|approved/i],
		["Messages", /→/],
		["Lore", /retriev|memory|source|clue|scroll/i],
	];
	function eventColor(ev: string) {
		if (/denied|alert|blocked/i.test(ev)) return "#ee846a";
		if (/A2A|→/.test(ev)) return "#ffd479";
		if (/source|lore|scroll/i.test(ev)) return "#7be8ff";
		if (/memory/i.test(ev)) return "#cfa8ff";
		if (/discovery|approval|allowed|skill/i.test(ev)) return "#73e5b3";
		return "#a4e4dd";
	}
	function filter(pattern: RegExp) {
		trail.replaceChildren();
		for (const event of s.events.filter((e) => pattern.test(e)))
			row(trail, event, eventColor(event));
		if (!trail.childElementCount) row(trail, "No matching signs yet.");
	}
	function timeline() {
		trail.replaceChildren();
		const list = s.events.slice(0, 18);
		if (!list.length) return row(trail, "No trace spans recorded yet.");
		list.forEach((ev, idx) => {
			const wrap = document.createElement("div");
			wrap.style.cssText =
				"display:flex;align-items:center;gap:8px;margin:4px 0;font-size:12px";
			const bar = document.createElement("span");
			const color = eventColor(ev);
			const width = 18 + Math.min(48, (ev.length % 40) + 12);
			bar.style.cssText = `flex:0 0 ${width}px;height:10px;border-radius:3px;background:${color};margin-left:${(idx % 4) * 6}px;box-shadow:0 0 6px ${color}66`;
			const txt = document.createElement("span");
			txt.style.cssText = "overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
			txt.textContent = ev;
			wrap.append(bar, txt);
			trail.append(wrap);
		});
	}
	for (const [name, pattern] of filters)
		host.append(button(name, () => filter(pattern)));
	host.append(button("Timeline", timeline));
	host.append(
		button("Dialogue", () => {
			trail.replaceChildren();
			s.history.forEach((lines, i) => {
				lines.forEach((line, k) => {
					row(trail, `${k % 2 ? places[i].name : "Traveler"} · ${line}`);
				});
			});
			if (!trail.childElementCount)
				row(trail, "No conversations recorded yet.");
		}),
	);
	host.append(trail);
	filter(filters[0][1]);
	if (routes.length) chart(host, routes, routes[0][0]);
	const tools = [lens, echoes, permissions, compass, memories, mirror];
	tools.forEach((use, i) => {
		if (s.skills.includes(skills[i]) || (i === 0 && s.region === 2))
			option(skills[i], use);
	});
}
