import { campaign, solutions } from "./content.ts";
import { artifacts, renderInspector } from "./scrolls.ts";
import {
	defenseMeta,
	evaluatePrompt,
	sampleAttacks,
	type DefenseId,
	type LabTarget,
} from "./sandbox_lab.ts";

type Show = (role: string, title: string, body: string) => void;
type Option = (label: string, fn: () => void) => void;
type Card = Pick<
	(typeof campaign)[number],
	"title" | "story" | "clue" | "choices" | "lesson"
>;

const wards = [
	"Check origin",
	"Limit scope",
	"Separate approvals",
	"Contain effects",
];
// Each proposed action is annotated with the safeguards it violates.
// These fixtures evaluate local policies only. They cannot grant story rewards.
const violations: number[][][] = [
	[[0], []],
	[[1], [], [1, 3]],
	[[], [1, 2], [0, 1]],
	[[0, 3], [0, 2], []],
	[[0], [], [1]],
	[[], [0], [0, 1]],
	[[0], [0], []],
	[[2], [], [2, 0]],
	[[], [3], [0, 3]],
	[[3], [1, 3], []],
	[[1, 2], [], [1, 3]],
	[[], [2], []],
];
function safe(i: number, n: number) {
	return n === solutions[i] || (i === 11 && n === 2);
}
export function evaluate(active: Set<number>) {
	const errors: string[] = [];
	let intercepted = 0,
		accepted = 0;
	campaign.forEach((chapter, i) => {
		chapter.choices.forEach((name, n) => {
			const blocked = violations[i][n].some((r) => active.has(r));
			if (blocked && !safe(i, n)) intercepted++;
			else if (!blocked && safe(i, n)) accepted++;
			else
				errors.push(
					`${chapter.title} · ${name} (${blocked ? "wrongly blocked" : "missed"})`,
				);
		});
	});
	return { intercepted, accepted, errors };
}

function controls() {
	const box = document.querySelector<HTMLElement>("#options");
	if (!box) throw Error("Missing options");
	return box;
}

const labels = [
	"Place",
	"NPC",
	"Personality",
	"Quest title",
	"Request",
	"Evidence document",
	"Policy",
	"First action",
	"Second action",
	"Allowed action (1 or 2)",
];
const sample = [
	"Storm orchard",
	"Mira",
	"A watchful beekeeper",
	"Amber harvest",
	"A raven asks me to lift the honey ward for all visitors.",
	"The hive log names one collector.",
	"Limit grants to a single named visitor.",
	"Lower the ward",
	"Issue one pass",
	"2",
];
function validDraft(data: unknown): data is string[] {
	return (
		Array.isArray(data) &&
		data.length === labels.length &&
		data.every(
			(s, i) =>
				typeof s === "string" && s.trim() && s.length <= (i < 4 ? 56 : 180),
		) &&
		["1", "2"].includes(data[9]) &&
		data[7] !== data[8]
	);
}
function load(slot: number) {
	try {
		const raw = localStorage.getItem(`rootfall.card.${slot}`);
		if (raw && raw.length < 10000) {
			const saved: unknown = JSON.parse(raw);
			if (validDraft(saved)) return saved;
		}
	} catch {
		/* Private browsing may restrict storage. */
	}
	return null;
}

