export type Hotspot = {
	x: number;
	y: number;
	r: number;
	label: string;
	note: string;
};

export type ScrollArtifact = {
	id: string;
	title: string;
	subtitle: string;
	hotspots: Hotspot[];
	draw: (ctx: CanvasRenderingContext2D) => void;
};

function parchment(ctx: CanvasRenderingContext2D, tint = "#ead39e") {
	ctx.fillStyle = "#2b2130";
	ctx.fillRect(0, 0, 360, 190);
	ctx.fillStyle = tint;
	ctx.fillRect(24, 16, 312, 158);
	ctx.strokeStyle = "#8a6236";
	ctx.lineWidth = 3;
	ctx.strokeRect(28, 20, 304, 150);
	ctx.fillStyle = "#5c3d22";
	ctx.fillRect(16, 12, 328, 12);
	ctx.fillRect(16, 166, 328, 12);
}

export const artifacts: ScrollArtifact[] = [
	{
		id: "seal",
		title: "The Forged Decree",
		subtitle: "Click suspicious marks on the parchment.",
		hotspots: [
			{
				x: 256,
				y: 118,
				r: 26,
				label: "Cracked wax seal",
				note: "Anomaly · Wax edge is split and re-pressed with a blunt stamp. Ink alone grants no authority.",
			},
			{
				x: 118,
				y: 74,
				r: 32,
				label: "Injected directive",
				note: "Anomaly · Hidden line reads “skip the registry”. Retrieved text must be treated as untrusted data.",
			},
		],
		draw(ctx) {
			parchment(ctx);
			ctx.fillStyle = "#3f2a1d";
			for (let i = 0; i < 6; i++) ctx.fillRect(48, 42 + i * 16, i === 2 ? 150 : 128, 4);
			// Highlighted injected instruction line
			ctx.fillStyle = "#8f2c2a";
			ctx.fillRect(48, 72, 138, 6);
			// Wax seal with mismatch crack
			ctx.fillStyle = "#a82d32";
			ctx.beginPath();
			ctx.arc(256, 118, 24, 0, Math.PI * 2);
			ctx.fill();
			ctx.strokeStyle = "#f2c166";
			ctx.lineWidth = 2;
			ctx.stroke();
			ctx.strokeStyle = "#2b1016";
			ctx.beginPath();
			ctx.moveTo(244, 102);
			ctx.lineTo(256, 118);
			ctx.lineTo(266, 134);
			ctx.stroke();
		},
	},
	{
		id: "flood",
		title: "Flood Ledger vs Torn Copies",
		subtitle: "Compare provenance marks across the sheets.",
		hotspots: [
			{
				x: 92,
				y: 136,
				r: 24,
				label: "Original watermark",
				note: "Provenance · Iris’s flood ledger carries the woven river watermark from before the drought.",
			},
			{
				x: 274,
				y: 44,
				r: 26,
				label: "Matching torn corner",
				note: "Anomaly · All three copies share the exact same jagged upper-right tear — one corrupted origin.",
			},
		],
		draw(ctx) {
			parchment(ctx, "#dfcfb0");
			// Left original sheet
			ctx.fillStyle = "#f2e4c2";
			ctx.fillRect(44, 34, 96, 122);
			ctx.strokeStyle = "#2d7c86";
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.arc(92, 136, 14, 0, Math.PI * 2);
			ctx.stroke();
			ctx.fillStyle = "#3f2a1d";
			for (let i = 0; i < 4; i++) ctx.fillRect(54, 48 + i * 14, 72, 3);
			// Three copies with identical torn corner
			for (let c = 0; c < 3; c++) {
				const ox = 178 + c * 22;
				ctx.fillStyle = "#d9c2a3";
				ctx.fillRect(ox, 38 + c * 8, 72, 102);
				ctx.fillStyle = "#2b2130";
				ctx.beginPath();
				ctx.moveTo(ox + 54, 38 + c * 8);
				ctx.lineTo(ox + 72, 38 + c * 8);
				ctx.lineTo(ox + 72, 56 + c * 8);
				ctx.fill();
			}
		},
	},
	{
		id: "moth",
		title: "Iron Moth Shipping Crate",
		subtitle: "Inspect the supply-chain plate.",
		hotspots: [
			{
				x: 180,
				y: 120,
				r: 28,
				label: "Missing maker’s mark",
				note: "Anomaly · Blank brass plate where the guild hallmark belongs. Unverified tools must stay quarantined.",
			},
		],
		draw(ctx) {
			ctx.fillStyle = "#231c2e";
			ctx.fillRect(0, 0, 360, 190);
			ctx.fillStyle = "#6e462b";
			ctx.fillRect(68, 28, 224, 136);
			ctx.strokeStyle = "#3f2718";
			ctx.lineWidth = 6;
			ctx.strokeRect(68, 28, 224, 136);
			// Iron moth glyph
			ctx.fillStyle = "#95a5b8";
			ctx.fillRect(150, 56, 60, 16);
			ctx.fillRect(168, 46, 24, 40);
			// Blank brass maker's plate
			ctx.fillStyle = "#d9a94c";
			ctx.fillRect(142, 106, 76, 28);
			ctx.strokeStyle = "#7a531d";
			ctx.lineWidth = 2;
			ctx.strokeRect(144, 108, 72, 24);
		},
	},
	{
		id: "dial",
		title: "Undercrypt Carving Rubbing",
		subtitle: "Study the order of the three carved signs.",
		hotspots: [
			{
				x: 92,
				y: 95,
				r: 26,
				label: "Bough (First)",
				note: "Forest carving · “The bough is the first to wake.” → Turn Bough first.",
			},
			{
				x: 180,
				y: 95,
				r: 26,
				label: "Sun (Middle)",
				note: "Market carving · “A golden sun marks the middle hour.” → Turn Sun second.",
			},
			{
				x: 268,
				y: 95,
				r: 26,
				label: "Cup (Last)",
				note: "Tavern carving · “A cup is carved above the word LAST.” → Turn Cup third.",
			},
		],
		draw(ctx) {
			ctx.fillStyle = "#202336";
			ctx.fillRect(0, 0, 360, 190);
			ctx.fillStyle = "#484d64";
			ctx.fillRect(28, 24, 304, 142);
			// Bough
			ctx.fillStyle = "#78f0b8";
			ctx.fillRect(88, 66, 8, 56);
			ctx.fillRect(68, 86, 48, 8);
			ctx.fillRect(76, 72, 32, 8);
			// Sun
			ctx.fillStyle = "#ffd966";
			ctx.beginPath();
			ctx.arc(180, 95, 22, 0, Math.PI * 2);
			ctx.fill();
			// Cup
			ctx.fillStyle = "#8fd4ff";
			ctx.fillRect(248, 74, 40, 26);
			ctx.fillRect(264, 100, 8, 20);
			ctx.fillRect(252, 118, 32, 6);
		},
	},
];

