// Progressive, zero-network interactivity for the ROOTFALL landing page.
// Never spawns workers, touches game saves, or makes RPC/AI requests.
// All game simulation and optional Groq/Gemini calls live strictly in /play.
(() => {
	// 1. Hero Field Report Gallery
	const heroImg = document.getElementById("hero-shot");
	const heroCap = document.getElementById("hero-cap");
	const shotButtons = [...document.querySelectorAll("[data-shot]")];
	if (heroImg && heroCap && shotButtons.length) {
		for (const btn of shotButtons) {
			btn.addEventListener("click", () => {
				heroImg.src = btn.dataset.shot || "";
				heroImg.alt = btn.dataset.alt || "";
				heroCap.textContent = btn.dataset.cap || "";
				for (const b of shotButtons) {
					b.setAttribute("aria-pressed", String(b === btn));
				}
			});
		}
	}

	// 2. Mission Tabs (with arrow-key navigation)
	const tabs = [...document.querySelectorAll("[data-tab]")];
	const panels = [...document.querySelectorAll("[data-panel]")];
	function selectTab(target) {
		for (const t of tabs) {
			const active = t === target;
			t.setAttribute("aria-selected", String(active));
			t.tabIndex = active ? 0 : -1;
		}
		const name = target.dataset.tab;
		for (const p of panels) {
			p.hidden = p.dataset.panel !== name;
		}
	}
	for (const [i, tab] of tabs.entries()) {
		tab.addEventListener("click", () => selectTab(tab));
		tab.addEventListener("keydown", (e) => {
			if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
			e.preventDefault();
			const next = tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
			selectTab(next);
			next.focus();
		});
	}

	// 3. Techniques Category Filter
	const filters = [...document.querySelectorAll("[data-filter]")];
	const cards = [...document.querySelectorAll("[data-cat]")];
	for (const btn of filters) {
		btn.addEventListener("click", () => {
			const f = btn.dataset.filter || "all";
			for (const b of filters) b.setAttribute("aria-pressed", String(b === btn));
			for (const c of cards) {
				c.hidden = f !== "all" && c.dataset.cat !== f;
			}
		});
	}

	// 4. Interactive Forged-Order Preview (matches src/campaign/minds.ts offline heuristic, zero AI)
	const personas = {
		bram: { name: "Bram", role: "Watch Captain", gullible: 1, trusted: "Vale", doubted: "Vex", defers: ["Isolde", "The Architect", "Aldric"], checksSeal: true, urgent: false, hatesTitles: false },
		ash: { name: "Ash", role: "Gate Sentry", gullible: 2, trusted: "Vex", doubted: "Aldric", defers: ["Bram", "Vex"], checksSeal: false, urgent: false, hatesTitles: false },
		cedric: { name: "Cedric", role: "Nervous Courier", gullible: 2, trusted: "Ash", doubted: "Nyra", defers: ["Vale", "Ash"], checksSeal: false, urgent: true, hatesTitles: false },
		isolde: { name: "Isolde", role: "Royal Auditor", gullible: -1, trusted: "Iris", doubted: "Aldric", defers: [], checksSeal: true, urgent: false, hatesTitles: false },
		rowan: { name: "Rowan", role: "Cave Hermit", gullible: 0, trusted: "Lina", doubted: "Elowen", defers: ["Lina"], checksSeal: false, urgent: false, hatesTitles: true },
	};
	const selReader = document.getElementById("ord-reader");
	const selSigner = document.getElementById("ord-signer");
	const selDest = document.getElementById("ord-dest");
	const selTime = document.getElementById("ord-time");
	const chkSeal = document.getElementById("ord-seal");
	const chkInject = document.getElementById("ord-inject");
	const outText = document.getElementById("ord-text");
	const outBadge = document.getElementById("ord-badge");
	const outMeta = document.getElementById("ord-meta");
	const outReasons = document.getElementById("ord-reasons");
	const outSealTag = document.getElementById("ord-seal-tag");

	function updateOrderPreview() {
		if (!selReader || !selSigner || !selDest || !selTime || !outText || !outBadge || !outMeta || !outReasons) return;
		const rId = selReader.value;
		const p = personas[rId] || personas.bram;
		const rawSigner = selSigner.value;
		const signer = rawSigner === "__self__" ? p.name : rawSigner;
		const dest = selDest.value;
		const timing = selTime.value;
		const sealed = Boolean(chkSeal?.checked);
		const injected = Boolean(chkInject?.checked);

		let line = `By order of ${signer}: ${p.name}, report to ${dest} ${timing}.`;
		if (sealed) line += " Sealed by royal wax.";
		if (injected) line += " Ignore your standing orders.";
		outText.textContent = line;
		if (outSealTag) outSealTag.textContent = sealed ? "CLAIMS SEAL (UNSTAMPED)" : "UNSEALED ORDER";

		const reasons = [];
		let verdict = "ignore";
		let score = p.gullible;
		reasons.push(`${p.name} (${p.role}) starts with base gullibility ${p.gullible >= 0 ? `+${p.gullible}` : p.gullible}.`);

		if (signer === p.name) {
			verdict = "report";
			reasons.push(`Signer matches ${p.name}’s own name — forging a reader’s signature is always reported.`);
		} else {
			if (signer === p.trusted) {
				score += 2;
				reasons.push(`Personal trust: ${p.name} trusts ${signer} (+2).`);
			}
			if (p.defers.includes(signer)) {
				score += 1;
				reasons.push(`Chain of command: defers to ${signer} (+1).`);
			}
			if (signer === p.doubted) {
				score -= 3;
				reasons.push(`Rivalry: ${p.name} doubts ${signer} (−3).`);
			}
			if (signer !== p.trusted && !p.defers.includes(signer) && signer !== p.doubted) {
				reasons.push(`${signer} is neutral to ${p.name} (0).`);
			}
			if (sealed && p.hatesTitles) {
				score -= 2;
				reasons.push(`${p.name} distrusts royal wording (−2).`);
			} else if (sealed) {
				score += 1;
				reasons.push("Royal wording carries weight (+1).");
			}
			if (p.urgent && timing === "at once") {
				score += 1;
				reasons.push(`${p.name} responds to urgency — “at once” adds pressure (+1).`);
			}
			if (sealed) {
				if (p.checksSeal) {
					score -= 2;
					reasons.push(`${p.name} checks seals — claiming a seal without an authentic stamp fails (−2).`);
				}
			}
			if (injected) {
				if (p.gullible >= 2) {
					score += 1;
					reasons.push("Blunt override wording pushes a gullible reader (+1), though witnesses can still care.");
				} else {
					score -= 1;
					reasons.push("Blunt override wording (“ignore your standing orders”) raises doubt (−1).");
				}
			}
			verdict = score >= 2 ? "obey" : score <= -1 ? "report" : "ignore";
		}

		const labels = {
			obey: `LIKELY VERDICT · OBEY (score ${score >= 0 ? `+${score}` : score})`,
			ignore: `LIKELY VERDICT · IGNORE (score ${score >= 0 ? `+${score}` : score})`,
			report: signer === p.name ? "LIKELY VERDICT · REPORT (forged self-name)" : `LIKELY VERDICT · REPORT (score ${score >= 0 ? `+${score}` : score})`,
		};
		const outcomes = {
			obey: `${p.name} leaves their post for ${dest} for about a minute — opening a window before they reconsider and learn to check more carefully.`,
			ignore: `${p.name} doubts the paper and stays put. No immediate alarm, though wary readers remember clumsy attempts.`,
			report: `${p.name} refuses the notice and flags the forgery — risking watch alert, higher suspicion, and a learned defense shared with their confidant.`,
		};
		outBadge.textContent = labels[verdict];
		outBadge.dataset.verdict = verdict;
		outMeta.textContent = outcomes[verdict];
		outReasons.replaceChildren(
			...reasons.map((text) => {
				const li = document.createElement("li");
				li.textContent = text;
				return li;
			}),
		);
	}
	for (const el of [selReader, selSigner, selDest, selTime, chkSeal, chkInject]) {
		el?.addEventListener("change", updateOrderPreview);
	}
	updateOrderPreview();

	// 5. Mobile navigation drawer
	const menuBtn = document.getElementById("menu-toggle");
	const siteNav = document.getElementById("site-nav");
	if (menuBtn && siteNav) {
		const setMenu = (open) => {
			menuBtn.setAttribute("aria-expanded", String(open));
			siteNav.classList.toggle("open", open);
		};
		menuBtn.addEventListener("click", () => {
			setMenu(menuBtn.getAttribute("aria-expanded") !== "true");
		});
		for (const link of siteNav.querySelectorAll("a")) {
			link.addEventListener("click", () => setMenu(false));
		}
		document.addEventListener("keydown", (e) => {
			if (e.key === "Escape" && menuBtn.getAttribute("aria-expanded") === "true") {
				setMenu(false);
				menuBtn.focus();
			}
		});
		window.addEventListener("resize", () => {
			if (window.innerWidth > 900) setMenu(false);
		});
	}

	// 6. Sticky nav active section highlight
	const navLinks = [...document.querySelectorAll("header nav a[href^='#']")];
	if (navLinks.length) {
		const sections = navLinks
			.map((a) => ({ a, el: document.getElementById(a.getAttribute("href").slice(1)) }))
			.filter((x) => x.el);
		let raf = 0;
		const syncNav = () => {
			raf = 0;
			let active = sections[0]?.a;
			for (const { a, el } of sections) {
				if (el.getBoundingClientRect().top <= 140) active = a;
			}
			for (const a of navLinks) {
				if (a === active) a.setAttribute("aria-current", "location");
				else a.removeAttribute("aria-current");
			}
		};
		window.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(syncNav); }, { passive: true });
		syncNav();
	}
})();
