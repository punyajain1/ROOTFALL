export type SoundEvent =
	| "allow"
	| "deny"
	| "relic"
	| "skill"
	| "travel"
	| "scroll"
	| "thunder";

// Distinct medieval-fantasy modal scales (Hz) per region 0..8.
const scales: number[][] = [
	[220, 247, 294, 330, 392, 440, 494], // 0 Village (warm pastoral)
	[196, 220, 262, 294, 330, 392, 440], // 1 Tavern (hearth lute)
	[262, 294, 311, 392, 415, 523, 587], // 2 Archives (arcane celesta)
	[147, 165, 196, 220, 247, 294, 330], // 3 Forge (deep Dorian)
	[294, 330, 370, 440, 494, 587, 659], // 4 Market (bright bells)
	[196, 247, 262, 294, 370, 392, 494], // 5 Forest (airy Lydian)
	[175, 220, 262, 294, 349, 440, 523], // 6 Twin Kingdoms (stately)
	[110, 131, 147, 165, 196, 220, 262], // 7 Undercrypt (cavernous)
	[220, 262, 330, 392, 440, 523, 659], // 8 Citadel (radiant fifths)
];

export function createAudio() {
	let ctx: AudioContext | undefined;
	let master: GainNode | undefined;
	let musicGain: GainNode | undefined;
	let rainGain: GainNode | undefined;
	let stream:GainNode|undefined,bed:GainNode|undefined,pan:StereoPannerNode|undefined;
    let noiseBuf: AudioBuffer | undefined;
	let noteAt = 0;
	let stepAt = 0;
	let crackleAt = 0;
	let stepIndex = 0;
	let chordPads: OscillatorNode[] = [];

	function buildNoise(c: AudioContext) {
		const len = c.sampleRate * 2;
		const buf = c.createBuffer(1, len, c.sampleRate);
		const data = buf.getChannelData(0);
		let last = 0;
		for (let i = 0; i < len; i++) {
			const white = Math.random() * 2 - 1;
			last = (last + 0.04 * white) / 1.04;
			data[i] = last * 2.4;
		}
		return buf;
	}

	function stopPads() {
		for (const p of chordPads) {
			try {
				p.stop();
			} catch {
				/* already stopped */
			}
		}
		chordPads = [];
	}

	function startPads(c: AudioContext, dest: GainNode, region: number) {
		stopPads();
		const root = scales[region]?.[0] ?? 220;
		for (const ratio of [0.5, 0.75, 1]) {
			const osc = c.createOscillator();
			const g = c.createGain();
			const lfo = c.createOscillator();
			const depth = c.createGain();
			osc.type = region === 7 || region === 3 ? "sawtooth" : "sine";
			osc.frequency.value = root * ratio;
			const filter = c.createBiquadFilter();
			filter.type = "lowpass";
			filter.frequency.value = region === 7 ? 240 : 420;
			g.gain.value = osc.type === "sawtooth" ? 0.012 : 0.022;
			depth.gain.value = g.gain.value * 0.45;
			lfo.frequency.value = 0.05 + ratio * 0.06;
			lfo.connect(depth).connect(g.gain);
			osc.connect(filter).connect(g).connect(dest);
			lfo.start();
			osc.start();
			chordPads.push(osc, lfo);
		}
	}

	function tone(
		freq: number,
		dur: number,
		vol: number,
		type: OscillatorType,
		dest: AudioNode,
	) {
		if (!ctx) return;
		const osc = ctx.createOscillator();
		const g = ctx.createGain();
		osc.type = type;
		osc.frequency.setValueAtTime(freq, ctx.currentTime);
		g.gain.setValueAtTime(0.0001, ctx.currentTime);
		g.gain.linearRampToValueAtTime(vol, ctx.currentTime + 0.02);
		g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
		osc.connect(g).connect(dest);
		osc.start();
		osc.stop(ctx.currentTime + dur + 0.02);
	}

	function footstep(region: number, sprinting: boolean) {
		if (!ctx || !master || !noiseBuf) return;
		const src = ctx.createBufferSource();
		src.buffer = noiseBuf;
		const filter = ctx.createBiquadFilter();
		filter.type = "bandpass";
		// Wood in Tavern/Archives, soft moss in Forest, stone elsewhere.
		filter.frequency.value =
			region === 1 || region === 2
				? 420 + (stepIndex % 2) * 80
				: region === 5
					? 680
					: 920 + (stepIndex % 2) * 140;
		filter.Q.value = 1.6;
		const g = ctx.createGain();
		g.gain.setValueAtTime(sprinting ? 0.16 : 0.1, ctx.currentTime);
		g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.085);
		src.connect(filter).connect(g).connect(master);
		src.start(ctx.currentTime, Math.random() * 1.4, 0.09);
		stepIndex++;
	}

	function crackle() {
		if (!ctx || !bed || !noiseBuf) return;
		const src = ctx.createBufferSource();
		src.buffer = noiseBuf;
		const filter = ctx.createBiquadFilter();
		filter.type = "highpass";
		filter.frequency.value = 1800;
		const g = ctx.createGain();
		g.gain.setValueAtTime(0.04, ctx.currentTime);
		g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.035);
		src.connect(filter).connect(g).connect(bed);
		src.start(ctx.currentTime, Math.random() * 1.5, 0.04);
	}

	let activeRegion = -1;
	return {
		isOn: () => Boolean(ctx),
 // Short voiced syllables. Each speaker has a stable register and vowel pair.
 murmur(id:string,mood:number,side:number,line="",distance=2){
    if(!ctx||!master)return;
    const seed=[...id].reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0);
    const pan=ctx.createStereoPanner();
    pan.pan.value=Math.max(-1,Math.min(1,side/4));
    pan.connect(master);
    const base=88+seed%104, count=2+(line.length%3);
    for(let i=0;i<count;i++){
        const at=ctx.currentTime+i*(mood?.115:.155),end=at+(mood?.13:.175);
        const osc=ctx.createOscillator(),env=ctx.createGain();
        osc.type="sawtooth";
        const pitch=base*(1+((seed>>i)&3)*.06)*(mood?.9:1);
        osc.frequency.setValueAtTime(pitch,at);
        osc.frequency.exponentialRampToValueAtTime(pitch*(i===count-1&&line.includes("?")?1.45:mood?.68:i%2?.87:1.16),end);
        env.gain.setValueAtTime(.0001,at);
        env.gain.linearRampToValueAtTime(.19/Math.max(1,distance/2),at+.026);
        env.gain.exponentialRampToValueAtTime(.0001,end);
        for(const hz of [360+seed%220,990+seed%580]){
            const vowel=ctx.createBiquadFilter();
            vowel.type="bandpass";vowel.Q.value=4;
            vowel.frequency.setValueAtTime(hz*(i%2?1.22:.91),at);
            vowel.frequency.linearRampToValueAtTime(hz*(mood?.72:1.04),end);
            osc.connect(vowel).connect(env);
        }
        env.connect(pan);osc.start(at);osc.stop(end);
    }
    setTimeout(()=>pan.disconnect(),950);
 },
        pause(hidden:boolean){
            if(ctx)void (hidden?ctx.suspend():ctx.resume());
        },
        contact(id:string){
            if(!ctx||!master)return;
            const pitch=id.includes("cup")?880:id.includes("press")?115:id.includes("register")?196:440;
            tone(pitch,.085,.09,"triangle",master);
            tone(pitch*1.51,.14,.04,"sine",master);
        },
        environment(level:number,river:number,side:number){
            if(!ctx||!stream||!pan||!bed)return;
            bed.gain.setTargetAtTime(level*.4,ctx.currentTime,.2);
            stream.gain.setTargetAtTime(.28*river,ctx.currentTime,.35);
            pan.pan.setTargetAtTime(side*.65,ctx.currentTime,.25);
        },
		titleBell(final: boolean) {
			if (!master) return;
			const root = final ? 146.83 : 196;
			for (const [partial, gain] of [[1,0.21],[2.01,0.09],[2.72,0.042],[4.12,0.025]]) {
				tone(root * partial, (final ? 5 : 3) / Math.sqrt(partial), gain, "sine", master);
			}
		},
		forest(t: number) {
			if (!ctx || !master || !rainGain) return;
			rainGain.gain.setTargetAtTime(0.095 + Math.sin(t * 0.58) * 0.04, ctx.currentTime, 0.3);
			if (t >= noteAt) {
				tone(523,0.31,0.032,"sine",master);
				tone(782,0.42,0.018,"sine",master);
				noteAt = t + 4 + Math.random() * 5;
			}
			if (t >= crackleAt) {
				crackle();
				crackleAt = t + 0.4 + Math.random();
			}
		},
		toggle(volume: number, music: number, region: number) {
			if (ctx) {
				stopPads();
				void ctx.close();
				ctx = undefined;
				master = undefined;
				musicGain = undefined;
				rainGain = undefined;
				activeRegion = -1;
				return false;
			}
			ctx = new AudioContext();
			noiseBuf = buildNoise(ctx);
			master = ctx.createGain();
			master.gain.value = volume;
			master.connect(ctx.destination);
			musicGain = ctx.createGain();
			musicGain.gain.value = music*.4;
			musicGain.connect(ctx.destination);
            bed=ctx.createGain();
            bed.gain.value=.24;
            bed.connect(ctx.destination);
            stream=ctx.createGain();
            stream.gain.value=0;
            pan=ctx.createStereoPanner();
            stream.connect(pan).connect(bed);
			rainGain = ctx.createGain();
			rainGain.gain.value = 0;
			rainGain.connect(bed);
			const rainSrc = ctx.createBufferSource();
			rainSrc.buffer = noiseBuf;
			rainSrc.loop = true;
			const rainFilter = ctx.createBiquadFilter();
			rainFilter.type = "bandpass";
			rainFilter.frequency.value = 1200;
			rainFilter.Q.value = 0.6;
			rainSrc.connect(rainFilter).connect(rainGain);
			const water=ctx.createBiquadFilter();
            water.type="lowpass";water.frequency.value=540;
            rainSrc.connect(water).connect(stream);
            rainSrc.start();
			activeRegion = region;
			startPads(ctx, musicGain, region);
			return true;
		},
		setVolumes(volume: number, music: number) {
			if (master && ctx) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
			if (musicGain && ctx)
				musicGain.gain.setTargetAtTime(music*.4, ctx.currentTime, 0.05);
		},
		tick(
			t: number,
			region: number,
			moving: boolean,
			sprinting: boolean,
			raining: boolean,
			world?: { hearth:boolean; stride:boolean },
		) {
			if (!ctx || !master || !musicGain || !rainGain) return;
			if (region !== activeRegion) {
				activeRegion = region;
				startPads(ctx, musicGain, region);
			}
			rainGain.gain.setTargetAtTime(raining ? 0.18 : 0, ctx.currentTime, 0.35);
			if (moving && (world?.stride ?? (t >= stepAt))) {
				footstep(region, sprinting);
				stepAt = t + (sprinting ? 0.23 : 0.34);
			}
			if (world?.hearth!==false && (region === 1 || region === 3) && t >= crackleAt) {
				crackle();
				crackleAt = t + 0.18 + Math.random() * 0.55;
			}
			if (t >= noteAt) {
				const scale = scales[region] ?? scales[0];
				const note = scale[Math.floor(Math.random() * scale.length)];
				tone(
					note,
					region === 2 ? 1.4 : 0.95,
					0.06,
					region === 2 || region === 5 ? "triangle" : "sine",
					musicGain,
				);
				noteAt = t + (region === 4 ? 1.6 : region === 7 ? 3.8 : 2.5) + Math.random() * 1.4;
			}
		},
		sfx(kind: SoundEvent) {
			if (!ctx || !master) return;
			if (kind === "allow") {
				tone(392, 0.22, 0.1, "triangle", master);
				setTimeout(() => master && tone(523, 0.35, 0.1, "triangle", master), 75);
			} else if (kind === "deny") {
				tone(165, 0.28, 0.12, "sawtooth", master);
			} else if (kind === "relic") {
				for (const [k, f] of [330, 440, 554, 659].entries())
					setTimeout(() => master && tone(f, 0.55, 0.11, "triangle", master), k * 90);
			} else if (kind === "skill") {
				for (const [k, f] of [294, 392, 587].entries())
					setTimeout(() => master && tone(f, 0.4, 0.09, "sine", master), k * 80);
			} else if (kind === "travel") {
				tone(262, 0.32, 0.08, "sine", master);
				setTimeout(() => master && tone(392, 0.4, 0.08, "sine", master), 90);
			} else if (kind === "scroll") {
				tone(494, 0.18, 0.07, "triangle", master);
			} else if (kind === "thunder" && noiseBuf) {
				const src = ctx.createBufferSource();
				src.buffer = noiseBuf;
				const f = ctx.createBiquadFilter();
				f.type = "lowpass";
				f.frequency.value = 180;
				const g = ctx.createGain();
				g.gain.setValueAtTime(0.28, ctx.currentTime);
				g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.4);
				src.connect(f).connect(g).connect(master);
				src.start(ctx.currentTime, 0, 1.45);
			}
		},
	};
}