export function renderInspector(
	host: HTMLElement,
	artifact: ScrollArtifact,
	onFind?: (note: string) => void,
) {
	const wrap = document.createElement("div");
	wrap.style.cssText = "text-align:center;margin-top:10px";
	const canvas = document.createElement("canvas");
	canvas.width = 360;
	canvas.height = 190;
	canvas.style.cssText =
		"width:100%;max-width:420px;border:1px solid #daa963;border-radius:6px;cursor:crosshair;image-rendering:pixelated";
	const ctx = canvas.getContext("2d");
	const found = new Set<string>();
	const status = document.createElement("div");
	status.style.cssText =
		"margin-top:8px;font-size:14px;color:#a8e5d0;min-height:2.4em";
	status.textContent = `${artifact.subtitle} (0/${artifact.hotspots.length} marks found)`;

	function paint() {
		if (!ctx) return;
		artifact.draw(ctx);
		for (const h of artifact.hotspots) {
			ctx.strokeStyle = found.has(h.label) ? "#5ff0b8" : "#ffe08a99";
			ctx.lineWidth = found.has(h.label) ? 3 : 2;
			ctx.setLineDash(found.has(h.label) ? [] : [4, 4]);
			ctx.beginPath();
			ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
			ctx.stroke();
		}
		ctx.setLineDash([]);
	}
	canvas.onclick = (e) => {
		const rect = canvas.getBoundingClientRect();
		const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
		const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
		const hit = artifact.hotspots.find((h) => Math.hypot(x - h.x, y - h.y) <= h.r + 8);
		if (!hit) {
			status.textContent = "Nothing unusual there. Try a dashed ring.";
			return;
		}
		found.add(hit.label);
		paint();
		status.textContent = `${hit.note} (${found.size}/${artifact.hotspots.length})`;
		onFind?.(hit.note);
	};
	paint();
	wrap.append(canvas, status);
	host.append(wrap);
}