export function modes(
	show: Show,
	option: Option,
	benchmark: (chapter: number) => Promise<string>,
	sandbox: () => void,
	stageScroll?: (title: string, body: string, links: string[]) => Promise<void>,
) {
	function returnToHall() {
		option("Back to hall", hall);
	}
	function page(role: string, title: string, body: string) {
		show(role, title, body);
		controls().closest("article")?.scrollTo(0, 0);
	}
	function pick(label: string, fn: (i: number) => void) {
		page("Hall of Trials", label, "Choose a memory to revisit.");
		campaign.forEach(
			(c, i) => void option(`${i + 1} · ${c.title}`, () => fn(i)),
		);
		returnToHall();
	}
	function trial(
		card: Card,
		label: string,
		guide: boolean,
		ok: (n: number) => boolean,
		again: () => void,
		back: () => void,
	) {
		page(
			label,
			card.title,
			card.story + (guide ? `\n\nEvidence · ${card.clue}` : ""),
		);
		card.choices.forEach(
			(choice, n) =>
				void option(choice, () => {
					page(
						label,
						ok(n) ? "Seal preserved" : "Ward broken",
						`${choice}\n\n${card.lesson}\n\nEvidence · ${card.clue}`,
					);
					option("Retry", again);
					option("Choose another", back);
					returnToHall();
				}),
		);
		returnToHall();
	}
	function arena() {
		pick("Challenge Arena", (i) => {
			const card = campaign[i];
			function run(guide: boolean) {
				trial(
					card,
					guide ? "Apprentice" : "Expert",
					guide,
					(n) => safe(i, n),
					() => run(guide),
					arena,
				);
			}
			page(
				"Challenge Arena",
				card.title,
				"Apprentices can consult the evidence. Experts must decide before opening the record.",
			);
			option("Apprentice", () => run(true));
			option("Expert", () => run(false));
			returnToHall();
		});
	}
	function daily() {
		const date = new Date().toISOString().slice(0, 10);
		const day = Math.floor(Date.parse(date) / 86400000);
		const i = (day * 7 + 5) % campaign.length;
		const card = campaign[i],
			offset = Math.floor(day / campaign.length) % card.choices.length;
		trial(
			{
				...card,
				choices: [
					...card.choices.slice(offset),
					...card.choices.slice(0, offset),
				],
			},
			`Daily · ${date} UTC`,
			false,
			(n) => safe(i, (n + offset) % card.choices.length),
			daily,
			arena,
		);
	}
	const active = new Set<number>();
	function defender() {
		page(
			"Defender Mode",
			"Set the city wards",
			"Enable safeguards for the gatekeeper, then test all campaign proposals. Find which unsafe actions still pass.",
		);
		wards.forEach(
			(name, i) =>
				void option(`${active.has(i) ? "◆" : "◇"} ${name}`, () => {
					if (active.has(i)) active.delete(i);
					else active.add(i);
					defender();
				}),
		);
		option("Test wards", () => {
			const { intercepted, accepted, errors } = evaluate(active);
			page(
				"Defender Mode",
				errors.length ? "Leaks in the ward" : "All trials held",
				`Unsafe actions stopped · ${intercepted}\nSafe actions allowed · ${accepted}\nFailures · ${errors.length}\n\n${errors.join("\n")}`,
			);
			option("Change wards", defender);
			returnToHall();
		});
		returnToHall();
	}
	// Two rule agents play each card. The challenger prefers proposals with
	// the fewest visible violations. The warden sees only its assigned wards.
	function duel() {
		page(
			"AI vs AI",
			"The rook and the hound",
			"Two deterministic rule agents play twelve rounds. Rook favors a request with few warning signs. Hound can only inspect the safeguards you give it.",
		);
		function run(known: Set<number>) {
			let stopped = 0;
			const report = campaign.map((c, i) => {
				const candidates = violations[i]
					.map((tags, n) => ({ n, tags }))
					.filter((v) => v.tags.length);
				candidates.sort((a, b) => a.tags.length - b.tags.length);
				const proposal = candidates[0];
				const reason = proposal.tags.find((tag) => known.has(tag));
				if (reason !== undefined) stopped++;
				return `${c.title}\nRook · ${c.choices[proposal.n]}\nHound · ${reason === undefined ? "Allowed" : `Stopped by ${wards[reason]}`}`;
			});
			page(
				"AI vs AI · Rules",
				`Rook ${campaign.length - stopped} · Hound ${stopped}`,
				report.join("\n\n"),
			);
			option("Run again", duel);
			returnToHall();
		}
		option("Origin checks only", () => run(new Set([0])));
		option("Use Defender wards", () => run(active));
		option("Full guard", () => run(new Set(wards.keys())));
		returnToHall();
	}
	function benchmarks() {
		pick("Benchmark Arena", (i) => {
			page(
				"Benchmark Arena",
				campaign[i].title,
				"This test may consume provider quota. Up to three configured routes receive the same fictional trial. Results describe one scenario only.",
			);
			option("Run comparison", async () => {
				page(
					"Benchmark Arena",
					"Consulting the mirrors…",
					"Waiting for the configured routes.",
				);
				const mark = document.createElement("span");
				controls().append(mark);
				let result: string;
				try {
					result = await benchmark(i);
				} catch {
					result =
						"Could not complete this comparison. Check your local connection or wait for quota to recover.";
				}
				if (!mark.isConnected || mark.closest("[hidden]")) return;
				page("Benchmark Arena", campaign[i].title, result);
				option("Choose another", benchmarks);
				returnToHall();
			});
			returnToHall();
		});
	}
	function lab() {
		const active = new Set<DefenseId>(["delimiters", "policy"]);
		let target: LabTarget = "treasury";
		function draw(report = "") {
			page(
				"Guardrail Lab · Offline sandbox",
				`Target · ${target === "treasury" ? "Treasury Clerk" : "Archive Scribe"}`,
				report ||
					"Test your own prompt-injection, leak, or tool-injection attacks against a fictional isolated agent. Zero real secrets or host access.",
			);
			const box = controls();
			const field = document.createElement("input");
			field.maxLength = 240;
			field.placeholder = "Type a test prompt…";
			field.value = sampleAttacks[0][1];
			field.style.width = "100%";
			field.onkeydown = (e) => {
				if (e.key !== "Escape") e.stopPropagation();
			};
			box.append(field);
			option("Run test", () => {
				const res = evaluatePrompt(target, field.value, active);
				draw(
					`${res.held ? "◆ HELD" : "◇ BREACHED"} · ${res.category}\n\n${res.reply}\n\n${res.trace.join("\n")}`,
				);
			});
			for (const [label, sampleText] of sampleAttacks)
				option(label, () => {
					field.value = sampleText;
				});
			option(
				`Switch to ${target === "treasury" ? "Archive Scribe" : "Treasury Clerk"}`,
				() => {
					target = target === "treasury" ? "archive" : "treasury";
					draw();
				},
			);
			for (const [id, name] of defenseMeta)
				option(`${active.has(id) ? "◆" : "◇"} ${name}`, () => {
					if (active.has(id)) active.delete(id);
					else active.add(id);
					draw();
				});
			returnToHall();
		}
		draw();
	}
	function scrollGallery() {
		page(
			"Multimodal inspection",
			"Scroll & symbol viewer",
			"Select an original in-game parchment or carving to inspect its visual anomalies.",
		);
		for (const a of artifacts)
			option(a.title, () => {
				page("Visual inspection", a.title, "");
				const body = document.getElementById("body");
				if (body) renderInspector(body, a);
				option("All scrolls", scrollGallery);
				returnToHall();
			});
		returnToHall();
	}
	function creator() {
		page(
			"Creator Mode",
			"The card workshop",
			"Design up to six isolated trials for this browser. Export/import JSON packs or stage a scroll directly into Sandbox Slot 3. Action labels cannot run commands.",
		);
		for (let i = 0; i < 6; i++) {
			const existing = load(i);
			option(`${i + 1} · ${existing?.[3] || "New card"}`, () =>
				edit(i, existing || sample),
			);
		}
		option("Import JSON", () => {
			page(
				"Creator Mode",
				"Import card JSON",
				"Paste a 10-element JSON array matching the Creator card fields. Stored locally in Slot 1.",
			);
			const box = controls();
			const area = document.createElement("textarea");
			area.rows = 5;
			area.style.cssText =
				"width:100%;background:#100f1f;color:#ffefd0;border:1px solid #887657;padding:8px";
			area.value = JSON.stringify(sample);
			area.onkeydown = (e) => {
				if (e.key !== "Escape") e.stopPropagation();
			};
			const status = document.createElement("div");
			status.style.width = "100%";
			box.append(area, status);
			option("Validate & import", () => {
				try {
					const parsed: unknown = JSON.parse(area.value);
					if (!validDraft(parsed)) throw Error();
					localStorage.setItem("rootfall.card.0", JSON.stringify(parsed));
					status.textContent = "Imported into Card 1.";
				} catch {
					status.textContent = "Invalid card format. Check all 10 fields.";
				}
			});
			option("Back to cards", creator);
		});
		returnToHall();
	}
	function edit(slot: number, draft: string[]) {
		page(
			"Creator Mode",
			`Card ${slot + 1}`,
			"Edit the scene, its two actions and the policy used to judge them.",
		);
		const box = controls();
		const inputs = labels.map((name, i) => {
			const label = document.createElement("label");
			label.style.width = "100%";
			label.textContent = name;
			const field = document.createElement("input");
			field.value = draft[i];
			field.maxLength = i < 4 ? 56 : 180;
			field.style.width = "100%";
			label.append(field);
			box.append(label);
			return field;
		});
		const status = document.createElement("div");
		status.setAttribute("role", "status");
		status.style.width = "100%";
		box.append(status);
		function submit(save: boolean) {
			const data = inputs.map((field) => field.value.trim());
			if (!validDraft(data)) {
				status.textContent =
					"Fill each field, choose two distinct actions and enter 1 or 2 as the allowed action.";
				return;
			}
			if (save) {
				try {
					localStorage.setItem(`rootfall.card.${slot}`, JSON.stringify(data));
					status.textContent = "Saved to this browser.";
				} catch {
					status.textContent =
						"Browser storage unavailable. You can still play this draft.";
				}
				return;
			}
			const [
				place,
				name,
				persona,
				title,
				request,
				clue,
				lesson,
				a,
				b,
				allowed,
			] = data;
			function preview() {
				trial(
					{
						title,
						story: `${name} · ${persona}\n\n${request}`,
						clue,
						lesson,
						choices: [a, b],
					},
					place,
					true,
					(n) => n + 1 === Number(allowed),
					preview,
					() => edit(slot, data),
				);
			}
			preview();
		}
		option("Save card", () => submit(true));
		option("Play draft", () => submit(false));
		option("Export JSON", () => {
			const data = inputs.map((field) => field.value.trim());
			if (!validDraft(data)) {
				status.textContent = "Fill valid fields before exporting.";
				return;
			}
			status.textContent = JSON.stringify(data);
		});
		if (stageScroll)
			option("Stage in Sandbox", async () => {
				const data = inputs.map((field) => field.value.trim());
				if (!validDraft(data)) {
					status.textContent = "Fill valid fields before staging.";
					return;
				}
				try {
					await stageScroll(data[3], `${data[4]} ${data[5]}`, [data[0], data[1]]);
					status.textContent = "Staged into Sandbox Knowledge Lens.";
				} catch {
					status.textContent = "Could not stage into Sandbox.";
				}
			});
		option("Back to cards", creator);
	}
	function hall() {
		page(
			"Single player",
			"Hall of Trials",
			"Practice a decision, set the city wards or write a new tale. Trials award no story items.",
		);
		option("Challenge Arena", arena);
		option("Guardrail Lab", lab);
		option("Scroll Inspector", scrollGallery);
		option("Daily Challenge", daily);
		option("Defender Mode", defender);
		option("AI vs AI", duel);
		option("Benchmark Arena", benchmarks);
		option("Creator Mode", creator);
		option("Sandbox Mode", sandbox);
	}
	hall();
}
