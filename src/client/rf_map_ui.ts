import {specialist,positionAt} from "../shared/rf_specialists.ts";
import {ties,canRide,commissions} from "../shared/rf_court.ts";
import {NPC_DEFS} from "../shared/rf_catalog.ts";
import {countSworn,missing,people,road,sworn} from "../shared/rf_dominion.ts";
import {LOCATION_BY_ID} from "../shared/rf_world_map.ts";
// Full-screen interactive fog-of-war map projected from rf_world_map.ts coordinates.
// Supports custom markers, route notes, agent locations and rule-checked fast travel.

import {
	BRIDGES,
	CHUNK_SIZE,
	LOCATIONS,
	ROAD_SEGMENTS,
	WORLD_MAX_X,
	WORLD_MAX_Z,
	WORLD_MIN_X,
	WORLD_MIN_Z,
	projectWorld,
	riverCenterZ,
} from "../shared/rf_world_map.ts";
import type { LocationId, WorldSlotV2 } from "../shared/rf_types.ts";

import {jobPoint} from "../shared/rf_movement.ts";
let showPlaces=true;
export function renderFullMap(
	host: HTMLElement,
	s: WorldSlotV2,
	handlers: {
		onFastTravel: (id: LocationId) => void;
		onAddMarker: (x: number, z: number, label: string, note: string) => void;
		onRemoveMarker: (id: string) => void;
		onAddNote: (note: string) => void;
	},
): void {
	host.replaceChildren();
	const wrap = document.createElement("div");
	wrap.className = "rf-map-wrap";

	const W = 720;
	const H = 520;
	const canvas = document.createElement("canvas");
	canvas.width = W;
	canvas.height = H;
	canvas.className = "rf-map-canvas";
	const ctx = canvas.getContext("2d");
	if (ctx) {
		// Deep pine-shadow fog base matching reference aesthetic
		const fog = ctx.createRadialGradient(W/2,H/2,30,W/2,H/2,430);
		fog.addColorStop(0, "#192a24");
		fog.addColorStop(1, "#070f10");
		ctx.fillStyle = fog;
		ctx.fillRect(0, 0, W, H);

		const px = (x: number) => projectWorld(x, 0).u * W;
		const pz = (z: number) => projectWorld(0, z).v * H;
		const exploredSet = new Set(s.exploredChunks);

		// Draw explored terrain patches (dark olive/moss/slate; fog hides unexplored!)
		for (const key of exploredSet) {
			const [cx, cz] = key.split(",").map(Number);
			const x0 = px(cx * CHUNK_SIZE);
			const y0 = pz(cz * CHUNK_SIZE);
			const cw = px((cx + 1) * CHUNK_SIZE) - x0;
			const ch = pz((cz + 1) * CHUNK_SIZE) - y0;
			ctx.fillStyle =
				cz * CHUNK_SIZE < -36
					? "#2e2a30"
					: cx * CHUNK_SIZE < -36
						? "#141f18"
						: cx * CHUNK_SIZE > 36
							? "#1d2c28"
							: cz * CHUNK_SIZE > 36
								? "#2b3826"
								: "#253123";
			ctx.fillRect(x0, y0, cw + 1, ch + 1);
		}

		// Subtle brass grid hairlines on discovered terrain
		ctx.strokeStyle = "rgba(170,132,83,0.12)";
		ctx.lineWidth = 1;
		for (let gx = 90; gx < W; gx += 90) {
			ctx.beginPath();
			ctx.moveTo(gx, 0);
			ctx.lineTo(gx, H);
			ctx.stroke();
		}

		for (let gy = 65; gy < H; gy += 65) {
			ctx.beginPath();
			ctx.moveTo(0, gy);
			ctx.lineTo(W, gy);
			ctx.stroke();
		}

		// Deep teal river path with crisp pale reflection dashes
		ctx.strokeStyle = "#144355";
		ctx.lineWidth = 10;
		ctx.beginPath();
		for (let x = WORLD_MIN_X; x <= WORLD_MAX_X; x += 4) {
			const u = px(x);
			const v = pz(riverCenterZ(x));
			if (x === WORLD_MIN_X) ctx.moveTo(u, v);
			else ctx.lineTo(u, v);
		}
		ctx.stroke();
		ctx.strokeStyle = "#81ebdc44";
		ctx.lineWidth = 1.5;
		ctx.setLineDash([8, 12]);
		ctx.beginPath();
		for (let x = WORLD_MIN_X; x <= WORLD_MAX_X; x += 6) {
			const u = px(x);
			const v = pz(riverCenterZ(x));
			if (x === WORLD_MIN_X) ctx.moveTo(u, v);
			else ctx.lineTo(u, v);
		}
		ctx.stroke();
		ctx.setLineDash([]);

		// Roads clipped to explored chunks (or full in sandbox)
		ctx.strokeStyle = "#c9b081";
		ctx.lineWidth = 2.6;
		ctx.setLineDash([6, 4]);
		for (const [x1, z1, x2, z2] of ROAD_SEGMENTS) {
			const mx = Math.floor(((x1 + x2) * 0.5) / CHUNK_SIZE);
			const mz = Math.floor(((z1 + z2) * 0.5) / CHUNK_SIZE);
			if (
				!s.sandbox &&
				!exploredSet.has(`${mx},${mz}`) &&
				!exploredSet.has(`${Math.floor(x1 / CHUNK_SIZE)},${Math.floor(z1 / CHUNK_SIZE)}`) &&
				!exploredSet.has(`${Math.floor(x2 / CHUNK_SIZE)},${Math.floor(z2 / CHUNK_SIZE)}`)
			) {
				continue;
			}
			ctx.beginPath();
			ctx.moveTo(px(x1), pz(z1));
			ctx.lineTo(px(x2), pz(z2));
			ctx.stroke();
		}
		ctx.setLineDash([]);

		// Bridges
		for (const br of BRIDGES) {
			ctx.fillStyle =
				br.gateId === "disputed_crossing" && !s.crossingOpen
					? "#c34937"
					: "#d9b570";
			ctx.fillRect(px(br.x) - 5, pz(riverCenterZ(br.x)) - 7, 10, 14);
		}

		// Agents walking to report you, and agents with messages in transit.
		if (s.trial) {
			for (const n of NPC_DEFS) {
				const a = s.actors[n.id];
				const carry = s.trial.minds?.[n.id]?.carry;
				if (a.floorId !== "surface" || (!carry && !s.trial.court?.news.some((e) => e.from === n.id))) continue;
				ctx.fillStyle = "#81ebdc";
				ctx.beginPath();
				ctx.arc(px(a.x), pz(a.z), 4.5, 0, Math.PI * 2);
				ctx.fill();
				ctx.font = "10px Georgia";
				ctx.fillStyle = "#d9f8f0";
				ctx.fillText(carry ? `${n.name} · reporting` : `${n.name} · message`, px(a.x) + 7, pz(a.z) + 3);
			}
		}

		// Discovered locations ONLY (never spoil undiscovered spots!)
		ctx.font = "14px Georgia";
		ctx.lineJoin = "round";
		const labels: {x:number;y:number;width:number}[] = [];
		function label(text:string,x:number,y:number,color:string) {
			if (!ctx) return;
			const width = ctx.measureText(text).width;
			const left = Math.max(5,x + width + 14 > W ? x - width - 9 : x + 9);
			let baseline = Math.max(16,Math.min(H-8,y+5));
			for(const dy of [0,-17,17,-34,34]){
				const candidate = baseline+dy;
				if(candidate < 16 || candidate > H-8) continue;
				if(labels.every(l=>Math.abs(candidate-l.y)>=16 || left>l.x+l.width+3 || left+width+3<l.x)){
					baseline=candidate;
					break;
				}
			}
			labels.push({x:left,y:baseline,width});
			ctx.lineWidth=4;
			ctx.strokeStyle="#07100feb";
			ctx.strokeText(text,left,baseline);
			ctx.fillStyle=color;
			ctx.fillText(text,left,baseline);
		}
		for (const loc of LOCATIONS) {
			const discovered = s.sandbox || s.discoveredLocations.includes(loc.id);
			if (!discovered && loc.id !== "clock_tower") continue;
			const lx = px(loc.x);
			const ly = pz(loc.z);
			ctx.fillStyle = discovered ? loc.tint : "#6c6452";
			ctx.beginPath();
			ctx.arc(lx, ly, loc.id === "clock_tower" ? 6.5 : 4.5, 0, Math.PI * 2);
			ctx.fill();
			ctx.strokeStyle = "#170f0b";
			ctx.lineWidth = 1.5;
			ctx.stroke();
			if(showPlaces)label(discovered ? loc.name : "Clock Tower spire", lx, ly, discovered ? "#fce6bc" : "#caba99");
		}

		for(const a of s.trial?.court?.economy?.active??[]){
 const contact=specialist(commissions[a.key].steps[a.step][0]);
 if(!contact)continue;
 const pos=positionAt(contact,s.clockHour,s.trial?.court?.economy),x=px(pos.x),y=pz(pos.z);
 ctx.strokeStyle="#ffdb86";ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.stroke();
 label(contact.name,x,y,"#ffdb86");
 }
 // Player custom markers (copper diamond pins matching minimap ornament!)
		for (const mk of s.mapMarkers) {
			const mx = px(mk.x);
			const my = pz(mk.z);
			ctx.fillStyle = mk.color || "#ddb879";
			ctx.strokeStyle = "#ffdf9f";
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.moveTo(mx, my - 6);
			ctx.lineTo(mx + 5, my);
			ctx.lineTo(mx, my + 6);
			ctx.lineTo(mx - 5, my);
			ctx.closePath();
			ctx.fill();
			ctx.stroke();
			label(mk.label, mx, my, "#ffe8bd");
		}

		for(const a of s.trial?.court?.economy?.active??[]){
 const p=jobPoint(s,a,"surface");if(!p||a.battle?.hp)continue;
 const x=px(p.x),y=pz(p.z);
 ctx.strokeStyle="#ffce55";ctx.lineWidth=3;ctx.strokeRect(x-6,y-6,12,12);
 label(commissions[a.key].title,x,y,"#ffda88");
 }
 // Player position oxblood-and-cream dot
		const position = s.floorId==="surface" ? s : (s.returnPortal??s);
		const ux = px(position.x);
		const uy = pz(position.z);
		ctx.fillStyle = "#c34937";
		ctx.strokeStyle = "#fce6bc";
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.arc(ux, uy, 5.5, 0, Math.PI * 2);
		ctx.fill();
		ctx.stroke();

		// Compass rose
		ctx.save();
		ctx.translate(W-48,60);
		ctx.strokeStyle = "#b58c52";
		ctx.lineWidth = 1;
		ctx.beginPath();
		ctx.arc(0,0,21,0,Math.PI*2);
		ctx.stroke();
		for(let i=0;i<8;i++){
			ctx.fillStyle = i===0 ? "#fff1bc" : i%2 ? "#967343" : "#d9b570";
			ctx.beginPath();
			ctx.moveTo(-4,0);
			ctx.lineTo(0,i%2 ? -13 : -26);
			ctx.lineTo(4,0);
			ctx.fill();
			ctx.rotate(Math.PI/4);
		}
		ctx.textAlign="center";
		ctx.font="bold 15px Georgia";
		ctx.fillStyle="#fce6bc";
		ctx.fillText("N",0,-32);
		ctx.restore();
	}

	if (s.trial) {
		const posts = document.createElement("div");
		posts.className = "rf-map-side rf-network";
		const title=document.createElement("h4");
		title.textContent=`Kingdom · ${countSworn(s)}/${NPC_DEFS.length} sworn`;
		const help=document.createElement("p");
		const travel=canRide(s) && s.trial.heat<2;
		help.textContent=travel?"Choose an office to ride there.":"Lina or Vale unlocks travel. Distances are from your entrance when indoors.";
		const filter=document.createElement("button");
 filter.textContent=showPlaces?"Hide place names":"Show place names";
 filter.onclick=()=>{showPlaces=!showPlaces;renderFullMap(host,s,handlers)};
 const key=document.createElement("p");key.textContent="□ Contract   ◆ Pin   ● You · red";
 posts.append(title,help,filter,key);
		const origin=s.floorId==="surface"?s:(s.returnPortal??s);
		const roster=NPC_DEFS.map(n=>{
			const actor=s.actors[n.id];
			const assembly=actor.activity==="Attending council";
			const loc=LOCATION_BY_ID[assembly?"market":actor.activity==="Guarding the bridge"?"disputed_crossing":road(n.id)];
			const point=actor.floorId==="surface"?actor:loc;
			const x=Math.round(point.x-origin.x),z=Math.round(point.z-origin.z);
			const need=missing(s,n.id);
			const pledged=sworn(s,n.id);
			const rank=pledged?2:need.length?1:0;
			const b=document.createElement("button");
			b.dataset.agent=n.id;b.disabled=!travel;
			b.className=pledged?"sworn":rank===0?"ready":"";
			const label=document.createElement("strong");
			label.textContent=n.id==="aldric"?"Aldric · Council Secretary":`${n.name} · ${ties[n.id][0]}`;
			const detail=document.createElement("small");
			const bearing=[x&&Math.abs(x)+(x<0?"W":"E"),z&&Math.abs(z)+(z<0?"N":"S")].filter(Boolean).join(" ");
			detail.textContent=`${loc.name} · ${bearing||"here"}\n${pledged?"◆ Sworn":need.length?`Needs ${people(need)}`:"◇ Available"}`;
			b.append(label,detail);
			b.onclick=()=>handlers.onFastTravel(loc.id);
			return {b,rank};
		});
		for(const row of roster.sort((a,b)=>a.rank-b.rank))posts.append(row.b);
		wrap.append(canvas,posts);
		host.append(wrap);
		return;
	}
	canvas.title = "Click anywhere on the map to pin a custom marker";
	canvas.onclick = (e) => {
		const rect = canvas.getBoundingClientRect();
		// Convert through the actual object-fit:contain image on short screens.
		const scale = Math.min(canvas.clientWidth / W, canvas.clientHeight / H);
		const u = 0.5 + (e.clientX - rect.left - rect.width/2) / (W*scale);
		const v = 0.5 + (e.clientY - rect.top - rect.height/2) / (H*scale);
		if (u<0 || v<0 || u>1 || v>1) return;
		const wx = WORLD_MIN_X + u * (WORLD_MAX_X - WORLD_MIN_X);
		const wz = WORLD_MIN_Z + v * (WORLD_MAX_Z - WORLD_MIN_Z);
		const label = `Pin ${s.mapMarkers.length + 1}`;
		handlers.onAddMarker(wx, wz, label, "Custom route marker");
	};

	const bar = document.createElement("div");
	bar.className = "rf-map-side";

	const travelTitle = document.createElement("h4");
	travelTitle.textContent = "Discovered Waypoints";
	bar.append(travelTitle);
	const travelList = document.createElement("div");
	travelList.className = "rf-list";
	for (const loc of LOCATIONS) {
		const ok = s.sandbox || s.discoveredLocations.includes(loc.id);
		if (!ok || !loc.fastTravel) continue;
		const b = document.createElement("button");
		b.textContent = loc.name;
		b.onclick = () => handlers.onFastTravel(loc.id);
		travelList.append(b);
	}
	bar.append(travelList);
	const guide = document.createElement("p");
	guide.textContent = "Choose a waypoint to travel. Tap the map to place a pin.";
	bar.append(guide);

	if (s.mapMarkers.length) {
		const mkTitle = document.createElement("h4");
		mkTitle.textContent = "Custom Markers";
		bar.append(mkTitle);
		for (const mk of s.mapMarkers) {
			const row = document.createElement("div");
			row.className = "rf-chip";
			const span = document.createElement("span");
			span.textContent = `${mk.label} (${Math.round(mk.x)}, ${Math.round(mk.z)})`;
			const del = document.createElement("button");
			del.textContent = "×";
			del.onclick = () => handlers.onRemoveMarker(mk.id);
			row.append(span, del);
			bar.append(row);
		}
	}

	const noteForm = document.createElement("form");
	noteForm.className = "rf-inline-form";
	const noteInput = document.createElement("input");
	noteInput.placeholder = "Add unexplored route note…";
	noteInput.maxLength = 120;
	const noteBtn = document.createElement("button");
	noteBtn.textContent = "Note";
	noteForm.onsubmit = (e) => {
		e.preventDefault();
		const text = noteInput.value.trim();
		if (text) handlers.onAddNote(text);
	};
	noteForm.append(noteInput, noteBtn);
	bar.append(noteForm);

	for (const n of s.mapNotes.slice(0, 4)) {
		const p = document.createElement("small");
		p.style.display = "block";
		p.style.marginTop = "4px";
		p.textContent = `• ${n}`;
		bar.append(p);
	}

	wrap.append(canvas, bar);
	host.append(wrap);
}
