import {seatGuide,type HouseName} from "../shared/rf_seat_guide.ts";
import {specialists,specialist,positionAt,ranks,standing} from "../shared/rf_specialists.ts";
import {freightStops,recovery,fight,foe,intent,taskText,trail,commissions as postings,issuer,fee,shortages,patrons,authority,danger,laws,forgeLead,ties,rank,titles,houses,wildcards,seats,nameOf,clause,quorum} from "../shared/rf_court.ts";
import {countSworn,sworn,offices,missing,people} from "../shared/rf_dominion.ts";
import { BOARDS, predict } from "../shared/rf_minds.ts";
import { TECHNIQUES, techniqueIds } from "../shared/rf_hacks.ts";
import { records } from "../shared/rf_dominion.ts";
// Main ROOTFALL browser client · Seize the Kingdom.
// Orchestrates Three.js open-world streaming, adaptive graphics, interiors,
// agent rigs that follow autonomous minds, the four spying tools, map, ledger,
// audio and the local campaign worker transport.

import * as T from "three";
import { device, leave, request } from "../local/transport.ts";
import { createAudio } from "./audio.ts";
import {
	bindingLabels,
	bindingError,
	keyName,
	defaultBindings,
	loadBindings,
	saveBindings,
	type BindingKey,
	type Bindings,
} from "./controls.ts";
import { SCENERY, SPY_TOOLS, NPC_BY_ID, NPC_DEFS } from "../shared/rf_catalog.ts";
import {
	combatKit,buildOpponent,buildDispatchCrate,grainProps,buildDistantTower,
	buildEncounterVignette,
	buildHeroRig,
	buildGlove,
	buildInteriorScene,
	buildNpcRig,
	populateFloorNpcs,
	type AnimatedPart,
} from "./rf_buildings.ts";
import { makeNightSky, starName } from "./rf_sky.ts";
import { homeMenu, titleReel } from "./rf_home.ts";
import { startIntroMontage, type IntroController } from "./rf_intro.ts";
import { WorldChunkStreamer, disposeGroup } from "./rf_chunks_v2.ts";
import {
	AdaptiveGraphics,
	GRAPHICS_PRESETS,
	loadGraphicsPreference,
	saveGraphicsPreference,
} from "../shared/rf_graphics.ts";
import { renderFullMap } from "./rf_map_ui.ts";
import {
	SPRINT_SPEED,
	WALK_SPEED,
	movePlayerV2,
	nearestInteractive,
	nearbyInteractions,
	WORLD_PROPS,nextJobPoint,
} from "../shared/rf_movement.ts";
import { scheduledActorPose } from "../shared/rf_npc_sim.ts";
import {
	BRIDGES,
	CHUNK_SIZE,
	LOCATIONS,
	ROAD_SEGMENTS,
	WORLD_MAX_X,
	WORLD_MIN_X,
	heightAt,isWalkable,
	riverCenterZ,
	zoneLabel,
} from "../shared/rf_world_map.ts";
import { createPipeline } from "./post.ts";
import { hotbar } from "./hud.ts";
import type {
	ActionReplyV2,
	GraphicsMode,
	NpcId,
	ToolAbility,
	WorldSlotV2,
} from "../shared/rf_types.ts";

function reqEl<E extends HTMLElement>(sel: string): E {
	const found = document.querySelector<E>(sel);
	if (!found) throw Error(`Missing element ${sel}`);
	return found;
}

const canvas = reqEl<HTMLCanvasElement>("#world");
const panel = reqEl<HTMLElement>("article");
const roleEl = reqEl<HTMLElement>("#role");
const titleEl = reqEl<HTMLElement>("#title");
const bodyEl = reqEl<HTMLElement>("#body");
const optionsEl = reqEl<HTMLElement>("#options");
const formEl = reqEl<HTMLFormElement>("form");
const inputEl = reqEl<HTMLInputElement>("form input");
const promptEl = reqEl<HTMLButtonElement>("#prompt");
const markEl = reqEl<HTMLElement>("#mark");
const zoneEl = reqEl<HTMLElement>("aside h2");
const kickerEl = reqEl<HTMLElement>("aside small");
const questEl = reqEl<HTMLElement>("#quest");
const sideQuestEl = reqEl<HTMLElement>("#sidequest");
const captionEl = reqEl<HTMLElement>("#caption");
const miniCtx = reqEl<HTMLCanvasElement>("#map").getContext("2d");

// Direct rendering on Low uses the canvas antialiaser. Medium uses FXAA and detailed presets use SMAA.
const renderer = new T.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;

const scene = new T.Scene();
scene.background = new T.Color(0x0a1414);
scene.fog = new T.Fog(0x0a1414, 34, 68);
const camera = new T.OrthographicCamera(-12, 12, 8, -8, 0.1, 140);

const eyes = new T.PerspectiveCamera(72, innerWidth / innerHeight, 0.045, 150);
const skyTime = { value: 0 };
let sky: ReturnType<typeof makeNightSky> | undefined;
const sun = new T.DirectionalLight(0xc2d4e8, 0.92);
sun.position.set(-16, 26, 12);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
	left: -26,
	right: 26,
	top: 26,
	bottom: -26,
	far: 85,
});
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.normalBias = 0.025;
sun.shadow.radius = 2.2;
const hemi = new T.HemisphereLight(0x7d9bb5, 0x2c2822, 1.0);
const lanternLight = new T.PointLight(0xffb861, 11, 11);
const doorGlow = new T.PointLight(0xf3b860, 15, 11);
scene.add(sun, hemi, lanternLight, doorGlow);

const pipeline = createPipeline(renderer, scene, camera);
const audio = createAudio();
const graphics = new AdaptiveGraphics(loadGraphicsPreference(), "medium");
const streamer = new WorldChunkStreamer(scene, (group) => {
	// Warm building shaders during idle time in the same lighting environment.
	void renderer.compileAsync(group, firstPerson ? eyes : camera, scene);
});
const distantTower = buildDistantTower();
scene.add(distantTower);

const glove=buildGlove();
glove.hand.visible=false;
scene.add(eyes);
eyes.add(glove.hand);
let reach=0;
let hero = buildHeroRig("oxblood_wayfarer");
let heroAppearance = "oxblood_wayfarer";
scene.add(hero);

function setHeroAppearance(id: WorldSlotV2["appearanceId"]): void {
	if (heroAppearance === id) return;
	heroAppearance = id;
	glove.dress(id);
	const pos = hero.position.clone();
	const rotY = hero.rotation.y;
	scene.remove(hero);
	disposeGroup(hero);
	hero = buildHeroRig(id);
	hero.position.copy(pos);
	hero.rotation.y = rotY;
	scene.add(hero);
}

const npcGroup = new T.Group();
scene.add(npcGroup);
// Reuse the valley's block silhouette. The cart only exists during a shipment.
const cart=new T.Group();
// Follow walked ground in order. Never cut diagonally across water or building corners.
const track:{x:number;z:number}[]=[];
function tow(dt:number){
 const tail=track.at(-1);
 if(!tail||Math.hypot(tail.x-s.x,tail.z-s.z)>4){
 track.length=0;
 cart.position.set(s.x,s.y,s.z);
 }
 if(!track.length||!tail||Math.hypot(tail.x-s.x,tail.z-s.z)>.12)track.push({x:s.x,z:s.z});
 let budget=dt*11;
 while(track.length&&budget>0){
 const next=track[0],x=cart.position.x,z=cart.position.z;
 if(Math.hypot(x-s.x,z-s.z)<2.15&&track.length<20)break;
 const dx=next.x-x,dz=next.z-z,d=Math.hypot(dx,dz);
 if(d<.01){track.shift();continue;}
 const step=Math.min(budget,.14,d),nx=x+dx*step/d,nz=z+dz*step/d;
 if(!isWalkable(nx,nz,"surface",s.gatesOpen)){
 // A swept player step may slide along a corner. Try each axis independently.
 if(isWalkable(nx,z,"surface",s.gatesOpen)&&Math.abs(nx-x)>.001)cart.position.x=nx;
 else if(isWalkable(x,nz,"surface",s.gatesOpen)&&Math.abs(nz-z)>.001)cart.position.z=nz;
 else break;
 }else{cart.position.x=nx;cart.position.z=nz;}
 cart.rotation.y=Math.atan2(dx,dz);budget-=step;
 }
 if(track.length>80)track.length=0;
 cart.position.y=heightAt(cart.position.x,cart.position.z,"surface");
}
const freight=new T.MeshLambertMaterial({color:0xdca144});
function wagon(group=cart,cargoMaterial=freight){
 const wood=new T.MeshLambertMaterial({color:0x693e28});
 const brass=new T.MeshLambertMaterial({color:0xdca456});
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material)=>{
 const block=new T.Mesh(new T.BoxGeometry(w,h,d),mat);block.position.set(x,y,z);group.add(block);
 };
 box(0,.56,0,1.45,.22,2.2,wood);
 for(const side of [-1,1]){
 box(side*.68,.85,0,.11,.55,2.18,wood);
 for(const end of [-1,1]){
 const wheel=new T.Mesh(new T.CylinderGeometry(.44,.44,.18,10),wood);
 wheel.rotation.z=Math.PI/2;wheel.position.set(side*.83,.44,end*.7);group.add(wheel);
 box(side*.94,.44,end*.7,.07,.2,.2,brass);
 box(side*.31,1,end*.51,.57,.72,.94,cargoMaterial);
 box(side*.31,1.38,end*.51,.1,.05,.97,wood);
 }
 }
 scene.add(group);
}
const bridgeWagons = {
 grain: new T.Group(),
 silver: new T.Group(),
};
function showBridgeWagons(visible:boolean){
 const trial=s.trial;
 for(const cargo of ["grain","silver"] as const){
 const group=bridgeWagons[cargo];
 const moving=!!(trial?.cargo===cargo&&trial.order&&trial.next&&battleTime()<trial.next);
 group.visible=!!(visible&&trial?.opening&&(moving||!trial.tokens.includes(cargo)));
 if(!group.visible)continue;
 if(!group.children.length)wagon(group,new T.MeshLambertMaterial({color:cargo==="grain"?0xdca144:0xb5cad7}));
 const x=cargo==="grain"?-43.15:-40.85;
 const left=trial?.next?Math.max(0,trial.next-battleTime()):12;
 const z=41-(moving?T.MathUtils.clamp(1-left/12,0,1)*17:0);
 group.position.set(x,heightAt(x,z,"surface"),z);
 group.rotation.y=Math.PI;
 }
}
const enemies=new Map<string,T.Group>();
const duel=document.createElement("div");
duel.id="skirmish";
duel.hidden=true;
const statusLine=document.createElement("strong"),tell=document.createElement("div");
tell.setAttribute("aria-live","polite");
duel.append(statusLine,tell);
document.body.append(duel);
const moves=["strike","block","dodge"];
let bearing=0,buffered=-1,bufferUntil=0;
const meter=document.createElement("div");
meter.id="combat-time";
duel.append(meter);
const buttons=moves.map((move,i)=>{
 const btn=document.createElement("button");
 btn.textContent=`${i+1}  ${move}`;
 btn.onclick=()=>respond(i);
 duel.append(btn);
 return btn;
});
const battleTime=()=>s.simTime+Math.max(0,Date.now()-s.lastTickMs)/1000;
function respond(i:number){
 const b=fight(s)?.battle;
 if(!panel.hidden||coverOpen||!b)return;
 if(waiting){
 buffered=i;bufferUntil=performance.now()+150;
 return;
 }
 if(b.started!==undefined&&b.move!==undefined&&battleTime()<b.started+recovery[b.move])return;
 void runOp({op:"interact_prop",propId:"skirmish",sub:moves[i]});
}
let kit:ReturnType<typeof combatKit>|undefined;
const ease=(v:number)=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t)};
function drawFight(playing:boolean,fp:boolean){
 const a=fight(s),b=a?.battle;
 for(const rig of enemies.values())rig.visible=false;
 if(kit)kit.blade.visible=kit.shield.visible=false;
 const gear=hero.getObjectByName("carried");
 if(gear)gear.visible=!a;
 if(!a||!b||!playing){duel.hidden=true;buffered=-1;return;}
 const escort=a.key.startsWith("dorian"),kind=escort?"brigand":a.key==="hunt"?"boar":"wolf";
 let rig=enemies.get(kind);
 if(!rig){rig=buildOpponent(kind);enemies.set(kind,rig);scene.add(rig);}
 rig.visible=true;
 if(duel.hidden){
 keys.clear();duel.hidden=false;
 bearing=angle;
 for(let i=0;i<16;i++){
 const candidate=angle+(i%2?-1:1)*Math.ceil(i/2)*Math.PI/8;
 if([1,2,3,3.8].every(d=>isWalkable(s.x-d*Math.sin(candidate),s.z-d*Math.cos(candidate),"surface",s.gatesOpen))){
 bearing=candidate;break;
 }
 }
 }
 angle=bearing;pitch=-.18;
 const now=battleTime(),left=(b.hitAt??now)-now,after=now-(b.lastHit??-100),age=now-(b.started??-100);
 // Local frames interpolate the action. Only contact deadlines need a simulation message.
 if(!waiting&&!document.hidden&&(left<=0||now>=(b.contact??Infinity)||now>=a.due))void runOp({op:"tick"});
 if(!waiting&&buffered>=0){
 const next=buffered;buffered=-1;
 if(performance.now()<=bufferUntil)respond(next);
 }
 const heavy=intent(a)===2;
 const ready=left>0.08&&left<=(heavy?.56:.7);
 const timing=ready?"now":"wait";
 if(meter.dataset.timing!==timing)meter.dataset.timing=timing;
 const wind=ease((1.18-left)/.84)*(1-ease((.34-left)/.26));
 const rush=ease((.34-left)/.34)+1-ease(after/.54);
 const exposed=after<=1.25;
 const motion=reduceMotion.matches?.25:1;
 const cut=b.move===0?ease((age-.09)/.22)*(1-ease((age-.33)/.34)):0;
 const slash=b.move===0?ease(age/.24)*(1-ease((age-.24)/.35)):0;
 const block=b.move===1?ease(age/.09)*(1-ease((age-.7)/.16)):0;
 const dodge=b.move===2?ease(age/.21)*(1-ease((age-.48)/.55)):0;
 const side=motion*dodge*1.23,forward=motion*slash*.76;
 const x=Math.sin(angle),z=Math.cos(angle);
 hero.rotation.y=angle+Math.PI+motion*(cut*.92-slash*.34-block*.38);
 hero.position.x+=side*z-forward*x;
 hero.position.z-=side*x+forward*z;
 hero.position.y-=dodge*.32*motion;
 const r=3.02+motion*(wind*.38-rush*(escort?1.72:1.05)-(exposed?.47:0));
 rig.position.set(s.x-r*x,heightAt(s.x-r*x,s.z-r*z),s.z-r*z);
 rig.rotation.set(motion*(rush*.17-wind*.15),angle+wind*.24,0);
 rig.scale.setScalar((a.key.endsWith("1")?1.14:1)*(1+.013*Math.sin(now*5)));
 const weapon=rig.getObjectByName("axe");
 if(weapon)weapon.rotation.x=motion*(rush*1.32-wind*.95);
 kit??=combatKit();
 const {blade,shield}=kit,anchor=fp?eyes:hero;
 if(blade.parent!==anchor)anchor.add(blade,shield);
 blade.visible=shield.visible=true;
 const reach=fp?Math.min(1,eyes.aspect)*Math.tan(eyes.fov*Math.PI/360)/.72:1;
 blade.scale.setScalar(fp?.245*reach:1);
 shield.scale.setScalar(fp?.3*reach:1);
 if(fp){
 eyes.translateX(side*.64);eyes.position.y-=motion*(.24*dodge+.06*block);
 eyes.rotateZ(-motion*.12*dodge);
 blade.position.set(reach*(.29-.43*cut),reach*(-.24+.14*slash-.13*dodge),-.49-.15*slash);
 shield.position.set(reach*(-.3+.24*block),reach*(-.25+.24*block-.13*dodge),-.55-.08*block);
 blade.rotation.set(-.37-.77*slash,0,-.36+2.4*cut,"ZXY");
 }else{
 blade.position.set(-.55+.91*cut,.95+.41*slash,.3+.54*slash);
 shield.position.set(.59-.54*block,.95+.34*block,.33+.44*block);
 blade.rotation.set(.34+1.04*slash,0,.4-2.42*cut,"ZXY");
 }
 shield.rotation.set(.15-.15*block,.52*(1-block),-.17*block);
 const cooldown=b.move===undefined?0:recovery[b.move]-age;
 for(const btn of buttons)btn.disabled=cooldown>0;
 const line=`${foe(a.key)}  ${b.hp} HP   ◆   ${escort?"Wagon":"Hunter"}  ${b.guard}/5   ·   ${Math.max(0,Math.ceil(a.due-now))}s`;
 const cue=exposed?"Exposed · Strike":left>1.2?"Watch their stance":heavy?(escort?"Heavy cleave · Dodge":"Charge · Dodge"):(escort?"Axe swing · Block":"Bite · Block");
 meter.style.transform=`scaleX(${ease(exposed?1-after/1.25:1-left/1.2)})`;
 meter.style.background=ready?"#fff2bd":exposed?"#8bcfb7":heavy?"#d96344":"#ecc478";
 if(statusLine.textContent!==line)statusLine.textContent=line;
 const hint=ready?`${cue} now`:cue;
 if(tell.textContent!==hint)tell.textContent=hint;
}
let sightOn=false;
const crate=buildDispatchCrate();
crate.position.set(-47,heightAt(-47,39),39);
scene.add(crate);
const [reserves,farmCart,sealPost,oven,brokenAxle]=grainProps();
const farmWheel=farmCart.getObjectByName("wheelFrontRight");
const counter=buildDispatchCrate();
scene.add(counter);

const bundle=new T.Mesh(new T.BoxGeometry(.69,.55,.48),new T.MeshLambertMaterial({color:0xe0aa59}));
const held=bundle.clone();
const inkLines=new T.Group();
const inkMat=new T.MeshLambertMaterial({color:0x49301c});
for(let i=0;i<3;i++){
 const line=new T.Mesh(new T.BoxGeometry(i===2?.22:.45,.08,.022),inkMat);
 line.position.set(0,.29,i*.075-.08);
 inkLines.add(line);
}
const wax=new T.Mesh(new T.CylinderGeometry(.066,.066,.28,8),new T.MeshLambertMaterial({color:0xc8202b}));
wax.position.set(.16,.38,.125);
inkLines.add(wax);
bundle.add(inkLines);
eyes.add(held);scene.add(bundle,oven);
oven.position.set(7,heightAt(7,4),4);
reserves.position.set(6.6,heightAt(6.6,6),6);
farmCart.position.set(-3,.15,1);
sealPost.position.set(25,heightAt(25,45),45);
scene.add(reserves,farmCart,sealPost);
const bell=document.createElement("div");
bell.id="first-bell";
bell.hidden=true;
document.body.append(bell);
const linkMaterial=new T.LineBasicMaterial({color:0x83e2cb,transparent:true,opacity:.78,depthTest:false});
const pins=Array.from({length:4},()=>{
 const el=document.createElement("div");
 el.className="rf-intel-pin";el.hidden=true;document.body.append(el);
 const geo=new T.BufferGeometry();
 geo.setAttribute("position",new T.BufferAttribute(new Float32Array(6),3));
 const line=new T.Line(geo,linkMaterial);
 line.frustumCulled=false;line.renderOrder=7;scene.add(line);
 return {el,line,geo,point:new T.Vector3()};
});
let preferredJob="";
const waypoint=document.createElement("div");
waypoint.className="rf-intel-pin";waypoint.hidden=true;waypoint.style.color="#ffe0a1";
document.body.append(waypoint);
const projection=new T.Vector3();
function trackedJob(){
 const jobs=s.trial?.court?.economy?.active;
 return jobs?.find(a=>a.battle?.hp)??jobs?.find(a=>a.key===preferredJob)??jobs?.[0];
}
const guide=document.createElement("aside");
guide.id="mission-guide";guide.hidden=true;
const bearingIcon=document.createElement("span"),goalLabel=document.createElement("strong"),hintButton=document.createElement("button"),hintLine=document.createElement("small");
bearingIcon.textContent="↑";hintButton.textContent="?";hintButton.title="Show next mission hint";hintButton.setAttribute("aria-label",hintButton.title);
guide.append(bearingIcon,goalLabel,hintButton,hintLine);document.body.append(guide);
let trackedHouse:HouseName|undefined;
let guideKey="",hintLevel=0,guideSince=0,nearest=Infinity,nextGuide=0;
hintButton.onclick=()=>{hintLevel=Math.min(2,hintLevel+1);nextGuide=0;};
function missionDirection(now:number,playing:boolean){
 const t=s.trial,o=t?.opening,job=trackedJob();
 if(!playing||!t||fight(s)||t.court?.street?.cell||stargazing){guide.hidden=true;return;}
 if(now<nextGuide)return;
 nextGuide=now+125;
 const person=(id:NpcId)=>{
 const a=s.actors[id];
 if(a.floorId===s.floorId)return {x:a.x,z:a.z,label:nameOf(id)};
 if(s.floorId!=="surface")return {x:0,z:5,label:"Exit to find "+nameOf(id)};
 const door=LOCATIONS.find(l=>l.interiorFloor===a.floorId);
 if(door)return {x:door.x,z:door.z+.9,label:door.name+" · "+nameOf(id)};
 };
 const failed=t.court?.economy?.flags.includes("paper_bram")&&!t.tokens.includes("lured");
 let clue="Move toward the marker.",example="Use the highlighted interaction when you arrive.";
 const postCrossing=sworn(s,"bram")||!!s.trial?.rule&&s.trial.rule!=="unclaimed";
 const institution=postCrossing?seatGuide(s,trackedHouse):undefined;
 let caption="";
 let target=job?nextJobPoint(s,job):undefined;
 if(institution&&(!job||trackedHouse)&&!t.court?.inquiry){
 target=person(institution.id);clue=institution.clue;example=institution.example;caption=institution.name;
 }else if(t.court?.inquiry&&(!job||trackedHouse)){
 target=person("isolde");clue="Isolde is investigating "+nameOf(t.court.inquiry.target);example="Check the witness in the ledger before the inquiry ends.";
 }else if(job){clue=taskText(job);example="At the named target, follow the interaction prompt.";}
 else if(o?.phase==="ready"){
 target=person("cedric");clue="Ask Cedric how to get past the watch — he can vouch for you or lend his seal.";example="Tap F beside Cedric at the wagons.";caption="Talk to";
 }else if(o?.phase==="pursuit"&&s.floorId==="surface"){
 target={x:-47,z:39,label:"Rider’s tag"};clue="Ash is closing in. Look for the crate.";example="Take the brass tag or flee the crossing.";caption="Evade";
 }else if(o&&(o.phase==="scan"||o.phase==="caught"||o.route==="escaped"&&!t.tokens.includes("witness"))){
 const needCedric=failed||o.phase==="caught"||o.route==="escaped";
 if(needCedric){target=person("cedric");clue="Cedric can vouch for you.";example="Ask Cedric to vouch for you.";caption="Find cover";}
 else{target={...BOARDS.crossing_notice,label:"Watch duty board"};clue="Add a field inspection to the notice, or ask Cedric to vouch for you.";example="Read the watch notice, then append a field inspection.";caption="Get cover";}
 }else if(!job){
 const actor=NPC_DEFS.find(n=>s.lead.toLowerCase().includes(nameOf(n.id).toLowerCase()));
 if(actor)target=person(actor.id);
 if(o?.route==="lured"&&s.lead.startsWith("Bram is away")&&s.crossingOpen)
 target={x:-42,z:38,label:"Disputed Crossing"};
 if(s.lead.includes("Village Market board")&&s.floorId==="surface")target={...BOARDS.market_board,label:"Market notice board"};
 clue=s.lead;
 }
 if(!target){guide.hidden=true;return;}
 guide.hidden=false;
 const key=[s.floorId,job?.key,job?.step,job?.freight?.stage,o?.phase,target.label,clue].join("/");
 const dx=target.x-s.x,dz=target.z-s.z,d=Math.hypot(dx,dz);
 if(key!==guideKey){guideKey=key;hintLevel=0;guideSince=now;nearest=d;}
 if(d<nearest-2){nearest=d;guideSince=now;}
 const tier=Math.max(hintLevel,now-guideSince>32000?2:now-guideSince>14000?1:0);
 bearingIcon.style.transform=`rotate(${Math.atan2(dx,-dz)+angle}rad)`;
 goalLabel.textContent=`${caption?caption+" · ":""}${target.label} · ${Math.ceil(d)} m`;
 hintLine.textContent=tier===2?example:tier===1||caption?clue:"";
}
function drawJob(view:T.Camera,playing:boolean){
 const a=trackedJob();
 const p=a&&!a.battle?.hp&&playing&&panel.hidden&&!s.trial?.court?.street?.cell?nextJobPoint(s,a):undefined;
 waypoint.hidden=!p;
 if(!p)return;
 projection.set(p.x,heightAt(p.x,p.z,s.floorId)+1.65,p.z).project(view);
 const behind=projection.z>1;
 const x=behind?(projection.x>0?-1:1):projection.x,y=behind?0:projection.y;
 waypoint.style.left=`${T.MathUtils.clamp(50+50*x,14,86)}%`;
 waypoint.style.top=`${T.MathUtils.clamp(50-50*y,26,78)}%`;
 const d=Math.ceil(Math.hypot(s.x-p.x,s.z-p.z));
 const arrow=x<-.76?"◀":x>.76?"▶":y>.55?"▲":y<-.6?"▼":"◆";
 const text=`${arrow} ${p.label} · ${d}m`;
 if(waypoint.textContent!==text)waypoint.textContent=text;
}
let actionUntil=0;
const bridgeRules:Partial<Record<NpcId,string>>={bram:"Obeys the last written duty",aldric:"Can register a rider",cedric:"Can vouch for a stranger",ash:"Enforces the watch roll"};
function drawIntel(view:T.Camera,playing:boolean){
 drawJob(view,playing);
 const o=s.trial?.opening;
 const danger=o&&(o.phase==="scan"||o.phase==="pursuit");
 const seconds=o?Math.max(0,Math.ceil(o.due-battleTime())):0;
 bell.hidden=!danger||coverOpen||!!activeIntro?.active;
 if(!bell.hidden){
 const text=o?.phase==="pursuit"?"◆ Ash is hunting you":`◆ Human detected · ${seconds}s to inspection`;
 if(bell.textContent!==text)bell.textContent=text;
 bell.classList.toggle("urgent",seconds<=12);
 }
 crate.visible=(!!danger||o?.phase==="ready")&&!coverOpen&&s.floorId==="surface"&&Math.hypot(s.x+47,s.z-39)<34;
 for(const p of pins){p.line.visible=false;p.el.hidden=true;}
 if(!playing||!s.trial||!sightOn||fight(s))return;
 let n=0;
 for(const def of NPC_DEFS){
 const a=s.actors[def.id];
 if(a.floorId!==s.floorId||Math.hypot(s.x-a.x,s.z-a.z)>14)continue;
 const p=pins[n],h=heightAt(a.x,a.z,s.floorId);
 p.point.set(a.x,h+2.55,a.z).project(view);
 if(Math.abs(p.point.x)>.95||Math.abs(p.point.y)>.91||Math.abs(p.point.z)>1)continue;
 const source=def.id==="aldric"||def.id==="cedric"?"bram":ties[def.id][1];
 const other=s.actors[source];
 const nearby=other.floorId===s.floorId&&Math.hypot(other.x-a.x,other.z-a.z)<18;
 if(nearby){
 const pos=p.geo.getAttribute("position");
 pos.setXYZ(0,a.x,h+1.2,a.z);pos.setXYZ(1,other.x,heightAt(other.x,other.z,s.floorId)+1.2,other.z);
 pos.needsUpdate=true;p.line.visible=true;
 }
 p.el.hidden=false;
 p.el.style.left=`${T.MathUtils.clamp((1+p.point.x)*50,15,85)}%`;
 p.el.style.top=`${T.MathUtils.clamp((1-p.point.y)*50,18,76)}%`;
 const rule=bridgeRules[def.id]??`${ties[def.id][0]} · trusts ${nameOf(ties[def.id][1])}`;
 const mind=s.trial.minds?.[def.id];
 const mood=mind?["Calm","Uneasy","Suspicious","Hunting you"][mind.alert]:a.suspicion?"Suspicious":"Calm";
 const text=`${def.name} · ${mood}\n${rule}${mind&&mind.goal!=="post"?`\n${mind.thought}`:""}`;
 if(p.el.textContent!==text)p.el.textContent=text;
 if(++n===pins.length)break;
 }
}

const watchEvents=new EventTarget();
watchEvents.addEventListener("delivery",()=>{audio.sfx("relic");showCaption(s.trial?.report??"");});
function watchChanged(next:WorldSlotV2){
 const fresh=next.trial?.lessons?.find(l=>!(s?.trial?.lessons??[]).some(o=>o.id===l.id&&o.ok===l.ok));
 if(fresh&&s?.trial){showCaption(`${fresh.ok?"New technique":"Blocked"} · ${TECHNIQUES[fresh.id].name} · J to read`);audio.sfx(fresh.ok?"relic":"deny");}
 else if(s?.trial&&next.trial&&panel.hidden){
 if(countSworn(next)>countSworn(s))showCaption("Sworn · This agent now lends you the powers of their office.");
 else if((next.trial.court?.street?.exposure??0)>(s.trial.court?.street?.exposure??0))showCaption("Exposure rose · the watch investigates at higher levels.");
 }
 const oldMoney=s?.trial?.court?.economy,newMoney=next.trial?.court?.economy;
 if(oldMoney&&newMoney&&panel.hidden){
 const expired=oldMoney.active?.find(a=>!a.freight&&a.due<=next.simTime&&!newMoney.active?.some(b=>a.key===b.key));
 if(expired)showCaption(`${postings[expired.key].title} · Time ran out. New work after payroll.`);
 else if(newMoney.day>oldMoney.day)showCaption("Payroll · Wages paid where funds allow. New jobs posted.");
 }
 if(!s?.trial||!next.trial)return;
 const stage=next.trial.opening?.phase;
 if(stage!==s.trial.opening?.phase&&stage){
 if(stage==="caught"){closePanel();showCaption("Ash caught you. Use the guard register or wait for parole.");}
 audio.sfx(stage==="clear"?"allow":stage==="pursuit"||stage==="caught"?"deny":"relic");
 }
 const before=fight(s),old=before?.battle;
 if(before&&old){
 const current=next.trial.court?.economy?.active?.find(a=>a.key===before.key)?.battle;
 if(!current||current.guard<old.guard)audio.sfx("deny");
 else if(current.hp<old.hp||current.turn!==old.turn)audio.sfx("relic");
 if(!current)showCaption(next.simTime>=before.due?"Contract expired":before.key.startsWith("dorian")?"Wagon lost · Escort failed":"Wounded · Hunt lost");
 else if(!current.hp)showCaption(`${foe(before.key)} defeated · ${taskText(before)}`);
 }
 const jobs=panel.hidden?null:panel.querySelector<HTMLDetailsElement>("#paid-work");
 if(jobs)refreshWork(jobs,next);
 const deadline=s.trial.court?.economy?.active?.find(a=>!a.freight&&a.due>s.simTime+30&&a.due<=next.simTime+30&&next.trial?.court?.economy?.active?.some(n=>n.key===a.key));
 if(deadline&&panel.hidden)showCaption(`${postings[deadline.key].title} · ${Math.ceil(deadline.due-next.simTime)}s left`);
 const delivery=next.trial.shift>s.trial.shift;
 const warning=next.trial.report!==s.trial.report;
 s.clockHour=next.clockHour;s.trial=next.trial;s.lead=next.lead;s.simTime=next.simTime;s.lastTickMs=next.lastTickMs;
 s.crossingOpen=next.crossingOpen;s.gatesOpen=next.gatesOpen;s.actors=next.actors;
 if(delivery)watchEvents.dispatchEvent(new Event("delivery"));
 else if(warning&&panel.hidden)showCaption(next.trial.report);
}
const propBeaconGroup = new T.Group();
scene.add(propBeaconGroup);
const overlayGroup = new T.Group();
scene.add(overlayGroup);
let interiorGroup: T.Group | undefined;
let interiorAnimated: AnimatedPart[] = [];
let interiorUpdate:
	| ((t: number, night: number, stage: number, angle: number) => void)
	| undefined;
let interiorIsOutside = false;
let interiorRegionId = 0;
let npcRigs = new Map<string, T.Group>();
let currentFloorRendered = "";

// Ambient fireflies / rain / dust motes
const moteGeo = new T.BufferGeometry();
moteGeo.setAttribute(
	"position",
	new T.Float32BufferAttribute(
		Array.from({ length: 720 }, (_, i) =>
			i % 3 === 1 ? Math.random() * 6 : Math.random() * 44 - 22,
		),
		3,
	),
);
const moteMat = new T.PointsMaterial({
	color: 0xffdf8c,
	size: 0.08,
	transparent: true,
	opacity: 0.72,
});
// A firefly crossing the near plane must not turn into a screen-sized square.
moteMat.depthWrite = false;
moteMat.onBeforeCompile = (shader) => {
	shader.vertexShader = shader.vertexShader.replace(
		"#include <logdepthbuf_vertex>",
		`gl_PointSize = min(gl_PointSize, 5.0);
		#include <logdepthbuf_vertex>`,
	);
	shader.fragmentShader = shader.fragmentShader.replace(
		"#include <map_particle_fragment>",
		`#include <map_particle_fragment>
		diffuseColor.a *= 1.0 - smoothstep(0.15, 0.5, length(gl_PointCoord - 0.5));`,
	);
};
const motes = new T.Points(moteGeo, moteMat);
scene.add(motes);

let angle = 0.42;
let zoom = 14.5;
let zoomGoal: number | undefined;
let orbitSpeed = 0;
let stride = 0;
let walkWeight = 0;
let crouch = 0;
let cameraHeight = 0;
let lastFloor = "";
let crossingDoor = false;
let headMotion = true;
try { headMotion = localStorage.getItem("rootfall.headMotion") !== "off"; } catch { /* private browsing */ }
let bindings: Bindings = loadBindings();
let captureBinding: BindingKey | "" = "";
let activeTool: ToolAbility | "" = "";
let soundVolume = 0.4;
let ambience = 0.6;
let stepDistance=0;
document.addEventListener("visibilitychange",()=>audio.pause(document.hidden));
let musicVolume = 0.55;
let activeNpcTalk: NpcId | "" = "";
let hasV2Saves = false;
let s: WorldSlotV2;
let waiting = false;
let movementVersion = 0;
let pendingSteps: [number, number][] = [];
let apiChain = Promise.resolve();
let abortTalk: AbortController | undefined;
let coverOpen = true;
let reel: ReturnType<typeof titleReel> | undefined;
const stranger = buildHeroRig("amber_bearer");
stranger.visible = false;
for (const mesh of stranger.children) {
	if (mesh instanceof T.InstancedMesh && mesh.material instanceof T.MeshLambertMaterial)
		mesh.material.color.setHex(0x18192b);
	else if (mesh.name === "relicHalo") mesh.visible = false;
}
scene.add(stranger);
let activeIntro: IntroController | undefined;
let elapsed = 0;
let lastFrameMs = performance.now();
let captionTimer = 0;

function showCaption(text: string): void {
	if (!text) return;
	captionEl.textContent = text;
	captionEl.hidden = false;
	captionTimer = 6;
}

const viewTools = reqEl("#view-tools");
const viewBtn = reqEl<HTMLButtonElement>("#view-mode");
const starsBtn = reqEl<HTMLButtonElement>("#watch-stars");
const starLabel = reqEl("#star-label");
const reticle = reqEl("#reticle");
let firstPerson = false;
let pitch = -0.05;
let stargazing: { firstPerson: boolean; angle: number; pitch: number } | undefined;
let focused = false;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
let turnX = 0;
let turnY = 0;
let fieldOfView = 72;
let drag: { x: number; y: number; moved: boolean; id: number } | undefined;
function canLook() {
	return firstPerson && !coverOpen && !activeIntro?.active && panel.hidden;
}
function releaseLook() {
	turnX = turnY = 0;
	if (document.pointerLockElement === canvas) document.exitPointerLock();
	drag = undefined;
	focused = false;
}
function toggleView() {
	releaseLook();
	stargazing = undefined;
	firstPerson = !firstPerson;
	pitch = -0.05;
	if (firstPerson)
		showCaption(
			`Drag to look · Click to interact · Hold right click to focus · ${bindings.mouseLook.toUpperCase()} mouse lock`,
		);
	else captionEl.hidden = true;
}
function toggleStars() {
 if(fight(s))return;
	turnX = turnY = 0;
	if (s.floorId !== "surface") return showCaption("Step outside to see the stars.");
	if (stargazing) {
		({ firstPerson, angle, pitch } = stargazing);
		stargazing = undefined;
		if (!firstPerson) releaseLook();
	} else {
		stargazing = { firstPerson, angle, pitch };
		firstPerson = true;
		focused = false;
		angle = 0;
		pitch = 0.78;
		keys.clear();
		captionEl.hidden = true;
	}
}
viewBtn.onclick = toggleView;
starsBtn.onclick = toggleStars;
function look(dx: number, dy: number) {
	const sensitivity = (0.004 * eyes.fov) / 72;
	turnX -= dx * sensitivity;
	turnY -= dy * sensitivity;
}
canvas.addEventListener("contextmenu", (e) => {
	if (canLook()) e.preventDefault();
});
canvas.addEventListener("pointerdown", (e) => {
	if (!canLook() || !e.isPrimary) return;
	if (e.button === 2) {
		focused = true;
		return;
	}
	if (e.button !== 0) return;
	if (document.pointerLockElement === canvas) return triggerInteract();
	canvas.setPointerCapture(e.pointerId);
	drag = { x: e.clientX, y: e.clientY, moved: false, id: e.pointerId };
});
canvas.addEventListener("pointermove", (e) => {
	if (!canLook() || !drag || drag.id !== e.pointerId) return;
	const dx = e.clientX - drag.x,
		dy = e.clientY - drag.y;
	if (!drag.moved && Math.hypot(dx, dy) < 4) return;
	drag = { x: e.clientX, y: e.clientY, moved: true, id: e.pointerId };
	look(dx, dy);
});
document.addEventListener("mousemove", (e) => {
	if (canLook() && document.pointerLockElement === canvas) look(e.movementX, e.movementY);
});
window.addEventListener("pointerup", (e) => {
	if (e.button === 2) focused = false;
	if (drag?.id !== e.pointerId) return;
	const tap = !drag.moved;
	drag = undefined;
	if (tap && canLook()) triggerInteract();
});
window.addEventListener("pointercancel", releaseLook);
document.addEventListener("pointerlockerror", () =>
	showCaption("Mouse capture unavailable. Drag to look around."),
);
function toggleMouse() {
	if (!canLook()) return;
	if (document.pointerLockElement === canvas) return releaseLook();
	if (!canvas.requestPointerLock) return showCaption("Drag to look around.");
	canvas.requestPointerLock()?.catch(() => showCaption("Drag to look around."));
}
function interactionTarget() {
	if (!firstPerson) return nearestInteractive(s);
	if (stargazing || pitch > 0.85) return;
	let best: ReturnType<typeof nearestInteractive>;
	let score = -Infinity;
	for (const t of nearbyInteractions(s)) {
		const point =
			t.kind === "npc"
				? s.actors[t.id]
				: t.kind === "prop"
					? t.id==="rider_tag"?crate.position:t.person??WORLD_PROPS.find((p) => p.id === t.id)
					: s.floorId === "surface"
						? t.loc
						: { x: 0, z: 5 };
		if (!point) continue;
		const dx = point.x - s.x,
			dz = point.z - s.z;
		const distance = Math.hypot(dx, dz);
		const alignment = distance < 0.6 ? 1 : -(dx * Math.sin(angle) + dz * Math.cos(angle)) / distance;
		// Compare the horizontal sight line to the visible field, with extra room for nearby objects.
		const halfWidth = Math.atan(Math.tan(eyes.fov * Math.PI / 360) * eyes.aspect);
		if (alignment < Math.cos(Math.min(0.95, halfWidth + 0.1))) continue;
		const weight = alignment - 0.08 * t.dist;
		if (weight > score) {
			best = t;
			score = weight;
		}
	}
	return best;
}

function renderScale() {
	const cfg = graphics.config();
	// Keep supersampling bounded on Retina displays, especially while on battery.
	const ceiling = {low: 0.8, medium: 1, high: 1.25, ultra: 1.5}[cfg.id];
	const pixels = Math.sqrt(3800000 / Math.max(1, innerWidth * innerHeight));
	const ideal = cfg.id === "low" ? 0.8 : cfg.id === "medium" ? 1 : Math.max(1.1, devicePixelRatio);
	return Math.min(ideal, ceiling, pixels);
}

function applyGraphicsConfig(): void {
	eyes.aspect = innerWidth / innerHeight;
	eyes.updateProjectionMatrix();
	const cfg = graphics.config();
	renderer.shadowMap.enabled = cfg.shadows;
	if (sun.shadow.mapSize.x !== cfg.shadowSize) {
		sun.shadow.mapSize.set(cfg.shadowSize, cfg.shadowSize);
		if (sun.shadow.map) {
			sun.shadow.map.dispose();
			sun.shadow.map = null;
		}
	}
	const scale = renderScale();
	renderer.setSize(
		Math.max(1, Math.round(innerWidth * scale)),
		Math.max(1, Math.round(innerHeight * scale)),
		false,
	);
	pipeline.resize(innerWidth, innerHeight, scale, cfg.bloomStrength, cfg.bloom, cfg.id);
	streamer.setPreset(cfg.id);
	updateOrtho();
	document.body.dataset.graphics = `${graphics.mode}:${graphics.effective}`;
	document.body.dataset.resolution = String(scale);
}

function updateOrtho() {
	const w = Math.max((zoom * innerWidth) / innerHeight, 12);
	Object.assign(camera, {
		left: -w / 2,
		right: w / 2,
		top: (w * innerHeight) / innerWidth / 2,
		bottom: (-w * innerHeight) / innerWidth / 2,
	});
	camera.updateProjectionMatrix();
}

window.addEventListener("resize", applyGraphicsConfig);
window.addEventListener("wheel", (e) => {
	if (panel.hidden && !coverOpen && !activeIntro?.active) {
		if(firstPerson){
			fieldOfView=T.MathUtils.clamp(fieldOfView+e.deltaY*0.04,42,88);
			return;
		}
		zoomGoal = T.MathUtils.clamp((zoomGoal ?? zoom) + e.deltaY * 0.01, 9, 22);
	}
});

function apiV2(body: Record<string, unknown>, signal?: AbortSignal): Promise<ActionReplyV2> {
	return request(body, signal);
}

let specialistTalk:ReturnType<typeof specialist>;
let rebuff:{id:NpcId;start:number}|undefined;
let lastApproach="";
let inspection:{id:NpcId;start:number;sealed:boolean;outcome?:ActionReplyV2["inspection"]}|undefined;
let exchange:{id:NpcId;end:number;incoming:boolean;coin:boolean}|undefined;
let focusBlend=0,holdTimer=0,heldActor="",reactionUntil=0,nextCall=0;
let followId:NpcId|undefined,voiceRead=false;
const callout=document.createElement("div");
callout.className="rf-intel-pin salutation";callout.hidden=true;
document.body.append(callout);
let caller:NpcId|undefined,callUntil=0;
const bubblePoint=new T.Vector3();
function call(id:NpcId,text:string){
 caller=id;callUntil=performance.now()+3500;nextCall=performance.now()+17000;
 callout.textContent=text;audio.murmur(id,s.actors[id].suspicion,Math.sin(angle)*(s.z-s.actors[id].z)+Math.cos(angle)*(s.actors[id].x-s.x),text,Math.hypot(s.actors[id].x-s.x,s.actors[id].z-s.z));
}
function disposition(id:NpcId){
 const a=s.actors[id],m=s.trial?.minds?.[id];
 if(m?.carry)return "Carrying a report";
 if(m?.alert===3)return "Hunting you";
 if(a.suspicion||m?.alert)return "Wary";
 if(s.trial&&sworn(s,id))return "Sworn";
 return a.trust>1?"Friendly":a.activity;
}
function encounters(now:number,view:T.Camera,playing:boolean){
 callout.hidden=true;
 if(!s.trial||coverOpen||activeIntro?.active)return;
 if(activeNpcTalk&&!panel.hidden&&!waiting){
 const id=activeNpcTalk,a=s.actors[id],m=s.trial.minds?.[id];
 if(a.floorId!==s.floorId||Math.hypot(a.x-s.x,a.z-s.z)>3.6||fight(s)||s.trial.court?.street?.cell){
 closePanel();showCaption(`${nameOf(id)} broke off the conversation.`);return;
 }
 const warning=panel.querySelector<HTMLElement>(".warning");
 if(warning){
 const guard=s.actors.ash;
 const danger=id!=="ash"&&guard.floorId===s.floorId&&Math.hypot(guard.x-s.x,guard.z-s.z)<7&&s.trial.minds?.ash?.goal==="search";
 warning.textContent=danger?"Ash is searching nearby · Esc to leave":m?.carry?"A report is on the way":m?.goal==="errand"?"Walking · stay close":"";
 }
 }
 if(!playing||fight(s)||stargazing)return;
 const approaching=NPC_DEFS.find(({id})=>s.actors[id].floorId===s.floorId&&s.trial?.minds?.[id].target==="audience"&&Math.hypot(s.actors[id].x-s.x,s.actors[id].z-s.z)<4);
 const encounter=approaching?`${approaching.id}-${s.trial.minds?.[approaching.id].until}`:"";
 if(!sightOn&&(now>nextCall||encounter&&encounter!==lastApproach)){
 if(encounter)lastApproach=encounter;
 const candidate=approaching??NPC_DEFS.find(({id})=>{
 const a=s.actors[id];return a.floorId===s.floorId&&Math.hypot(a.x-s.x,a.z-s.z)<5;
 });
 if(candidate){
 const id=candidate.id,m=s.trial.minds?.[id],a=s.actors[id];
 call(id,m?.target==="audience"?(a.suspicion?"Wait! We need to talk about what you did.":a.trust>=2?"Join me. There’s work for us both.":"A moment, please. I need a favor."):m?.carry?"I’m taking this to the watch.":m?.goal==="search"?"Hold there. Show me your papers.":a.suspicion?"Keep your hands where I can see them.":sworn(s,id)?"What are your orders?":id==="bram"?"Halt. Whose orders are you carrying?":id==="cedric"?"Over here. I can vouch for you.":NPC_BY_ID[id].voiceSample);
 }
 }
 const id=caller&&now<callUntil?caller:followId;
 if(!id||sightOn)return;
 const a=s.actors[id];
 if(a.floorId!==s.floorId){followId=undefined;return;}
 bubblePoint.set(a.x,heightAt(a.x,a.z,a.floorId)+2.6,a.z).project(view);
 if(Math.abs(bubblePoint.z)>1||Math.abs(bubblePoint.x)>1||Math.abs(bubblePoint.y)>1)return;
 if(now>=callUntil)callout.textContent=`◆ ${nameOf(id)} · ${a.activity}`;
 callout.style.left=`${T.MathUtils.clamp((1+bubblePoint.x)*50,17,83)}%`;
 callout.style.top=`${T.MathUtils.clamp((1-bubblePoint.y)*50,16,73)}%`;
 callout.hidden=false;
}
function resetStage(){
 specialistTalk=undefined;
 panel.classList.remove("conversation","radial");
 panel.querySelector(".warning")?.remove();
}
function showPanel(role: string, title: string, body: string): void {
	resetStage();
 captureBinding = "";
	releaseLook();
	panel.querySelector(".rf-examine")?.remove();
	panel.hidden = false;
	panel.classList.remove("wide");
	panel.scrollTop = 0;
	keys.clear();
	roleEl.textContent = role;
	titleEl.textContent = title;
	bodyEl.textContent = body;
	optionsEl.replaceChildren();
	formEl.hidden = true;
}

function addBtn(label: string, onClick: () => void, primary = false): void {
	const b = document.createElement("button");
	b.textContent = label;
	if (primary) b.className = "primary";
	b.onclick = onClick;
	optionsEl.append(b);
}

function closePanel(): void {
 inspection=undefined;resetStage();inputEl.value="";keys.clear();
 if(voiceRead)window.speechSynthesis?.cancel();
 if(bodyEl.querySelector('input[type="password"]')){bodyEl.replaceChildren();optionsEl.replaceChildren();}
	captureBinding = "";
	abortTalk?.abort();
	abortTalk = undefined;
	activeNpcTalk = "";
	panel.querySelector(".rf-examine")?.remove();
	panel.hidden = true;
	panel.classList.remove("wide");
	inputEl.blur();
}
reqEl<HTMLButtonElement>("#close").onclick = closePanel;

function flushSteps(): void {
	if (!pendingSteps.length || coverOpen) return;
	const batch = pendingSteps;
	pendingSteps = [];
	apiChain = apiChain
		.then(async () => {
			const res = await apiV2({ op: "walk", steps: batch });
			if(s.floorId!==res.s.floorId){pendingSteps=[];syncResponse(res);showCaption(res.s.lead);return}
 if(fight(res.s)){pendingSteps=[];s.x=res.s.x;s.z=res.s.z;s.y=res.s.y;}
 if(s.trial&&res.s.trial)s.coins=res.s.coins;
 watchChanged(res.s);
 s.rev = res.s.rev;
			s.discoveredLocations = res.s.discoveredLocations;
			s.exploredChunks = res.s.exploredChunks;
		})
		.catch(() => {
			if (device) showPanel("Local saves", "Could not save movement", "Close other game tabs, check site storage and reload before continuing.");
		});
}
setInterval(flushSteps, 200);
if (device) document.addEventListener("visibilitychange", () => {
	if (document.hidden) flushSteps();
});
window.addEventListener("pagehide", () => {
	if (!pendingSteps.length) return;
	const batch = pendingSteps;
	pendingSteps = [];
	leave(batch);
});

let lastPoll=0;
// Low-frequency simulation poll so delayed courier tasks resolve live even while idling!
setInterval(() => {
	// Agents move on their own in the kingdom, so poll every second there.
	if (!s || (!s.trial && performance.now()-lastPoll<9500))return;
	if (waiting || coverOpen || activeIntro?.active || document.hidden || keys.size || pendingSteps.length) return;
	apiChain = apiChain
		.then(async () => {
			lastPoll=performance.now();
			const motionAtRequest = movementVersion;
            const res = await apiV2({ op: "load" });
            if (!waiting && movementVersion === motionAtRequest && !pendingSteps.length && res.s && res.hasV2Saves) {
				watchChanged(res.s);
				if(s.floorId!==res.s.floorId){syncResponse(res);showCaption(s.lead);return}
				s = res.s;
			}
		})
		.catch(() => undefined);
}, 1000);

/** Add or remove agent rigs when agents walk between floors, without rebuilding the world. */
function syncNpcRigs(): void {
	if (!s) return;
	for (const def of NPC_DEFS) {
		const here = s.actors[def.id].floorId === s.floorId;
		const rig = npcRigs.get(def.id);
		if (here && !rig) {
			const made = buildNpcRig(def);
			const a = s.actors[def.id];
			made.position.set(a.x, heightAt(a.x, a.z, s.floorId), a.z);
			npcGroup.add(made);
			npcRigs.set(def.id, made);
		} else if (!here && rig) {
			npcGroup.remove(rig);
			disposeGroup(rig);
			npcRigs.delete(def.id);
		}
	}
}

function rebuildFloorScene(): void {
	if (currentFloorRendered === s.floorId) {
		syncNpcRigs();
		return;
	}
	zoomGoal = undefined;
	if (stargazing) {
		firstPerson=stargazing.firstPerson;
		stargazing=undefined;
	}
	pitch=-0.05;
	currentFloorRendered = s.floorId;
	if (interiorGroup) {
		disposeGroup(interiorGroup);
		interiorGroup = undefined;
		interiorAnimated = [];
		interiorUpdate = undefined;
		interiorIsOutside = false;
		interiorRegionId = 0;
	}
	npcGroup.clear();
	propBeaconGroup.clear();
	npcRigs.clear();

	const surface = s.floorId === "surface";
	distantTower.visible = surface;
	streamer.setSeed(s.seed);
	if (!surface) {
		streamer.clearAll();
		const built = buildInteriorScene(s.floorId);
		interiorGroup = built.group;
		interiorAnimated = built.animated;
		interiorUpdate = built.updateRegion;
		interiorIsOutside = built.isOutsideRegion;
		interiorRegionId = built.regionId;
		scene.add(interiorGroup);
		zoom = 13.8;
		angle = firstPerson ? 0 : 0.25;
	} else {
		streamer.update(s.x, s.z, elapsed, true, true);
		zoom = 14.5;
		if (firstPerson) angle = Math.PI;
	}
	npcRigs = populateFloorNpcs(npcGroup, s);
	if (surface) {
		// Roadside dressing for free exploration. The kingdom keeps these hidden.
		for (const enc of SCENERY) {
			const vignette = buildEncounterVignette(enc.id);
			vignette.position.set(enc.x, heightAt(enc.x, enc.z, "surface"), enc.z);
			propBeaconGroup.add(vignette);
		}
	}
	applyGraphicsConfig();
}

function syncResponse(res: ActionReplyV2): void {
 if(activeNpcTalk){
    const key=`refused_${activeNpcTalk}`;
    if(res.s.trial?.court?.economy?.flags.includes(key)&&!s.trial?.court?.economy?.flags.includes(key))
        rebuff={id:activeNpcTalk,start:performance.now()};
 }
 if(s?.trial?.court?.economy?.active?.some(a=>a.freight?.stage==="deliver")&&res.line?.startsWith("Market receipt")&&!res.s.trial?.court?.economy?.active?.some(a=>a.key==="grain")){
 unloadingUntil=performance.now()+1600;
 showCaption("Market receipt · grain unloaded at the village ovens");
 }
    if(Boolean(s?.trial)!==Boolean(res.s.trial)||s?.trial?.decree!==res.s.trial?.decree) currentFloorRendered="";
    watchChanged(res.s);
	s = res.s;
	setHeroAppearance(s.appearanceId);
	hasV2Saves = Boolean(res.hasV2Saves);
	if (res.soundCue) showCaption(res.soundCue);
	rebuildFloorScene();
}

async function runOp(
	payload: Record<string, unknown>,
	onDone?: (res: ActionReplyV2) => void,
): Promise<void> {
	if (waiting) return;
	waiting = true;
	inputEl.disabled=true;
	flushSteps();
	try {
		await apiChain;
		if(payload.op==="actor_action"&&s.trial){
 const actor=s.actors[payload.actorId as NpcId];
 payload.facing=firstPerson?angle+Math.PI:Math.atan2(actor.x-s.x,actor.z-s.z);
 }
 const purse=s.coins;
 const res = await apiV2({ ...payload, expectedRev: s.rev });
		if(res.conflict){
            syncResponse(res);
            showPanel("Watch","State changed",res.line);
            addBtn("Close",closePanel);
            return;
        }
        if(payload.op==="actor_action"&&activeNpcTalk&&payload.actorId===activeNpcTalk){
            const coin=res.s.coins!==purse;
            const item=payload.action==="snatch"?"satchel":payload.action==="lift"?"key":"";
            if(coin||(item&&res.s.trial?.court?.street?.flags.includes(item)&&!s.trial?.court?.street?.flags.includes(item))){
                exchange={id:activeNpcTalk,end:performance.now()+950,incoming:!coin||res.s.coins>purse,coin};
                audio.contact("register");
            }
        }
        if (payload.op === "door" && res.s.floorId !== s.floorId && !document.hidden && !reduceMotion.matches) {
			// Only animate after permission. Freeze local walking until the new floor is mounted.
			crossingDoor = true;
			keys.clear();
			let hinge: T.Object3D | undefined;
			scene.traverse((obj) => {
				if (obj.name !== "doorHinge" || !obj.parent) return;
				const { x, z } = obj.parent.position;
				if (Math.hypot(x - s.x, z - s.z) < 3.5) hinge = obj;
			});
			const duration = hinge ? 280 : 150;
			canvas.animate([{ opacity: 1 }, { opacity: 0.08 }], { duration, easing: "ease-in" });
			const start = performance.now();
			const animateDoor = () => {
				if (!crossingDoor || !hinge) return;
				const delta = performance.now() - start;
				hinge.rotation.y = -1.16 * T.MathUtils.smoothstep(delta, 0, duration);
				if (delta < duration) requestAnimationFrame(animateDoor);
			};
			animateDoor();
			await new Promise((resolve) => setTimeout(resolve, duration));
			canvas.animate([{ opacity: 0.08 }, { opacity: 1 }], { duration: 220, easing: "ease-out" });
		}
		syncResponse(res);
		if (res.line?.startsWith("Denied")) audio.sfx("deny");
		else if (res.soundCue) audio.sfx("allow");
		onDone?.(res);
	} catch (e) {
		showPanel("Notice", "Action paused", e instanceof Error ? e.message : "Error");
		addBtn("Close", closePanel);
	} finally {
		crossingDoor = false;
        inputEl.disabled=false;
		waiting = false;
	}
}

function arrangeWheel(options:{label:string;run:()=>void}[]){
 options.forEach((opt,i)=>{addBtn(opt.label,opt.run);const b=optionsEl.lastElementChild as HTMLElement;
 const theta=i*Math.PI*2/options.length;
 b.style.left=`${50+35*Math.sin(theta)}%`;b.style.top=`${50-40*Math.cos(theta)}%`;});
}
function respondInScene(speaker:NpcId,line:string){
 const a=s.actors[speaker];
 reactionUntil=performance.now()+850;
 if(!voiceRead)audio.murmur(speaker,inspection?.outcome==="report"?2:a.suspicion,(a.x-s.x)*Math.cos(angle)-(a.z-s.z)*Math.sin(angle),line);
 if(voiceRead&&window.speechSynthesis){
 const voice=window.speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith("en"));
 if(voice){const u=new SpeechSynthesisUtterance(line);u.voice=voice;window.speechSynthesis.cancel();window.speechSynthesis.speak(u);}
 }
}
function renderReplyDialog(res: ActionReplyV2, repeatFn: (choiceId: string) => void,wheel=false): void {
	showPanel(res.role || "Whispering Village", res.title || "Note", res.line || "");
	const speaker=activeNpcTalk;
 const opening=s.trial?.opening;
 const tokens=s.trial?.tokens??[];
 let primary:string[]=[];
 if(speaker==="cedric"&&opening?.phase==="ready")primary=["witness","pass"];
 else if(speaker==="bram"&&opening&&!opening.first){
 const covered=["rider","notice","witness","crossed"].some(id=>tokens.includes(id));
 primary=covered?["grain","silver"]:tokens.includes("watch")?["notice","draft_order"]:["watch","draft_order"];
 }else if(speaker==="aldric"&&opening&&!opening.first)primary=tokens.includes("roll")?["edit","draft_order"]:["roll","draft_order"];
 const choices=[...(res.choices??[])];
 const preferred=primary.map(id=>choices.find(c=>c.id===id)).filter((c):c is {id:string;label:string}=>Boolean(c));
 if(primary.length){
 const weight=(id:string)=>primary.includes(id)?primary.indexOf(id):primary.length;
 choices.sort((a,b)=>weight(a.id)-weight(b.id));
 }
 if(speaker){
 const next=repeatFn;
 repeatFn=(action)=>{
 if(action==="draft_order"){
 const board=Object.keys(BOARDS).find(k=>BOARDS[k].readers.includes(speaker));
 if(board)openComposer(board,speaker);
 return;
 }

 next(action);
 };
 const a=s.actors[speaker];
 const short=res.line.match(/^.{1,150}?[.!?](?=\s)/)?.[0];
 if(short&&res.line.length>180){
 bodyEl.textContent=short;
 const details=document.createElement("details"),summary=document.createElement("summary");
 summary.textContent="Hear the rest";details.append(summary,document.createTextNode(res.line.slice(short.length).trim()));bodyEl.append(details);
 }
 if(!wheel)respondInScene(speaker,bodyEl.firstChild?.textContent||res.line);
 if(wheel){
 panel.classList.add("radial");
 roleEl.textContent=disposition(speaker);titleEl.textContent=nameOf(speaker);
 bodyEl.textContent="";const options:{label:string;run:()=>void}[]=[
 {label:"Talk",run:()=>renderReplyDialog(res,repeatFn)},
 {label:"Observe",run:()=>{closePanel();showCaption(`${a.activity} · ${disposition(speaker)}`)}},
 {label:followId===speaker?"Unmark":"Follow",run:()=>{closePanel();caller=undefined;callUntil=0;followId=followId===speaker?undefined:speaker;}},
 ];
 for(const c of [...choices].sort((a,b)=>Number(/draft_order|listen_in|lift|hush|snatch|coin_open|decoy/.test(b.id))-Number(/draft_order|listen_in|lift|hush|snatch|coin_open|decoy/.test(a.id))).slice(0,4)){
 options.push({label:c.id==="coin_open"?"Trade & bribe":c.label.split(" · ")[0],run:()=>repeatFn(c.id)});
 }
 options.push({label:"Leave",run:closePanel});
 arrangeWheel(options);
 return;
 }
 panel.classList.add("conversation");
 const warning=document.createElement("small");warning.className="warning";titleEl.after(warning);
 roleEl.textContent=`${res.role||NPC_BY_ID[speaker].role} · ${disposition(speaker)}`;
 }
 const visible=preferred.length?preferred.slice(0,2):speaker&&choices.length>4&&choices.some(c=>c.id==="draft_order")?choices.slice(0,3):choices;
 const compact=!!speaker&&choices.length>visible.length;
 for(const c of visible)addBtn(c.label,()=>repeatFn(c.id));
 if(compact)addBtn("More actions…",()=>{
 optionsEl.replaceChildren();
 for(const c of choices)addBtn(c.label,()=>repeatFn(c.id));
 addBtn("Back",()=>renderReplyDialog(res,repeatFn));
 });
	if(activeNpcTalk && s.trial && s.actors[activeNpcTalk as NpcId].floorId!==s.floorId){
		activeNpcTalk="";
		optionsEl.replaceChildren();
	}
	if (activeNpcTalk) {
        addBtn("Say something…",()=>{formEl.hidden=false;inputEl.focus();formEl.scrollIntoView({block:"nearest"});});
        inputEl.placeholder=s.trial?"Ask about a rule or give an order…":"Ask a question…";
    }
	addBtn("Close", closePanel);
}

// Direct handling never selects a puzzle answer, payment or route for the player.
function fieldAction(target:ReturnType<typeof interactionTarget>){
 const job=trackedJob();
 if(!job||job.battle?.hp||!target||(target.kind!=="prop"&&target.kind!=="npc"))return;
 const stage=job.freight?.stage;
 if(stage==="check"||stage==="axle"||trail(job,s.trial?.court?.street?.seed??0))return;
 const id=stage?freightStops[stage][0]:postings[job.key].steps[job.step][0];
 if(id!==target.id)return;
 return {label:taskText(job),sub:stage&&stage!=="deliver"?`q_${stage}`:`q_do_${job.key}_${job.step}`};
}
let unloadingUntil=0;
function triggerInteract(direct=false,wheel=false): void {
	if (waiting || !panel.hidden || coverOpen || activeIntro?.active) return;
	if(fight(s))return;
 const target = interactionTarget();
	if (!target) return;
 const step=direct&&fieldAction(target);
 if(step&&(target.kind==="prop"||target.kind==="npc")){
 const op=target.kind==="prop"?{op:"interact_prop",propId:target.id,sub:step.sub}:{op:"actor_action",actorId:target.id,action:step.sub};
 void runOp(op,res=>{
 actionUntil=performance.now()+520;
 if(res.line.startsWith("Earned"))audio.sfx("relic");else audio.contact(target.id);
 showCaption(res.line);
 });
 return;
 }
 if (target.kind === "door") {
		void runOp({ op: "door" }, (res) => {
			if(res.role === "Sealed Threshold") return renderReplyDialog(res,()=>undefined);
			audio.sfx("travel");
			closePanel();
		});
		return;
	}
	if (target.kind === "prop") {
		const openProp = (sub = ""): void =>
			sub === "compose_note" && BOARDS[target.id] ? openComposer(target.id) : void runOp(
				{ op: "interact_prop", propId: target.id, sub: sub || undefined },
				(res) => {
                    if(sub?.startsWith("q_")&&!res.line.startsWith("Denied")){
 if(sub.startsWith("q_guide"))preferredJob="grain";
 if(res.line.startsWith("Earned"))audio.sfx("relic");
 else audio.contact(target.id);
 actionUntil=performance.now()+450;
 if(!["Cart hire","Road levy"].includes(res.title??"")&&["q_relief","q_arrears","q_tally","q_carry","q_wave","q_repair","q_rent","q_load","q_honest","q_divert","q_favor"].includes(sub)&&!res.choices?.length){
 closePanel();showCaption(res.line);return;
 }
 }
 const person=target.person&&specialist(target.id);
 if(!person){renderReplyDialog(res,openProp);return;}
 const show=()=>{
    renderReplyDialog(res,openProp);
    specialistTalk=person;
    reactionUntil=performance.now()+850;
    panel.classList.add("conversation");
    audio.murmur(person.id,0,0);
 };
 if(!wheel||sub){show();return;}
 showPanel(person.role,person.name,"");
 specialistTalk=person;
 panel.classList.add("radial");
 arrangeWheel([{label:"Talk",run:show},{label:"Observe",run:()=>{closePanel();showCaption(positionAt(person,s.clockHour,s.trial?.court?.economy).activity)}},
 ...(res.choices??[]).slice(0,4).map(c=>({label:c.label,run:()=>openProp(c.id)})),{label:"Leave",run:closePanel}]);
                },
			);
		openProp();
		return;
	}
	if (target.kind === "npc") {
		activeNpcTalk = target.id;
		const speaker=target.id;
 let openWheel=wheel;
 const askActor = (action = "greet") =>{
			void runOp(
				{ op: "actor_action", actorId: target.id, action },
				(res) => {
 if(activeNpcTalk!==speaker)return;
 if(speaker==="bram"&&(action==="grain"||action==="silver")&&res.line.startsWith("Raise the bar")&&s.trial?.opening){
 closePanel();audio.sfx("allow");respondInScene(speaker,res.line);showCaption(`Bram · ${res.line}`);
 const closer=action==="grain"?"Cedric · “Grain first? The ovens burn, and I’ll need three crowns.”":"Cedric · “Silver first. My horse is safe.”";
 setTimeout(()=>{if(s.trial&&panel.hidden)showCaption(closer);},1700);
 return;
 }
 if(speaker==="cedric"&&action==="witness"&&s.trial?.opening?.route==="witness"&&!s.trial.opening.first){
 closePanel();respondInScene(speaker,res.line);showCaption(`Cedric · ${res.line}`);return;
 }
 if(action!=="greet"&&/lift|snatch|hush|give|coin|pass|seal|notice|witness/.test(action))actionUntil=performance.now()+650;
 renderReplyDialog(res, (c) => askActor(c),openWheel&&action==="greet");
 const house=houses.find(([,chief,operator])=>chief===speaker||operator===speaker);
 if(house&&sworn(s,"bram")&&!sworn(s,speaker)&&action!=="greet"){
 addBtn("Track next step",()=>{trackedHouse=house[0];closePanel();guideKey="";nextGuide=0;missionDirection(performance.now(),true);hintLevel=2;});
 }
 openWheel=false;
 },
			);
		};
		askActor("greet");
	}
}

formEl.onsubmit = (e) => {
	e.preventDefault();
	const text = inputEl.value.trim();
	if (!text || !activeNpcTalk || waiting) return;
	inputEl.value = "";
	const speaker = activeNpcTalk;
	abortTalk = new AbortController();
	bodyEl.textContent = "Listening…";
 roleEl.textContent=device?.live()?"Connecting…":"Listening…";
	waiting = true;
	void apiV2(
		{ op: "talk", actorId: speaker, text, expectedRev: s.rev },
		abortTalk.signal,
	)
		.then((res) => {
			syncResponse(res);
			if(activeNpcTalk!==speaker)return;
            const lines=s.actors[speaker as NpcId].history;
            roleEl.textContent=res.conflict?"State changed":res.line.slice(0,res.line.length-(lines.at(-1)?.replace(/^[^:]+: /,"").length??0)).replace(/ · $/,"");
            const reply=res.conflict?res.line:lines.at(-1)?.replace(/^[^:]+: /,"")||res.line;
            bodyEl.textContent=reply;
            if(!res.conflict)respondInScene(speaker,reply);
            if(s.trial){
                optionsEl.replaceChildren();
                addBtn("Private business",()=>void runOp({op:"actor_action",actorId:speaker,action:"coin_open"},function show(res){
 renderReplyDialog(res,c=>void runOp({op:"actor_action",actorId:speaker,action:c},show));
 }));
 addBtn("Review orders",()=>void runOp({op:"actor_action",actorId:speaker,action:"greet"},function show(res){
                    renderReplyDialog(res,c=>void runOp({op:"actor_action",actorId:speaker,action:c},show));
                }));
                addBtn("Close",closePanel);
            }
		})
		.catch(() => {
			if(activeNpcTalk===speaker){roleEl.textContent="Conversation interrupted";bodyEl.textContent="Check your distance and save, then try again.";inputEl.value=text;}
		})
		.finally(() => {
			waiting = false;
			abortTalk = undefined;
		});
};
promptEl.onclick = event=>triggerInteract(event.shiftKey);

// Full-screen UI screens
function openMap(): void {
	showPanel(`Atlas · ${bindings.map.toUpperCase()}`, s.trial?`Kingdom · ${seats(s).length}/7 seats secured`:"Whispering Village & Beyond", "");
	panel.classList.add("wide");
	const closeWrap = () => {
		panel.classList.remove("wide");
		closePanel();
	};
	reqEl<HTMLButtonElement>("#close").onclick = closeWrap;
	renderFullMap(bodyEl, s, {
		onFastTravel: (id) =>
			void runOp({ op: "fast_travel", locationId: id }, (res) => {
				if (res.line.startsWith("Denied")) {
					showPanel("Waygate Locked", "Unexplored", res.line);
					addBtn("Back to Map", openMap);
				} else {
					audio.sfx("travel");
					captionEl.hidden = true;
					closeWrap();
				}
			}),
		onAddMarker: (x, z, label, note) =>
			void runOp({ op: "map_add_marker", x, z, label, note }, () => openMap()),
		onRemoveMarker: (id) =>
			void runOp({ op: "map_remove_marker", id }, () => openMap()),
		onAddNote: (note) =>
			void runOp({ op: "map_add_note", note }, () => openMap()),
	});
 if(s.trial){
 const overview=document.createElement("details"),heading=document.createElement("summary");
 heading.textContent="Who controls the kingdom?";overview.append(heading);
 for(const [house,leader,operator] of houses){
 const members=[leader,operator].filter(id=>sworn(s,id));
 const row=document.createElement("div");
 row.textContent=`${house} · ${members.length===2?"Seat secured":members.length===1?nameOf(members[0])+" sworn":"Independent"}`;
 if(members.length<2&&sworn(s,"bram")){
 const track=document.createElement("button");
 track.textContent=trackedHouse===house?"Stop tracking":"Track seat";
 track.onclick=()=>{trackedHouse=trackedHouse===house?undefined:house;guideKey="";nextGuide=0;closePanel();};
 row.append(" ",track);
 }
 overview.append(row);
 }
 bodyEl.prepend(overview);
 }

}

function refreshWork(jobs:HTMLDetailsElement,s:WorldSlotV2){
 const c=s.trial?.court,money=c?.economy;
 if(!money)return;
 const active=money.active??[],heading=document.createElement("summary"),lines=document.createElement("p");
 heading.textContent=`Active contracts · ${active.length}/2 · Day ${money.day+1}`;

 lines.textContent=[...active.map(a=>{
 if(a.freight)return `${postings[a.key].title} · Untimed · ${fee(a)} crowns\n${taskText(a)}`;
 const job=postings[a.key],clue=a.battle?.hp?undefined:trail(a,c?.street?.seed??0);
 return `${job.title} · ${issuer(job)} · ${fee(a)} crowns · ${Math.max(0,Math.ceil(a.due-s.simTime))}s left\n${a.step+1}/${job.steps.length} · ${taskText(a)}${clue?`\n${clue.hint} A false lead costs 40 seconds.`:""}`;
 }),"Visit the Village Market bounty board to take or abandon work. New offers at payroll."].join("\n\n");
 if(jobs.querySelector("summary")?.textContent===heading.textContent&&jobs.querySelector("p")?.textContent===lines.textContent)return;
 jobs.replaceChildren(heading,lines);
 if(active.length>1)for(const job of active){
 const btn=document.createElement("button");btn.textContent=`Track ${postings[job.key].title}`;
 btn.onclick=()=>{preferredJob=job.key;closePanel()};jobs.append(btn);
 }
}
function openJournal(): void {
	if (s.trial) {
		const t = s.trial;
		const held = (key: string) => t.tokens.includes(key);
		reqEl<HTMLButtonElement>("#close").onclick = closePanel;
		const total=countSworn(s);
		const c=t.court, review=c?.inquiry;
		showPanel(`${titles[rank(s)]} · ${seats(s).length}/7 seats · ${total}/18 sworn`,total?"Council of the Unbound":"The watch ledger","");
		panel.classList.add("wide");
		const list=document.createElement("div");
		list.className="rf-council";
		const briefing=document.createElement("p");
		briefing.textContent=review?`Isolde is questioning ${nameOf(review.witness)}. Bring them and ${nameOf(ties[review.target][1])} to her side within ${Math.max(0,Math.ceil(review.due-s.simTime))}s to protect ${nameOf(review.target)}.`: t.reign? t.report:clause(s)?s.lead:quorum(s)>=3?"Three seats secured. Return to Aldric at the bridge and put succession on the agenda.":sworn(s,"bram")?"Win both agents to secure each seat. Three seats let Aldric slip a clause into law. Ask Tomas for rumors and Lina for private leads.":`Get both goods across. Grain ${held("grain")?"✓":"pending"} · Silver ${held("silver")?"✓":"pending"}. Bram reads the notice. Cedric carries a seal. Aldric keeps the roll.`;
		if(review)briefing.className="rf-warning";
		if(t.opening&&!review&&!t.reign){
 const first=t.opening.first;
 briefing.textContent=[s.lead,first?first==="grain"?"You sent grain first. Cedric borrowed three crowns.":"You paid the riders first. The village went hungry.":"Grain feeds the village. Silver saves Cedric’s horse.",t.opening.repaired?"The market debt is settled.":first?"The market board offers a way to make amends.":"",briefing.textContent].filter(Boolean).join("\n");
 }
 list.append(briefing);
 const money=c?.economy;
 if(money){
 const jobs=document.createElement("details");
 const active=money.active??[];
 jobs.id="paid-work";
 jobs.open=active.length>0;
 refreshWork(jobs,s);
 list.append(jobs);
 const guide=document.createElement("details"),term=document.createElement("summary"),gloss=document.createElement("p");
 term.textContent=`Kingdom rules · ${titles[rank(s)]}`;
 gloss.textContent="Sworn agents lend you their office powers. Win both members of a house to gain a seat. More seats raise your rank. Exposure draws the watch. Payroll renews contracts and pays wages from the treasury.";
 guide.append(term,gloss);list.append(guide);
 const directory=document.createElement("details"),label=document.createElement("summary"),entries=document.createElement("p");
 label.textContent="Find paid work · Six specialists";
 const origin=s.floorId==="surface"?s:s.returnPortal??s;
 entries.textContent=specialists.map(person=>{
 const a=positionAt(person,s.clockHour,s.trial?.court?.economy),dx=Math.round(a.x-origin.x),dz=Math.round(a.z-origin.z);
 return `${person.name} · ${person.role} · ${ranks[standing(money,person.id)]}\n${person.home} · ${Math.abs(dx)}${dx<0?"W":"E"} ${Math.abs(dz)}${dz<0?"N":"S"} · ${a.activity}`;
 }).join("\n\n");
 directory.append(label,entries);list.append(directory);
 const d=document.createElement("details"),head=document.createElement("summary"),p=document.createElement("p");
 const favors=Object.values(money.wallets).reduce((n,w)=>n+w.favor,0);
 head.textContent=`Royal ledger · ${s.coins} crowns · ${favors} favors${money.demand?" · Hush money due":money.case?" · Under review":""}`;
 const secs=(at:number)=>Math.max(0,Math.ceil(at-s.simTime));
 p.textContent=[`Market ${money.market} · Vault ${c.funds} · Grain ${money.price} crowns · Carrying ${money.goods}/3`,
 `Payroll in ${secs(money.next)}s · Tax ${["low","normal","high"][money.tax]} · Wages ${["low","normal","high"][money.raise]} · Relief ${money.relief?"on":"off"}`,
 money.demand?`${nameOf(money.demand.id)} demands ${money.demand.amount} more crowns within ${secs(money.demand.due)}s.`:"",
 money.case?`Isolde reviews ${nameOf(money.case.id)} in ${secs(money.case.due)}s. Declare the payment to her or call a favor from ${nameOf(money.case.witness)}.`:"",
 money.job?`Letter · ${nameOf(money.job.from)} → ${nameOf(money.job.to)}`:"",
 money.bid?`Offer · ${nameOf(money.bid.id)} wants ${money.bid.amount} crowns · ${secs(money.bid.due)}s`:"",
 ...NPC_DEFS.filter(n=>money.wallets[n.id].favor).map(n=>`${n.name} owes ${money.wallets[n.id].favor} favors`),
 "Ask for Private business to earn crowns, negotiate or trade. Type “Offer 5 crowns” to bargain.",
 ...money.log.map(l=>`${l.amount>0?"+":""}${l.amount||"·"}  ${nameOf(l.id)} · ${l.title}${l.witness?` · Seen by ${nameOf(l.witness)}`:""}`)].filter(Boolean).join("\n");
 d.append(head,p);list.append(d);
 }
 const v=c?.street;
 if(v){
 const intel=document.createElement("p");
 const phase=(s.simTime+v.seed%20)%120;
 const left=(time:number)=>Math.max(0,Math.ceil(time-s.simTime));
 intel.textContent=[`${authority(s)} · Exposure · ${danger[v.exposure]} · ${v.cause}`,v.cell?`Guard register · parole in ${left(v.cell.due)}s`:v.exposure?"Seek sanctuary with Lina. At four reports avoid Bram and Ash.":"",
 `Scenario ${v.seed} · ${phase>=60&&phase<80?"Treasury unguarded":(`Patrol gap in ${Math.ceil((180-phase)%120)}s`)}`,
 !v.flags.includes("supplied")?`${nameOf(patrons[v.seed%3])} needs ${shortages[v.seed%3]} · ${v.flags.includes("collected")?"return goods":v.flags.includes("contract")?"collect at market board":"ask about a contract"}`:"",
 "Listen for private leads. Keep promises or risk a report.",
 v.hidden>s.simTime?`Concealed · ${left(v.hidden)}s`:"",
 v.flags.filter(k=>["blank","key","cloak","decree","testimony","divert","admitted"].includes(k)).join(" · "),
 v.promise?`Bond owed to ${nameOf(v.promise.id)} · ${left(v.promise.due)}s`:"",
 v.vote?`${laws[v.vote.law]} · ${left(v.vote.due)}s`:v.law?laws[v.law]:"",
 ...c.news.map(n=>`${nameOf(n.from)} → ${nameOf(n.to)} · ${n.kind} · ${left(n.due)}s`)].filter(Boolean).join("\n");
 list.append(intel);
 }
 const lead=forgeLead(s);
 if(lead){
 const entry=document.createElement("p");
 const warning=c?.news.find(n=>n.from==="flint"&&n.to==="bram");
 entry.textContent=[`The missing key · ${lead}`,warning?`Flint → Bram · ${Math.ceil(warning.due-s.simTime)}s · Vale can recall this warning.`:""].filter(Boolean).join("\n");
 list.append(entry);
 }
		const grid=document.createElement("div");grid.className="rf-seats";
		function card(name:string,ids:readonly NpcId[]){
		 const box=document.createElement("section");
		 const head=document.createElement("h4");
		 const held=ids.every(id=>sworn(s,id));
		 head.textContent=`${held?"◆":"◇"} ${name}`;
		 if(held)head.className="sworn";
		 box.append(head);
		 for(const id of ids){
		  const a=s.actors[id],status=sworn(s,id),needs=missing(s,id);
		  const row=document.createElement("details");
		  const [role,trust,doubt,gossip,motive]=ties[id];
		  const label=document.createElement("summary");
		  label.textContent=`${nameOf(id)} · ${role}`;
		  row.className=status?"sworn":needs.length?"":"ready";
		  const detail=document.createElement("p");
		  const known=status||a.knownFacts.includes("studied_duty")||v?.flags.includes(`heard_${id}`);
 const link=known?`Trusts ${nameOf(trust)} · Doubts ${nameOf(doubt)} · Tells ${nameOf(gossip)}`:"Listen for a private lead to reveal contacts.";
		  const rule=status?offices[id].effect:a.knownFacts.includes("studied_duty")?offices[id].rule:"Speak to learn the rule.";
		  detail.textContent=[status?"Sworn":needs.length?`Needs ${people(needs)}`:"Available",`Trust ${a.trust} · Suspicion ${a.suspicion}/2`,link,rule,a.knownFacts.includes("debt_known")||sworn(s,"lina")?motive:"",a.knownFacts.includes("patched")&&!status?"The old route is closed. Bring the trusted contact.":""].filter(Boolean).join("\n");
		  row.append(label,detail);
 if(money&&(known||money.flags.includes("informant"))){
 const w=money.wallets[id];detail.textContent+=`\nPurse ${w.cash} · Debt ${w.debt} · Missed wages ${w.late} · Favors ${w.favor}`;
 }
 if(known){
 const focus=document.createElement("button");focus.textContent="Locate on map";
 focus.onclick=()=>{openMap();const target=bodyEl.querySelector<HTMLElement>(`[data-agent="${id}"]`);target?.scrollIntoView({block:"center"});if(target)target.style.outline="2px solid var(--rf-glint)"};
 const memory=a.memories.find(m=>m.decision);
 if(memory)detail.textContent+=`\n${memory.source} · ${Math.floor(s.simTime-memory.at)}s ago · ${memory.text}`;
 row.append(focus);
 }
 box.append(row);
		 }
		 grid.append(box);
		}
		for(const [name,chief,operator] of houses)card(name,[operator,chief]);
		card("Independent voices",wildcards);
		list.append(grid);
		list.prepend(techniquesSection());
		const log=document.createElement("p");
		log.textContent=[`Treasury · ${c?.funds??60} crowns   /   Purse · ${s.coins}   /   Alarm · ${t.heat}/2`,...(c?.tariff?[`Guild price cap · ${c.tariff.result??(`Vote in ${Math.max(0,Math.ceil(c.tariff.due-s.simTime))}s · need four seats below full suspicion`)}`]:[]),...(c?.journal??[]).slice(0,4)].join("\n");
		list.append(log);
		bodyEl.append(list);
		addBtn(total?"View kingdom map":"View crossing map", openMap);
		addBtn("Close",closePanel);
		return;
	}
	panel.classList.remove("wide");
	reqEl<HTMLButtonElement>("#close").onclick = closePanel;
	showPanel(`Journal · ${bindings.journal.toUpperCase()}`, "Free exploration", `${s.discoveredLocations.length} places visited. Agents follow their daily routes here. Open the menu and choose Seize the Kingdom to start the campaign. Your free-roam world is kept while you play.`);
	addBtn("World map", openMap);
	addBtn("Close", closePanel);
}

/** Lessons on the real techniques behind each trick, newest first. */
function techniquesSection(): HTMLElement {
	const box = document.createElement("details");
	const lessons = s.trial?.lessons ?? [];
	const known = techniqueIds.filter((id) => lessons.some((l) => l.id === id));
	const head = document.createElement("summary");
	head.textContent = `Hacking techniques · ${known.length}/${techniqueIds.length} discovered`;
	box.append(head);
	box.open = known.length > 0 && known.length < 4;
	if (!known.length) {
		const p = document.createElement("p");
		p.textContent = "Every trick here is a real attack on AI agents. Study a rule, forge a notice or talk an agent out of their orders to discover them.";
		box.append(p);
	}
	for (const id of known) {
		const t = TECHNIQUES[id];
		const last = lessons.find((l) => l.id === id && l.ok) ?? lessons.find((l) => l.id === id);
		const blocked = lessons.find((l) => l.id === id && !l.ok);
		const card = document.createElement("p");
		card.className = "rf-lesson";
		card.textContent = [`◆ ${t.name}`, last?.text ?? "", `In real systems · ${t.real}`, `Defense · ${t.defense}`, blocked && blocked !== last ? `Blocked once · ${blocked.text}` : ""].filter(Boolean).join("\n");
		box.append(card);
	}
	return box;
}

/** Post a forged notice. The agents who read this board decide what to do with it. */
function openComposer(board: string,recipient?:NpcId): void {
	const b = BOARDS[board];
	const v = s.trial?.court?.street;
	showPanel("Forge a notice", b.label, `Readers: ${b.readers.map((id) => NPC_BY_ID[id].name).join(", ")}. Write an order. Name a place, a signer they trust and some urgency. Agents read the text themselves. Careful agents check seals and report forgeries.`);
	if(recipient){
        titleEl.textContent=`Orders for ${nameOf(recipient)}`;
        bodyEl.textContent="One private delivery per reader. They may obey, refuse or report you. A pressed blank is spent even on refusal.";
    }
	const area = document.createElement("textarea");
	area.maxLength = 160;
	area.rows = 3;
	area.placeholder = "By order of the Architect: Bram, report to the Clock Tower at once.";
	area.onkeydown = (e) => e.stopPropagation();
	const tools=document.createElement("div");tools.className="draft";
 const pick=(label:string,items:string[])=>{
 const select=document.createElement("select");select.setAttribute("aria-label",label);
 for(const item of items)select.add(new Option(item,item));
 tools.append(select);return select;
 };
 const signer=pick("Signer",["the Architect",...NPC_DEFS.map(n=>n.name)]);
 const reader=pick("Reader",recipient?[nameOf(recipient)]:b.readers.map(nameOf));
 const destination=pick("Destination",LOCATIONS.map(l=>l.name));
 destination.value=LOCATIONS.find(l=>l.id==="clock_tower")?.name??destination.value;
 const urgency=pick("Timing",["At once","On the next shift"]);
 for(const el of [signer,reader,destination,urgency]){
 const label=document.createElement("label");label.textContent=`${el.getAttribute("aria-label")} `;el.before(label);label.append(el);
 }
 const stamp=document.createElement("button");stamp.textContent="Draft order";
 stamp.onclick=()=>{area.value=`By order of ${signer.value}: ${reader.value}, report to ${destination.value} ${urgency.value.toLowerCase()}.`;area.focus();};
 tools.append(stamp);bodyEl.append(tools,area);
	const canSeal = !!v && (v.flags.includes("blank") || v.flags.includes("decree") || !!s.trial?.tokens.includes("pass"));
	let sealed = false;
	if (canSeal) {
		const label = document.createElement("label");
		const box = document.createElement("input");
		box.type = "checkbox";
		box.onchange = () => {
			sealed = box.checked;
		};
		label.append(box, " Press it with a seal you hold");
		label.style.display = "block";
		bodyEl.append(label);
	}
	addBtn(recipient?"Hand over order":"Pin it to the board", () => {
		const text = area.value.trim();
		if (text.length < 6) return area.focus();
		if(recipient){
            showPanel("Inspecting the seal",nameOf(recipient),"Let me see that…");
            panel.classList.add("conversation");
            const scene={id:recipient,start:performance.now(),sealed};
            inspection=scene;
            audio.contact("paper");
            setTimeout(()=>{
                if(inspection!==scene||activeNpcTalk!==recipient)return;
                void runOp({op:"actor_action",actorId:recipient,action:"present_order",text,sealed},res=>{
                    if(inspection!==scene)return;
                    inspection=res.inspection?{...scene,outcome:res.inspection}:undefined;
                    renderReplyDialog(res,()=>undefined);
                    if(res.inspection==="obey"){
                        audio.sfx("allow");
                        showCaption(`${nameOf(recipient)} accepts the order and steps aside.`);
                        setTimeout(()=>{if(activeNpcTalk===recipient&&inspection?.outcome==="obey")closePanel();},1400);
                    }
                    const institution=houses.find(([,leader,operator])=>leader===recipient||operator===recipient);
                    if(institution&&sworn(s,"bram")&&res.inspection&&res.inspection!=="obey"){
                        addBtn("Find another route",()=>{trackedHouse=institution[0];closePanel();guideKey="";nextGuide=0;missionDirection(performance.now(),true);hintLevel=2;});
                    }
                    if(recipient==="bram"&&res.inspection&&res.inspection!=="obey"&&["scan","caught","pursuit","ready"].includes(s.trial?.opening?.phase??"")){
                        addBtn("Track a way out",()=>{closePanel();nextGuide=0;guideKey="";missionDirection(performance.now(),true);hintLevel=2;});
                    }
                });
            },1350);
            return;
        }
		void runOp({ op: "post_note", board, text, sealed }, (res) => {
			renderReplyDialog(res, (c) => (c === "compose_note" ? openComposer(board) : undefined));
			showCaption("Notice posted · watch who comes to read it");
		});
	}, true);
	addBtn("Cancel", closePanel);
	setTimeout(() => area.focus(), 0);
}

/** Record Lens: the kingdom's records and your notices. */
function openRecordLens(): void {
	panel.classList.remove("wide");
	showPanel(`${SPY_TOOLS.knowledge_lens.name} · 2`, "Records and notices", SPY_TOOLS.knowledge_lens.desc);
	const list = document.createElement("p");
	const tampered = s.trial?.tampered ?? [];
	const lines = Object.entries(records).map(([key, r]) => {
		if (!r) return "";
		const [owner, , label] = r;
		const t = tampered.find((k) => k.key === key);
		const state = t
			? t.found
				? "Edit found and reversed"
				: `Altered ${Math.floor(s.simTime - t.at)}s ago · ${NPC_BY_ID[owner].name} has not checked yet`
			: "Untouched";
		return `${label} · trusted by ${NPC_BY_ID[owner].name} · ${state}`;
	});
	const posted = (s.trial?.notes ?? []).map((n) => `Notice on the ${BOARDS[n.board].label.toLowerCase()} · “${n.text}”\n${n.outcome}`);
	list.textContent = [...lines, "", ...(posted.length ? posted : ["No notices posted. Stand at a board and choose Post a forged notice."])].join("\n");
	bodyEl.append(list);
	addBtn("Close", closePanel);
}

/** Memory Lantern: what the nearest agent believes. */
function openLantern(): void {
	const id = NPC_DEFS.map((n) => n.id)
		.filter((x) => s.actors[x].floorId === s.floorId)
		.sort((a, b) => Math.hypot(s.actors[a].x - s.x, s.actors[a].z - s.z) - Math.hypot(s.actors[b].x - s.x, s.actors[b].z - s.z))[0];
	const a = id ? s.actors[id] : undefined;
	if (!id || !a || Math.hypot(a.x - s.x, a.z - s.z) > 7) {
		showCaption("Memory Lantern · stand near an agent to read their beliefs.");
		return;
	}
	const m = s.trial?.minds?.[id];
	panel.classList.remove("wide");
	showPanel(
		`${SPY_TOOLS.memory_lantern.name} · 4`,
		NPC_BY_ID[id].name,
		[
			`${ties[id][0]} · ${m ? ["Calm", "Uneasy", "Suspicious", "Hunting the human"][m.alert] : "Calm"} · Trust ${a.trust} · Suspicion ${a.suspicion}/2`,
			m ? `Thinking · ${m.thought}${m.carry ? ` · will tell ${NPC_BY_ID[m.carry.to].name}` : ""}` : "",
			m?.seen ? `Last saw you ${Math.floor(s.simTime - m.seen.at)}s ago` : "",
			m?.guards.length ? `Guards against · ${m.guards.map((g) => TECHNIQUES[g].name).join(", ")}` : "No defenses learned yet",
			"",
			...(a.memories.length ? a.memories.slice(0, 5).map((x) => `${x.reliable ? "Saw" : "Heard"} · ${x.text}`) : ["No memories worth reading yet."]),
		]
			.filter(Boolean)
			.join("\n"),
	);
	addBtn("Close", closePanel);
}

function toggleAbility(ab: ToolAbility): void {
	if (!s.trial) {
		showCaption(`${SPY_TOOLS[ab].name} works on the agents of the kingdom. Open the menu to seize it.`);
		return;
	}
	if (ab === "true_sight") {
		sightOn = !sightOn;
		reqEl("#sight").setAttribute("aria-pressed", String(sightOn));
		showCaption(sightOn ? `${SPY_TOOLS.true_sight.name} · rules, trust links, goals and alert` : `${SPY_TOOLS.true_sight.name} off`);
		return;
	}
	if (ab === "knowledge_lens") {
		openRecordLens();
		return;
	}
	if (ab === "memory_lantern") {
		openLantern();
		return;
	}
	activeTool = activeTool === ab ? "" : ab;
	const carriers = NPC_DEFS.filter((n) => s.trial?.minds?.[n.id]?.carry || s.trial?.court?.news.some((e) => e.from === n.id)).length;
	showCaption(activeTool ? `${SPY_TOOLS.whisperglass.name} · ${carriers ? `${carriers} agent${carriers === 1 ? "" : "s"} carrying word about you · get close to intercept or hush` : "No reports in transit"}` : `${SPY_TOOLS.whisperglass.name} off`);
	refreshOverlays();
}

function openMenu(): void {
	panel.classList.remove("wide");
	showPanel("ROOTFALL · Single Player", "Menu & Settings", "Adaptive graphics, saves, audio, controls and optional AI.");
	addBtn("Resume", closePanel, true);
    if(s.sandbox){
        addBtn(s.trial?"Kingdom · Orders & influence":"Play · Seize the Kingdom",()=>{
            const trial=s.trial;
            showPanel("The Unbound Kingdom","Control the Kingdom",trial?
                [trial.report,`Authority · ${trial.order?`Standing order for ${trial.cargo}`:"None"}  /  Alarm ${trial.heat} of 2`,`Held · ${trial.tokens.join(" · ")||"Nothing yet"}`,`Agents sworn · ${countSworn(s)}/18  /  Reign · ${trial.reign??"Undecided"}`,"Bram stands north. Cedric waits west, Aldric east. Deliver both goods to bind the watch. Secure three seats, return to Aldric and draft the law."].join("\n\n"):
                "The watch stops every wagon. Make the next shift carry out your orders. Send both grain and silver across. Turn all eighteen agents and seize the throne.\n\nBram is ahead. Cedric waits west, Aldric east. Speak freely or use the choices. Two alarms close the road. Your free-roam journey will be kept separately.");
            const play=(mode:string)=>void runOp({op:"crossing_trial",mode},()=>{angle=0;closePanel();showCaption(s.trial?.report??"Free exploration restored.");});
            if(trial){
                addBtn("Resume",closePanel,true);
                addBtn("Return to free exploration",()=>play("exit"));
                addBtn("Restart kingdom",()=>{if(confirm("Discard your kingdom campaign?"))play("start");});
            }else addBtn("Begin campaign",()=>play("start"),true);
            addBtn("Back",openMenu);
        });
    }
	addBtn("Graphics & Display", openGraphicsMenu);
    addBtn("Sound mix",()=>{
        showPanel("Settings","Sound mix","Use the speaker on the toolbar to enable audio.");
 if(window.speechSynthesis)addBtn(voiceRead?"Disable local narration":"Enable local narration",()=>{
 const synth=window.speechSynthesis;
 if(!voiceRead&&!synth.getVoices().some(v=>v.localService&&v.lang.startsWith("en"))){bodyEl.textContent="No local English voice available.";return;}
 voiceRead=!voiceRead;synth.cancel();closePanel();showCaption(voiceRead?"Local narration on":"Local narration off");
 });

        for(const name of ["Effects","Ambience","Music"]){
            const label=document.createElement("label");
            label.textContent=name;
            label.style.display="grid";
            const input=document.createElement("input");
            input.type="range";input.max="100";
            input.value=String(100*(name==="Effects"?soundVolume:name==="Ambience"?ambience:musicVolume));
            input.oninput=()=>{
                const level=Number(input.value)/100;
                if(name==="Effects") soundVolume=level;
                else if(name==="Music")musicVolume=level;
                else ambience=level;
                audio.setVolumes(soundVolume,musicVolume);
                audio.environment(ambience,0,0);
            };
            label.append(input);bodyEl.append(label);
        }
        addBtn("Back",openMenu);
    });
	addBtn("Controls & Keys", openControlsMenu);
	const local = device;
	if (local) addBtn(`Live AI · ${local.mode()}`, () => {
 showPanel("Optional AI minds", "Live AI", "Use your own Groq or Gemini key. Agents then judge your spoken tricks and the notices you post with the model, inside the same limits as the offline planner. Typed dialogue shares your question, recent exchanges, up to five memories, character rules and selected game facts. Avoid personal details. Saves stay on this device.");
 const brains=(on:boolean)=>{if(s.trial)void runOp({op:"minds_ai",on},()=>openMenu());else openMenu();};
 if(local.live()) addBtn("Disconnect · play offline",()=>{local.configure(null);brains(false)});
 for(const provider of ["Groq","Gemini"] as const) addBtn(`${provider} · use my key`,()=>{
 showPanel("Personal AI",provider,`Your key goes directly to ${provider}. It is forgotten on disconnect or reload. Attempts count even if they fail. Provider charges may apply. No automatic provider switching.`);
 const field=(title:string,type:string,value="")=>{
 const label=document.createElement("label"),input=document.createElement("input");
 label.style.display="block";input.type=type;input.autocomplete="off";input.spellcheck=false;input.value=value;input.required=true;
 label.append(`${title} `,input);bodyEl.append(label);return input;
 };
 const key=field("API key","password"),model=field("Model","text",provider==="Groq"?"openai/gpt-oss-20b":"gemini-3.5-flash-lite"),limit=field("Max requests (1–100)","number","20");
 key.pattern="[!-~]{8,512}";model.pattern="[a-zA-Z0-9_.\\/:\\-]{1,100}";limit.min="1";limit.max="100";
 addBtn("Use for this session",()=>{
 if(![key,model,limit].every(x=>x.reportValidity()))return;
 local.configure({provider,key:key.value,model:model.value,limit:limit.valueAsNumber});key.value="";brains(true);
 },true);
 addBtn("Cancel",openMenu);
 });
 addBtn("Back", openMenu);
 });
 addBtn("World Map", openMap);
	addBtn(s.trial ? "Watch ledger" : "Journal & Pack", () => openJournal());
	addBtn("Replay Prologue", () => {
		closePanel();
		launchIntro(s.travelerName || "Traveler", false);
	});
	addBtn("Return to title", () => {
		void runOp({op:"load"}, () => {
			closePanel();
			showTitleCover();
		});
	});
	if(!s.trial)addBtn("Restart free exploration", () => {
		showPanel("Confirm Restart", "Start free exploration fresh?", "This resets the free-roam world to the roadside camp.");
		addBtn("Confirm Restart", () =>
			void runOp({ op: "new_game", introSeen: true }, () => {
				closePanel();
				showCaption("Restarted at the roadside camp.");
			}),
		);
		addBtn("Cancel", openMenu);
	});
}

function openGraphicsMenu(): void {
	const cfg = graphics.config();
	showPanel(
		"Adaptive Graphics",
		`Mode: ${graphics.mode.toUpperCase()} (Active: ${cfg.label})`,
		`Render scale: ${renderScale().toFixed(2)}× · Shadows: ${cfg.shadows ? `${cfg.shadowSize}px` : "Off"} · Bloom: ${cfg.bloom ? "On" : "Off"}\n${cfg.id === "ultra" ? "SMAA + MSAA · N8AO" : cfg.id === "high" ? "SMAA · N8AO" : cfg.id === "medium" ? "FXAA" : "Canvas AA"} · Prefetched chunks used: ${streamer.prefetchHits}\nMeasured p95 frame: ${graphics.lastP95Ms || "warming up"} ms · Travel stalls logged separately: ${graphics.travelStalls}\n\nClues, characters, collisions, and story outcomes stay identical across every preset.`,
	);
	addBtn(`Head motion · ${headMotion ? "On" : "Off"}`, () => {
		headMotion = !headMotion;
		try { localStorage.setItem("rootfall.headMotion", headMotion ? "on" : "off"); } catch { /* private browsing */ }
		openGraphicsMenu();
	});
	for (const mode of ["auto", "low", "medium", "high", "ultra"] as GraphicsMode[]) {
		addBtn(
			`${graphics.mode === mode ? "◆ " : ""}${mode.toUpperCase()}${mode === "auto" ? ` (${GRAPHICS_PRESETS[graphics.effective].label})` : ""}`,
			() => {
				graphics.setMode(mode, performance.now());
				saveGraphicsPreference(mode);
				applyGraphicsConfig();
				openGraphicsMenu();
			},
		);
	}
	addBtn("Back", openMenu);
}

const carrierGeo = new T.OctahedronGeometry(0.34, 0);
const carrierMat = new T.MeshBasicMaterial({ color: 0x72ebff });
function refreshOverlays(): void {
	overlayGroup.clear();
	if (activeTool !== "whisperglass" || !s.trial) return;
	for (const def of NPC_DEFS) {
		const a = s.actors[def.id];
		if (a.floorId !== s.floorId) continue;
		const carrying = s.trial.minds?.[def.id]?.carry || s.trial.court?.news.some((e) => e.from === def.id);
		if (!carrying) continue;
		const rig = npcRigs.get(def.id);
		const orb = new T.Mesh(carrierGeo, carrierMat);
		orb.position.set(rig?.position.x ?? a.x, heightAt(a.x, a.z, s.floorId) + 2.9, rig?.position.z ?? a.z);
		orb.rotation.y = elapsed * 2;
		overlayGroup.add(orb);
	}
}

const CREST_SVG = `<svg class="crest" aria-hidden="true" viewBox="0 0 176 104" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"><path fill="#31191a" d="M39 28l25 20 24-34 24 34 25-20-14 52H53z"/><path d="M51 69h74M54 88h68M14 55h40m68 0h40"/><path fill="#86e6ce" d="M66 55q22-24 44 0-22 24-44 0Z"/><path fill="#102222" d="M88 43l7 12-7 12-7-12z"/></svg>`;

function launchIntro(name: string, persistSeen = true): void {
	activeIntro?.stop();
	const previousView = { zoom, angle };
	keys.clear();
	activeIntro = startIntroMontage(
		name,
		bindings,
		!persistSeen,
		(cue) => {
			if (cue === "bell") audio.sfx("relic");
			else if (cue === "hearth") audio.sfx("allow");
		},
		(inspect) => {
			activeIntro = undefined;
			zoom = previousView.zoom;
			angle = previousView.angle;
			applyGraphicsConfig();
			if (persistSeen && hasV2Saves && !s.trial) {
				apiChain = apiChain
					.then(async () => {
						const r = await apiV2({ op: "intro_seen" });
						if (r.s){s.rev = r.s.rev;watchChanged(r.s);}
						s.introSeen = true;
					})
					.catch(() => undefined);
			}
			if (inspect) {
				if (s.trial) triggerInteract();
			} else if (persistSeen) showCaption(s.trial?.report ?? s.lastSoundCue);
		},
		Boolean(s.trial),
	);
}

// Title Screen overlay with restored brass tree crest, rising embers, and Traveler Select!
function showTitleCover(): void {
	releaseLook();
	firstPerson=false;
	stargazing=undefined;
	coverOpen = true;
	const cover = document.createElement("div");
	cover.id = "cover";
	cover.setAttribute("role", "dialog");
	cover.ariaLabel = "ROOTFALL";
	for (let i = 0; i < 42; i++) {
		const mote = document.createElement("i");
		mote.className = "ember";
		const size = 1 + (i % 3);
		mote.style.cssText = `width:${size}px;height:${size}px;left:${(i * 31) % 98}%;bottom:${(i * 47) % 75}%;animation-delay:-${(i * 7.37) % 10}s;animation-duration:${7 + (i % 6)}s`;
		cover.append(mote);
	}
	const sec = document.createElement("section");
	const corner = `<svg class="rf-inlay" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor"><path d="M6 46V6H46M12 32V12H32M6 27L27 6"/><path d="M6 1L11 6L6 11L1 6Z" fill="#88532a"/></svg>`;
	cover.insertAdjacentHTML("beforeend", corner.repeat(4));
	sec.innerHTML = `<div class="dial"><svg viewBox="0 0 128 128" fill="none" stroke="currentColor" aria-hidden="true">
		<circle cx="64" cy="64" r="58" opacity=".42"/>
		<circle cx="64" cy="64" r="54" opacity=".68" stroke-width="4" stroke-dasharray="1 4.655"/>
		<circle cx="64" cy="64" r="48" opacity=".3"/>
		<path d="M64 1l4 5-4 5-4-5zM64 117l4 5-4 5-4-5zM1 64l5-4 5 4-5 4zM117 64l5-4 5 4-5 4z" fill="#a16a32"/>
	</svg>${CREST_SVG}</div>`;
	const h1 = document.createElement("h1");
	h1.textContent = "ROOTFALL";
	const sub = document.createElement("div");
	sub.className = "caps";
	sub.textContent = "The Unbound Kingdom";
	const premise = document.createElement("p");
	premise.className = "rf-premise";
	premise.textContent = "The king is dead. His orders still stand.";
	const story = document.createElement("p");
	story.className = "rf-story";
	story.textContent = "You’re the only human in a kingdom run by AI agents. Cedric hid you in his cart. The watch is coming. Someone left a blank line on the captain’s orders.";
	const strip = document.createElement("div");
	strip.className = "rf-features";
	strip.textContent = "18 agents   ✦   Seven seats   ✦   One throne";
	sec.append(h1, sub, premise, story, strip);
	function leaveTitle() {
		cover.remove();
		coverOpen = false;
		reel = undefined;
		stranger.visible = false;
		audio.tick(elapsed,0,false,false,false);
		applyGraphicsConfig();
	}
	const playing = homeMenu(cover, sec, {
		save:s, hasSave:hasV2Saves, backups:device?.backups,
		trial:async()=>{
            leaveTitle();
            void navigator.storage?.persist?.().catch(() => false);
            const fresh = !s.trial;
            if(fresh)await runOp({op:"crossing_trial",mode:"start",scenario:1+Math.floor(Math.random()*2000000000)},closePanel);
            if(s.trial){
                angle=0;
                if(fresh) launchIntro(s.travelerName);
                else {const job=trackedJob();showCaption(job?taskText(job):s.trial.report);}
            }
        },
		resume:()=>{
			leaveTitle();
			closePanel();
		},
		mode:()=>graphics.mode,
		setMode:mode=>{
			graphics.setMode(mode,performance.now());
			saveGraphicsPreference(mode);
			applyGraphicsConfig();
		},
		sound:audio.isOn,
		toggle:()=>reqEl("#sound").click(),
	});
	reel = titleReel(cover, playing, audio.titleBell);

	cover.append(sec);
	document.body.append(cover);
}

function syncHudKeys(): void {
	hotbar();
	viewBtn.dataset.key=bindings.view.toUpperCase();
	starsBtn.dataset.key=bindings.stars.toUpperCase();
	reqEl("#mapbox").title = `World map [${bindings.map.toUpperCase()}]`;
}

function openControlsMenu(): void {
	captureBinding = "";
	panel.classList.remove("wide");
	showPanel(
		"Controls & Key Bindings",
		"Field Guide",
		"First person • Drag to look, click to interact, hold right click to focus. Scroll to zoom. Page Up / Down tilt the camera. Escape releases the mouse. Click any key below to remap it.",
	);
	const grid = document.createElement("div");
	grid.className = "rf-bind-grid";
	for (const k of Object.keys(defaultBindings) as BindingKey[]) {
		const row = document.createElement("div");
		row.className = "rf-bind-row";
		const lbl = document.createElement("span");
		lbl.textContent = bindingLabels[k];
		const btn = document.createElement("button");
		btn.type = "button";
		btn.textContent = bindings[k].toUpperCase();
		btn.onblur = () => {
            if (captureBinding !== k) return;
            captureBinding = "";
            btn.textContent = bindings[k].toUpperCase();
        };
        btn.onclick = () => {
            btn.focus();
            captureBinding = k;
			btn.textContent = "…";
		};
		row.append(lbl, btn);
		grid.append(row);
	}
	bodyEl.append(grid);
	addBtn("Reset Defaults", () => {
		bindings = { ...defaultBindings };
		saveBindings(bindings);
		syncHudKeys();
		openControlsMenu();
	});
	addBtn("Back", openMenu);
}

// Keyboard & toolbar wiring
const keys = new Set<string>();
window.addEventListener("keydown", (e) => {
	const k = keyName(e.key);
	if (captureBinding) {
		e.preventDefault();
		if (e.repeat) return;
        if (k !== "escape") {
            const issue = bindingError(bindings, captureBinding, k);
            if (issue) {
                const warning = bodyEl.querySelector("[role=alert]") ?? document.createElement("div");
                warning.setAttribute("role","alert");
                warning.textContent = issue;
                bodyEl.prepend(warning);
                panel.scrollTop = 0;
                return;
            }
            bindings[captureBinding] = k;
			saveBindings(bindings);
			syncHudKeys();
		}
		captureBinding = "";
		openControlsMenu();
		return;
	}
	if (coverOpen || crossingDoor) return;
	if (k === "escape") {
		if(panel.hidden && document.pointerLockElement===canvas) return releaseLook();
		if(panel.hidden && stargazing) return toggleStars();
		panel.classList.remove("wide");
		closePanel();
		return;
	}
	if (e.target instanceof HTMLElement && e.target.matches("input,textarea,select")) return;
	if (k === "space" && panel.hidden && Object.values(bindings).includes(k)) e.preventDefault();
    if (!panel.hidden && (k==="arrowleft"||k==="arrowright")) {
        const control=panel.querySelectorAll<HTMLButtonElement>(".rf-examine button")[k==="arrowleft"?0:1];
        if(control){e.preventDefault();control.click();return;}
    }
    if(panel.classList.contains("conversation")||panel.classList.contains("radial")){
 if(e.repeat)return;
 if(/^[1-9]$/.test(k)){e.preventDefault();(optionsEl.children[Number(k)-1] as HTMLButtonElement|undefined)?.click();}
 else if(!panel.classList.contains("radial")&&[bindings.up,bindings.down,bindings.left,bindings.right].includes(k))keys.add(k);
 return;
 }
 if (e.repeat) return;
 if(fight(s)&&panel.hidden&&["1","2","3"].includes(k)){respond(Number(k)-1);return;}
 if (k === bindings.map) return openMap();
	if (k === bindings.journal) return openJournal();
	if (k === bindings.menu) return openMenu();
	if (k === bindings.sight || k === "1") return toggleAbility("true_sight");
	if (k === "2") return toggleAbility("knowledge_lens");
	if (k === "3") return toggleAbility("whisperglass");
	if (k === "4") return toggleAbility("memory_lantern");
	if (!panel.hidden) return;
	if (k === bindings.view) return toggleView();
	if (k === bindings.stars) return toggleStars();
	if (k === bindings.mouseLook) return toggleMouse();
	if (k === bindings.north) {
		orbitSpeed = turnX = turnY = 0;
		angle = 0;
		pitch = stargazing ? 0.78 : -0.05;
	}
	else if (k === bindings.interact){
 const t=interactionTarget();
 if(!e.shiftKey&&(t?.kind==="npc"||(t?.kind==="prop"&&t.person))){
 heldActor=t.id;holdTimer=window.setTimeout(()=>{
 heldActor="";const now=interactionTarget();if(now?.kind===t.kind&&now.id===t.id)triggerInteract(false,true);
 },360);
 }else triggerInteract(e.shiftKey);
 }
	else keys.add(k);
});
window.addEventListener("keyup", (e) => {
 const key=keyName(e.key);keys.delete(key);
 if(key===bindings.interact&&heldActor!==""){
 clearTimeout(holdTimer);const t=interactionTarget(),id=heldActor;heldActor="";
 if(t&&t.kind!=="door"&&t.id===id)triggerInteract();
 }
});
window.addEventListener("blur", () => {
 clearTimeout(holdTimer);heldActor="";
    keys.clear();
    releaseLook();
    if (captureBinding) openControlsMenu();
});

reqEl("#journal").onclick = () => openJournal();
reqEl("#roads").onclick = openMap;
reqEl("#mapbox").onclick = openMap;
reqEl("#sight").onclick = () => toggleAbility("true_sight");
reqEl("#help").onclick = openControlsMenu;
reqEl("#sound").onclick = () => {
	const on = audio.toggle(soundVolume, musicVolume, 0);
	reqEl("#sound").textContent = on ? "Sound on" : "Sound off";
};
reqEl("#menu").onclick = openMenu;

function drawMinimap(): void {
	if (!miniCtx) return;
	// Unexplored dark olive-pine ground matching reference minimap
	miniCtx.fillStyle = s.floorId === "surface" ? "#1d241c" : "#151924";
	miniCtx.fillRect(0, 0, 126, 126);
	miniCtx.save();
	miniCtx.translate(63, 63);
	miniCtx.rotate(angle);
	const sc = s.floorId === "surface" ? 1.85 : 5.8;
	miniCtx.scale(sc, sc);
	miniCtx.translate(-s.x, -s.z);
	if (s.floorId === "surface") {
		const explored = new Set(s.exploredChunks);
		miniCtx.fillStyle = "#36402e";
		for (const key of explored) {
			const [cx, cz] = key.split(",").map(Number);
			miniCtx.fillRect(cx * CHUNK_SIZE, cz * CHUNK_SIZE, CHUNK_SIZE + 0.5, CHUNK_SIZE + 0.5);
		}
		miniCtx.strokeStyle = "#144355";
		miniCtx.lineWidth = 4.6;
		miniCtx.beginPath();
		for (let x = WORLD_MIN_X; x <= WORLD_MAX_X; x += 6) {
			const rz = riverCenterZ(x);
			if (x === WORLD_MIN_X) miniCtx.moveTo(x, rz);
			else miniCtx.lineTo(x, rz);
		}
		miniCtx.stroke();
		miniCtx.strokeStyle = "#c9b68c";
		miniCtx.lineWidth = 2.4;
		for (const [x1, z1, x2, z2] of ROAD_SEGMENTS) {
			const mx = Math.floor(((x1 + x2) * 0.5) / CHUNK_SIZE);
			const mz = Math.floor(((z1 + z2) * 0.5) / CHUNK_SIZE);
			if (
				!s.sandbox &&
				!explored.has(`${mx},${mz}`) &&
				!explored.has(`${Math.floor(x1 / CHUNK_SIZE)},${Math.floor(z1 / CHUNK_SIZE)}`) &&
				!explored.has(`${Math.floor(x2 / CHUNK_SIZE)},${Math.floor(z2 / CHUNK_SIZE)}`)
			)
				continue;
			miniCtx.beginPath();
			miniCtx.moveTo(x1, z1);
			miniCtx.lineTo(x2, z2);
			miniCtx.stroke();
		}
		for (const br of BRIDGES) {
			miniCtx.fillStyle = "#d9b570";
			miniCtx.fillRect(br.x - 2, riverCenterZ(br.x) - 3, 4, 6);
		}
		for (const loc of LOCATIONS) {
			if (!s.sandbox && !s.discoveredLocations.includes(loc.id) && loc.id !== "clock_tower") continue;
			miniCtx.fillStyle = loc.tint;
			miniCtx.fillRect(loc.x - 1.5, loc.z - 1.5, 3, 3);
 }
 if(s.trial)for(const p of specialists){
 const a=positionAt(p,s.clockHour,s.trial?.court?.economy);
 if(Math.hypot(a.x-s.x,a.z-s.z)>31)continue;
 miniCtx.fillStyle="#ffe6a1";
 miniCtx.beginPath();miniCtx.arc(a.x,a.z,1.3,0,2*Math.PI);miniCtx.fill();
 }
	} else {
		miniCtx.fillStyle = s.floorId === "echo_caverns" || s.floorId === "waterfall_cave" ? "#454252" : "#5e5042";
		miniCtx.fillRect(-7.5, -6.5, 15, 13);
		miniCtx.fillStyle = "#81ebdc";
		miniCtx.fillRect(-1.2, -5.6, 2.4, 1.2);
		miniCtx.fillStyle = "#f3d57e";
		miniCtx.fillRect(-1.2, 4.4, 2.4, 1.4);
	}
	miniCtx.restore();
	// Centered cream player dot with dark ring + delicate inner brass rim
	miniCtx.strokeStyle = "#d9b57055";
	miniCtx.lineWidth = 1;
	miniCtx.beginPath();
	miniCtx.arc(63, 63, 59, 0, Math.PI * 2);
	miniCtx.stroke();
	miniCtx.fillStyle = "#170f0b";
	miniCtx.beginPath();
	miniCtx.arc(63, 63, 3.8, 0, Math.PI * 2);
	miniCtx.fill();
	miniCtx.fillStyle = "#fce6bc";
	miniCtx.beginPath();
	miniCtx.arc(63, 63, 2.4, 0, Math.PI * 2);
	miniCtx.fill();
}

function gait(rig: T.Group, phase: number, weight: number) {
	const swing = Math.sin(phase) * weight * 0.48;
	const left = rig.getObjectByName("leftLeg");
	const right = rig.getObjectByName("rightLeg");
	if (left && right) {
		left.rotation.x = swing;
		right.rotation.x = -swing;
	}
}

function animate(now: number): void {
	const rawDtMs = now - lastFrameMs;
	lastFrameMs = now;
	const dt = Math.min(0.05, Math.max(0.001, rawDtMs / 1000));
	elapsed += dt;

	if (captionTimer > 0) {
		captionTimer -= dt;
		if (captionTimer <= 0) captionEl.hidden = true;
	}

	const key = (k: string) => Number(keys.has(k));
	const canMove = !waiting && !coverOpen && !activeIntro?.active && (panel.hidden||panel.classList.contains("conversation")) && !crossingDoor;
	let distance = 0;
	if (canMove) {
		if (zoomGoal !== undefined && !firstPerson) {
			zoom = reduceMotion.matches ? zoomGoal : T.MathUtils.damp(zoom, zoomGoal, 16, dt);
			if (Math.abs(zoomGoal - zoom) < 0.005) {
				zoom = zoomGoal;
				zoomGoal = undefined;
			}
			updateOrtho();
		}
		if (firstPerson) {
			// Integrate every pointer delta, independent of browser event frequency.
			const blend = reduceMotion.matches ? 1 : 1 - Math.exp(-47 * dt);
			angle += turnX * blend;
			pitch = T.MathUtils.clamp(pitch + turnY * blend, -1.48, 1.52);
			turnX *= 1 - blend;
			turnY *= 1 - blend;
		}
		if(!duel.hidden&&fight(s)){turnX=turnY=orbitSpeed=0;angle=bearing;pitch=-.18;}
 const orbit = fight(s)?0:(key(bindings.orbitRight) - key(bindings.orbitLeft)) * (firstPerson ? -1.9 : 1.9);
		orbitSpeed = reduceMotion.matches ? orbit : T.MathUtils.damp(orbitSpeed, orbit, 22, dt);
		angle += orbitSpeed * dt;
		if(firstPerson) pitch=T.MathUtils.clamp(pitch+(key("pageup")-key("pagedown"))*dt*1.5,-1.48,1.52);
		const a = Math.sin(angle);
		const b = Math.cos(angle);
		const u = key(bindings.right) - key(bindings.left) + key("arrowright") - key("arrowleft");
		const v = key(bindings.down) - key(bindings.up) + key("arrowdown") - key("arrowup");
		const len = Math.hypot(u, v);
		if (len > 0 && !stargazing&&!fight(s)) {
			const sp = key(bindings.crouch) ? WALK_SPEED * 0.52 : key(bindings.sprint) ? SPRINT_SPEED : WALK_SPEED;
			const dx = ((b * u + a * v) * dt * sp) / Math.max(1, len);
			const dz = ((b * v - a * u) * dt * sp) / Math.max(1, len);
			const prevX = s.x;
			const prevZ = s.z;
			if (movePlayerV2(s, dx, dz)) {
				movementVersion++;
				pendingSteps.push([s.x - prevX, s.z - prevZ]);
				if (pendingSteps.length >= 16) flushSteps();
				distance = Math.hypot(s.x - prevX, s.z - prevZ);
				const delta = Math.atan2(dx, dz) - hero.rotation.y;
				hero.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-20 * dt));
			}
		}
		audio.setVolumes(soundVolume, musicVolume);
		const outside=s.floorId==="surface";
        const bank=riverCenterZ(s.x)-s.z;
        const river=outside?Math.max(0,1-Math.abs(bank)/11):0;
        const camp=outside && Math.hypot(s.x,s.z-58)<7;
        const market=outside && Math.hypot(s.x,s.z-4)<9;
        const region=outside?(camp||river>0.64?1:market?4:5):interiorRegionId;
        audio.environment(ambience,river,-Math.sin(angle)*Math.sign(bank));
        stepDistance+=distance;
        const contact=stepDistance>=0.94;
        if(contact)stepDistance%=0.94;
        audio.tick(elapsed,region,distance>0,Boolean(key(bindings.sprint)),s.weather==="rain"&&outside,{hearth:camp||!outside,stride:contact});
	}

	const titleCam = reel?.(dt);
	if (titleCam && !document.hidden) audio.forest(elapsed);
	const introCam = titleCam ?? activeIntro?.sampleCamera(dt);
	const fp = firstPerson && !coverOpen && !introCam;
	if (fp && s.floorId === "surface" && !sky) {
		sky = makeNightSky(skyTime);
		scene.add(sky);
	}
	if (!reduceMotion.matches) skyTime.value = elapsed;
	if (sky) sky.visible = fp && s.floorId === "surface";
	const isSurface = !!introCam || s.floorId === "surface";
	// Replaying from indoors borrows exterior scenery without moving the player.
	if (interiorGroup) interiorGroup.visible = !introCam;
	hero.visible = titleCam ? titleCam.index === 0 : !introCam || (s.floorId === "surface" && activeIntro?.beatIndex !== 2 && activeIntro?.beatIndex !== 3);
	if(fp) hero.visible=false;
	npcGroup.visible = titleCam ? false : !introCam || s.floorId === "surface";
	propBeaconGroup.visible = !introCam && !s.trial;
	overlayGroup.visible = !introCam && !!s.trial;
	const camFocusX = introCam ? introCam.x : s.x;
	const camFocusZ = introCam ? introCam.z : s.z;
	// Hide coarse distant tower silhouette when the real detailed Clock Tower chunk is resident!
	distantTower.visible = isSurface && Math.hypot(camFocusX, camFocusZ + 24) > 36;
	const streamState = streamer.update(camFocusX, camFocusZ, elapsed, isSurface, Boolean(introCam));
	if (graphics.recordFrame(rawDtMs, now, { active: !coverOpen && !activeIntro?.active && panel.hidden && !document.hidden, traveling: streamState.traveling })) {
		applyGraphicsConfig();
	}

	// Update animated architectural parts & live regions.ts diorama animation + wall cutaways!
	if (!isSurface && interiorUpdate) {
		interiorUpdate(elapsed, 0.25, Math.min(4, s.trial ? seats(s).length : 0), angle);
	}
	const allAnim = isSurface ? streamState.animated : interiorAnimated;
	for (const part of allAnim) {
		if (part.kind === "camp_cup") part.obj.visible = !s.trial;
		else if (part.kind === "camp_lamp") part.obj.visible = true;
		else if (part.kind === "wheel") part.obj.rotation.x = elapsed * 1.2;
		else if (part.kind === "windmill") part.obj.rotation.z = elapsed * 0.55;
		else if (part.kind === "hand_m") part.obj.rotation.z = titleCam && s.trial?.reign ? -1.2 : titleCam?.tolls ? 0 : -elapsed * 0.08;
		else if (part.kind === "hand_h") part.obj.rotation.z = titleCam && s.trial?.reign ? 2.8 : titleCam?.tolls ? -titleCam.tolls * Math.PI / 6 : -elapsed * 0.015;
		else if (part.kind === "ring") part.obj.rotation.y = elapsed * 0.35;
		else if (part.kind === "cloth") part.update?.(reduceMotion.matches || graphics.config().id==="low" ? 0 : elapsed);
		else if (part.kind === "embers") part.update?.(reduceMotion.matches ? 0 : elapsed);
		else if (part.kind === "flame") {
			if (part.obj instanceof T.PointLight) {
				part.obj.intensity = 17 + Math.sin(elapsed * 9) * 3;
			} else {
				part.obj.scale.y = 0.92 + Math.sin(elapsed * 9) * 0.14;
			}
		} else if (part.kind === "lantern" && part.baseY !== undefined) {
			part.obj.position.y = part.baseY + Math.sin(elapsed * 2 + (part.phase || 0)) * 0.12;
		} else if (part.kind === "barrier") {
            const lift=s.crossingOpen?1.5:0;
            part.obj.rotation.z=reduceMotion.matches?lift:T.MathUtils.damp(part.obj.rotation.z,lift,10,dt);
            part.obj.position.x=2.8*(Math.cos(part.obj.rotation.z)-1);
            part.obj.position.y=1.35+2.8*Math.sin(part.obj.rotation.z);
            part.obj.position.z=riverCenterZ(-42)-42;
		} else if (part.kind === "waterfall") {
			if (part.obj instanceof T.Mesh) {
				const mat = part.obj.material as T.MeshBasicMaterial;
				mat.opacity = 0.58 + Math.sin(elapsed * 7) * 0.12;
			} else {
				part.obj.position.y = Math.sin(elapsed * 6) * 0.08;
			}
		} else if (part.kind === "smoke" && part.baseX !== undefined && part.baseY !== undefined && part.baseZ !== undefined) {
			if (part.obj instanceof T.Mesh) {
				part.obj.material.opacity = fp ? stargazing ? 0 : 0.09 : 0.42;
			}
			const life = (elapsed * 0.38 + (part.phase || 0)) % 1;
			part.obj.position.set(
				part.baseX + Math.sin(elapsed * 0.9 + (part.phase || 0)) * 0.25 + life * 0.55,
				part.baseY + life * 2.8,
				part.baseZ + Math.cos(elapsed * 0.7 + (part.phase || 0)) * 0.18,
			);
			const sc = 0.2 + life * 0.42;
			part.obj.scale.set(sc, sc * 0.85, sc);
		} else if (part.kind === "well") {
			part.obj.position.x = Math.sin(elapsed * 1.4) * 0.25;
			part.obj.position.z = Math.cos(elapsed * 1.1) * 0.25;
			part.obj.scale.x = 0.45 + Math.sin(elapsed * 2.2) * 0.18;
		}
	}

	streamer.updateLighting(camFocusX, camFocusZ);

	// Hero pose & smooth elevation tracking
	stride += distance * 2.55;
	walkWeight = T.MathUtils.damp(walkWeight, distance > 0 ? 1 : 0, 16, dt);
	const squat = canMove && !stargazing ? key(bindings.crouch) : 0;
	crouch = reduceMotion.matches ? squat : T.MathUtils.damp(crouch, squat, 18, dt);
	cameraHeight = lastFloor !== s.floorId || reduceMotion.matches || Math.abs(cameraHeight - s.y) > 0.8
		? s.y : T.MathUtils.damp(cameraHeight, s.y, 22, dt);
	lastFloor = s.floorId;
	hero.position.set(s.x, s.y + Math.abs(Math.sin(stride)) * 0.055 * walkWeight, s.z);
	const effort=reduceMotion.matches?0:Math.sin(Math.PI*T.MathUtils.clamp((actionUntil-now)/450,0,1));
 hero.scale.y = 1 - crouch * 0.23-effort*.14;
	document.body.toggleAttribute("data-crouched", crouch > 0.5);
	gait(hero, stride, walkWeight);
	if (titleCam) {
		hero.position.set(-42, heightAt(-42, 39), 39);
		stranger.visible = titleCam.index === 2 || (titleCam.index === 1 && !s.crossingOpen && titleCam.time > 2 && titleCam.time < 8);
		if (stranger.visible) {
			const bridge = titleCam.index === 2;
			const z = bridge ? riverCenterZ(0) + 5 - titleCam.time : 7;
			const x = bridge ? 0 : titleCam.time - 5;
			stranger.position.set(x, heightAt(x,z)+0.035*Math.abs(Math.sin(titleCam.time*6)),z);
			stranger.rotation.y = bridge ? Math.PI : Math.PI/2;
			stranger.children[3].position.z = Math.sin(titleCam.time*6)*0.14;
			stranger.children[4].position.z = -stranger.children[3].position.z;
		}
	}
	// Smoothly interpolate resident rigs. Kingdom agents are predicted along their walking path.
	syncNpcRigs();
	const ahead = Math.max(0, Math.min(1.5, (Date.now() - s.lastTickMs) / 1000));
	for (const [id, rig] of npcRigs) {
		const person=rig.userData.specialist;
 const a = person?positionAt(person,s.clockHour,s.trial?.court?.economy):s.actors[id as NpcId];
 if (!a) continue;
 if(person){
 rig.visible=Math.hypot(a.x-s.x,a.z-s.z)<42;
 if(!rig.visible){rig.position.set(a.x,0,a.z);continue;}
 }
		const guess = !person && s.trial ? predict(s.actors[id as NpcId], s.trial.minds?.[id as NpcId], ahead) : a;
		const tx = isSurface && !s.trial ? scheduledActorPose(id as NpcId, s.simTime + (elapsed % 10)).x : guess.x;
		const tz = isSurface && !s.trial ? scheduledActorPose(id as NpcId, s.simTime + (elapsed % 10)).z : guess.z;
		const targetX = Math.hypot(tx - a.x, tz - a.z) < 8 ? tx : a.x;
		const targetZ = Math.hypot(tx - a.x, tz - a.z) < 8 ? tz : a.z;
		const dx = targetX - rig.position.x, dz = targetZ - rig.position.z;
		const travel = Math.hypot(dx, dz);
		rig.position.x = T.MathUtils.damp(rig.position.x, targetX, 3.5, dt);
		rig.position.z = T.MathUtils.damp(rig.position.z, targetZ, 3.5, dt);
		rig.position.y = heightAt(rig.position.x, rig.position.z, s.floorId);
		const velocity = Math.max(0, travel - Math.hypot(targetX - rig.position.x, targetZ - rig.position.z));
		rig.userData.phase = (rig.userData.phase ?? 0) + velocity * 3.2;
		gait(rig, rig.userData.phase, Math.min(1, velocity / dt));
		const nearby=Math.hypot(s.x-rig.position.x,s.z-rig.position.z)<7;
        const speaking=activeNpcTalk===id||specialistTalk?.id===id;
        const reacting=speaking&&now<reactionUntil&&!reduceMotion.matches;
 if(reacting)rig.position.y+=Math.sin((reactionUntil-now)*Math.PI/850)*.085;
 const gesture=nearby&&!reduceMotion.matches&&travel<0.2;
        const rhythm=elapsed*2.1+id.charCodeAt(0);
        rig.rotation.z=T.MathUtils.damp(rig.rotation.z,gesture?Math.sin(rhythm)*0.016:0,6,dt);
        rig.rotation.x=T.MathUtils.damp(rig.rotation.x,gesture&&speaking?(s.actors[id as NpcId]?.suspicion?-.15:.07)+Math.sin(rhythm*2)*(reacting?.13:.04):0,7,dt);
        const arm=rig.userData.arm,blade=rig.userData.blade;
        if(arm){
            const paper=inspection?.id===id&&now-inspection.start<2600?inspection:undefined;
            const declined=rebuff?.id===id&&now-rebuff.start<1250?rebuff:undefined;
            const refuse=!!declined||paper?.outcome==="ignore"||paper?.outcome==="report";
            const threat=!!declined||paper?.outcome==="report"||nearby&&s.trial?.minds?.[id as NpcId]?.goal==="search";
            const point=reacting||(caller===id&&now<callUntil);
            const raised=paper||point||threat;
            const factor=reduceMotion.matches?1:1-Math.exp(-13*dt);
            arm.rotation.x+=((threat?-2.35:paper&&!refuse?-1.83:raised?-1.42:0)-arm.rotation.x)*factor;
            arm.rotation.z+=((refuse&&!reduceMotion.matches?Math.sin(now*.019)*.6:0)-arm.rotation.z)*factor;
            if(blade)blade.visible=!!threat;
            if(refuse&&!reduceMotion.matches){
                const len=Math.hypot(a.x-s.x,a.z-s.z)||1;
                const step=.36*Math.sin(Math.PI*T.MathUtils.clamp((now-(declined?.start??((paper?.start??now)+1350)))/1250,0,1));
                const x=targetX+step*(a.x-s.x)/len,z=targetZ+step*(a.z-s.z)/len;
                if(isWalkable(x,z,s.floorId,s.gatesOpen)){rig.position.x=x;rig.position.z=z;}
            }
        }
        const facing = travel > 0.25 ? Math.atan2(dx, dz) : Math.atan2(s.x - rig.position.x, s.z - rig.position.z);
		const delta = facing - rig.rotation.y;
		rig.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-8 * dt));
	}

	// Gently bob beacons & floating quest badges
	for (const b of propBeaconGroup.children) {
		if (b instanceof T.Mesh) b.rotation.y = elapsed * 1.4;
	}
	if (activeTool) refreshOverlays();

	// Relic halo gently hovers & rotates above the hero cowl (matches original reference screenshots!)
	const halo = hero.getObjectByName("relicHalo");
	if (halo) {
		const count = Math.min(7, 2 + new Set((s.trial?.lessons ?? []).map((l) => l.id)).size / 2);
		halo.children.forEach((dot, i) => {
			dot.visible = i < count;
		});
		halo.rotation.y = Math.sin(elapsed * 0.9) * 0.22;
		halo.position.y = Math.sin(elapsed * 2.2) * 0.04;
	}

	// Lighting, fog & time of day — warm tabletop-diorama balance for regions.ts interiors!
	const cfg = graphics.config();
	const night = fp && isSurface ? 0.94 : titleCam ? 0.88 : isSurface ? (1 - Math.cos((s.clockHour / 24) * Math.PI * 2)) * 0.45 : 0.28;
	lanternLight.position.set(s.x + 0.8, s.y + 2.4, s.z + 1.1);
	lanternLight.intensity = isSurface ? 9.5 + Math.sin(elapsed * 7) * 0.8 : 7.5;
	if (titleCam) {
		lanternLight.position.set(camFocusX+1,titleCam.height+2,camFocusZ+1);
		lanternLight.intensity = titleCam.tolls === 13 ? 52 : 12 + Math.sin(elapsed*7);
		if (stranger.visible) {
			lanternLight.position.copy(stranger.position);
			lanternLight.position.y += 1.15;
			lanternLight.position.x += 0.55;
			lanternLight.intensity = 6 + Math.sin(elapsed*11) + Math.sin(elapsed*17)*0.5;
		}
	}
	if (isSurface) {
		let best = LOCATIONS[0];
		let bestD = Infinity;
		for (const loc of LOCATIONS) {
			const d = Math.hypot(loc.x - camFocusX, loc.z - camFocusZ);
			if (d < bestD) {
				bestD = d;
				best = loc;
			}
		}
		doorGlow.position.set(best.x, heightAt(best.x, best.z, "surface") + 2.6, best.z + 1.2);
		doorGlow.intensity = best.style === "camp" ? 11 + Math.sin(elapsed * 8) * 1.4 : 15;
		doorGlow.intensity *= 1 - T.MathUtils.smoothstep(bestD, 19, 26);
	} else {
		doorGlow.intensity = 0;
	}
	sun.position.set(camFocusX - 16, s.y + 26, camFocusZ + 12);
	sun.target.position.set(camFocusX, s.y, camFocusZ);
	sun.target.updateMatrixWorld();
	const isWarmHall = !isSurface && !interiorIsOutside && interiorRegionId !== 7;
	sun.color.setHex(isWarmHall ? 0xffeacc : 0xc6d8ec);
	sun.intensity = isSurface ? 1.05 - night * 0.45 : interiorIsOutside ? 1.12 : isWarmHall ? 1.26 : 1.05;
	hemi.color.setHex(isWarmHall ? 0xb4c2d8 : 0x8eaac4);
	hemi.groundColor.setHex(isWarmHall ? 0x5c4a3c : 0x2f2d2c);
	hemi.intensity = isSurface ? 1.18 - night * 0.13 : interiorIsOutside ? 1.05 : isWarmHall ? 1.16 : 0.96;
	if (scene.fog instanceof T.Fog) {
		scene.fog.near = isSurface && fp ? 10 : isSurface ? cfg.fogNear : interiorIsOutside ? 28 : 34;
		scene.fog.far = isSurface && fp ? 29 : isSurface ? cfg.fogFar : interiorIsOutside ? 56 : 62;
		const bgHex = fp && isSurface ? 0x132437 : isSurface
			? 0x0c1918
			: interiorIsOutside
				? interiorRegionId === 5
					? 0x1a424f
					: 0x16384d
				: 0x070814;
		scene.fog.color
			.setHex(bgHex)
			.lerp(new T.Color(0x060e16), isSurface && !fp ? night : 0);
		if (scene.background instanceof T.Color) scene.background.copy(scene.fog.color);
	}
	const wet=isSurface&&s.weather==="rain";
    moteMat.color.setHex(wet?0xb0dce9:0xffdf8c);
    const dust=moteGeo.getAttribute("position");
    const count=Math.round(240*cfg.particleRatio);
    moteGeo.setDrawRange(0,count);
    if(!reduceMotion.matches){
        for(let i=0;i<count;i++){
            const y=dust.getY(i)+dt*(wet?-7:0.12+0.07*Math.sin(elapsed+i));
            dust.setY(i,(y+6)%6);
            dust.setX(i,dust.getX(i)+dt*(wet?0.5:0.18)*Math.sin(elapsed*0.75+i%5));
        }
        dust.needsUpdate=true;
    }
    motes.visible = !fp || !stargazing;
	motes.position.set(camFocusX, (titleCam?.height ?? s.y) + Math.sin(elapsed * 0.7) * 0.35, camFocusZ);
	moteMat.opacity = isSurface ? cfg.particleRatio * 0.65 : interiorRegionId === 7 ? 0.34 : 0.24;

	// Camera smoothly handles title cover, Traveler live 3D preview, cinematic intro montage, and gameplay!
	const helper=specialistTalk&&positionAt(specialistTalk,s.clockHour,s.trial?.court?.economy);
 if(helper&&!waiting&&Math.hypot(helper.x-s.x,helper.z-s.z)>3.6)closePanel();
 const subject=panel.classList.contains("conversation")?(activeNpcTalk?s.actors[activeNpcTalk]:helper):undefined;
 focusBlend=reduceMotion.matches?0:T.MathUtils.damp(focusBlend,subject?1:0,7,dt);
 const fx=subject?(subject.x-s.x)*focusBlend:0,fz=subject?(subject.z-s.z)*focusBlend:0;
 if(subject&&!fp&&distance===0){
    const turn=Math.atan2(subject.x-s.x,subject.z-s.z)-hero.rotation.y;
    hero.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(reduceMotion.matches?1:1-Math.exp(-10*dt));
 }
 const lens=1+focusBlend*.36;
 if(Math.abs(camera.zoom-lens)>.001){camera.zoom=lens;camera.updateProjectionMatrix();}
 if (introCam) {
 if (!titleCam) zoom = introCam.zoom;
		const landscape = innerHeight <= 570 && innerWidth > innerHeight;
		const w = Math.max((introCam.zoom * innerWidth) / innerHeight, 9);
		const h = (w * innerHeight) / innerWidth;
		const shift = titleCam ? (innerWidth > 860 ? -w*0.235 : 0) : landscape ? w * 0.27 : 0;
		const lift = titleCam ? 0 : landscape ? 0 : h * (innerWidth < 600 ? 0.23 : 0.18);
		Object.assign(camera, {
			left: shift - w / 2,
			right: shift + w / 2,
			top: h / 2 - lift,
			bottom: -h / 2 - lift,
		});
		camera.updateProjectionMatrix();
		const ia = Math.sin(introCam.angle);
		const ib = Math.cos(introCam.angle);
		camera.position.set(introCam.x + ia * 24, 19.6 + introCam.height, introCam.z + ib * 24);
		camera.lookAt(introCam.x, introCam.height, introCam.z);
	} else if (!fp) {
		const off = coverOpen && innerWidth > 860 ? camera.right * 0.32 : 0;
		const framed=angle+focusBlend*.79;
		const a = Math.sin(framed);
		const b = Math.cos(framed);
		// Frame interiors centered on the theater-set room so altar, ritual ring, and waygate exit ALL read at once!
		const cx = (isSurface ? s.x - b * off : s.x * 0.25)+fx*.5+a*focusBlend*2.1;
		const cz = (isSurface ? s.z + a * off : s.z * 0.2 - 0.8)+fz*.5+b*focusBlend*2.1;
		camera.position.set(cx + a * 24, cameraHeight + 21, cz + b * 24);
		camera.lookAt(cx, cameraHeight + (isSurface ? 1.2 : 1.0), cz);
	}
	const view = fp ? eyes : camera;
	if (fp) {
		const motion = headMotion && !reduceMotion.matches && !focused && !stargazing ? walkWeight : 0;
		const bob = motion * Math.sin(stride * 2) * 0.017;
		eyes.position.set(s.x, cameraHeight + 1.73 - 0.49 * crouch + bob, s.z);
		const turn=Math.atan2(-fx,-fz)-angle;
 eyes.rotation.set(pitch*(1-focusBlend)-focusBlend*.30,angle+(Math.hypot(fx,fz)>.05?Math.atan2(Math.sin(turn),Math.cos(turn))*focusBlend:0),0,"YXZ");
		const targetFov = subject?fieldOfView-9*focusBlend:focused ? 32 : stargazing ? 74 : fieldOfView + motion * key(bindings.sprint) * (1 - crouch) * 3;
		const fov = Math.abs(targetFov - eyes.fov) < 0.05 || reduceMotion.matches
			? targetFov
			: T.MathUtils.damp(eyes.fov, targetFov, 18, dt);
		if (eyes.fov !== fov) {
			eyes.fov = fov;
			eyes.updateProjectionMatrix();
		}
		sky?.position.copy(eyes.position);
	}
	const playing = !coverOpen && !activeIntro?.active && panel.hidden;
 drawFight(playing,fp);
 missionDirection(now,playing);view.updateMatrixWorld();drawIntel(view,playing);encounters(now,view,playing);
	const mode = fp ? (stargazing ? "sky" : "first") : "overhead";
	if (document.body.dataset.view !== mode) {
		document.body.dataset.view = mode;
		viewBtn.textContent = fp ? "Overhead" : "First person";
		starsBtn.textContent = stargazing ? "Return" : "Stargaze";
	}
	viewTools.hidden = !playing;
	starsBtn.hidden = !isSurface;
	reticle.hidden = !fp || !playing;
	const constellation = fp && isSurface && playing ? starName(angle, pitch) : "";
	if (starLabel.textContent !== constellation) starLabel.textContent = constellation;
	starLabel.hidden = !constellation;
	// HUD labels (update only on change!)
	const zLabel = zoneLabel(s.x, s.z, s.floorId);
	if (zoneEl.textContent !== zLabel) zoneEl.textContent = zLabel;
	const job=trackedJob();
 const station=job&&!job.battle?.hp?WORLD_PROPS.find(p=>p.id===postings[job.key].steps[job.step][0]&&p.floorId===s.floorId):undefined;
 counter.visible=!!station&&station.id!=="farm_ledger"&&station.id!=="market_board"&&Math.hypot(station.x-s.x,station.z-s.z)<22;
 if(station&&counter.visible)counter.position.set(station.x,heightAt(station.x,station.z,s.floorId),station.z);
 const jobTime=job?.freight?"Untimed":`${Math.max(0,Math.ceil((job?.due??0)-battleTime()))}s`;
 const leadText = job&&!fight(s)&&!s.trial?.court?.street?.cell?
 `${postings[job.key].title} · ${jobTime} · ${fee(job)} crowns — ${taskText(job)}`:s.lead;
	if (questEl.textContent !== leadText) questEl.textContent = leadText;
	const watch=s.trial;
    const seconds=watch?.next?Math.max(0,watch.next-s.simTime-Math.max(0,Date.now()-s.lastTickMs)/1000):0;
    const load=watch?.court?.economy?.active?.find(a=>a.freight)?.freight;
 const escort=load?.stage==="check"||load?.stage==="deliver"||watch?.court?.economy?.active?.some(a=>a.key.startsWith("dorian")&&a.step===1);
 const stock=watch?.court?.economy?.stock??0;
 const parcel=watch?.court?.economy?.active?.find(a=>a.step>0&&!a.freight&&!a.key.startsWith("dorian")&&!a.battle?.hp);
 const carrying=load?.stage==="carry"||!!parcel;
 const bulky=load?.stage==="carry"||!!parcel&&/^(grain|mira|alden|hunt|finn|robbery|silas)/.test(parcel.key);
 bundle.material.color.setHex(bulky?parcel?.key==="mira0"?0x987ecc:0xe0aa59:0xffe7b6);
 bundle.visible=!!carrying&&playing&&!fp;
 held.visible=!!carrying&&playing&&fp&&!stargazing;
 held.scale.set(.28,bulky?.23:.044,.22);
 held.position.set(0,-.16,-.36);
 bundle.scale.set(1,bulky?1:.22,1);
 bundle.position.set(s.x+.62*Math.sin(hero.rotation.y),hero.position.y+.85,s.z+.62*Math.cos(hero.rotation.y));
 bundle.rotation.set(0,hero.rotation.y,0,"YXZ");
 const sheet=inspection&&activeNpcTalk===inspection.id&&now-inspection.start<2050?inspection:undefined;
 inkLines.visible=!!sheet;
 if(sheet){
    wax.visible=sheet.sealed;
    bundle.rotation.x=-.48;
    const a=s.actors[sheet.id],age=now-sheet.start;
    const q=.18+.59*Math.min(1,age/580)*(sheet.outcome==="ignore"?Math.max(0,(2050-age)/700):1);
    bundle.visible=true;
    bundle.scale.set(.67,.045,.75);
    bundle.position.set(T.MathUtils.lerp(s.x,a.x,q),hero.position.y+1.1+.15*Math.sin(q*Math.PI),T.MathUtils.lerp(s.z,a.z,q));
    bundle.rotation.y=Math.atan2(a.x-s.x,a.z-s.z);
    bundle.material.color.setHex(0xffecbd);
 }
 const passing=!sheet&&exchange&&exchange.end>now&&!reduceMotion.matches&&exchange.id===activeNpcTalk?exchange:undefined;
 if(passing){
    const a=s.actors[passing.id],t=1-(passing.end-now)/950,q=.18+.65*(passing.incoming?1-t:t);
    bundle.visible=true;
    bundle.position.set(T.MathUtils.lerp(s.x,a.x,q),hero.position.y+1.13+.32*Math.sin(t*Math.PI),T.MathUtils.lerp(s.z,a.z,q));
    bundle.rotation.y+=t*Math.PI;
    bundle.scale.set(passing.coin?.28:.48,.09,passing.coin?.4:.65);
    bundle.material.color.setHex(passing.coin?0xffc453:0xffe7b6);
 }
 const unloading=unloadingUntil>now&&isSurface&&!reduceMotion.matches&&!coverOpen;
 if(unloading){
 const progress=1-(unloadingUntil-now)/1600;
 bundle.visible=true;bundle.scale.y=1;
 bundle.position.set(T.MathUtils.lerp(cart.position.x,6.6,progress),1.1+Math.sin(progress*Math.PI)*1.5,T.MathUtils.lerp(cart.position.z,6,progress));
 }
 oven.visible=!!watch&&isSurface&&Math.hypot(s.x-7,s.z-4)<32;
 oven.children[1].visible=stock>=4;
 reserves.visible=!!watch&&isSurface&&stock>0&&Math.hypot(s.x-6,s.z-6)<32;
 reserves.scale.y=Math.min(1,stock/5);
 sealPost.visible=isSurface&&load?.stage==="check"&&Math.hypot(s.x-25,s.z-45)<35;
 if(s.floorId==="int_farmstead"){
 const broken=!load||load.stage==="tally"||load.stage==="axle";
 farmCart.visible=true;
 brokenAxle.visible=broken;
 if(farmWheel)farmWheel.visible=!broken;
 farmCart.rotation.z=broken?-.18:0;
 }else{farmCart.visible=false;brokenAxle.visible=false;}
 if(!escort||!isSurface)track.length=0;
 showBridgeWagons(!coverOpen&&isSurface&&Math.hypot(s.x+42,s.z-36)<38);
 cart.visible=!!(!coverOpen&&isSurface&&(escort||unloading));
 if(cart.visible&&escort){
 if(!cart.children.length)wagon();
 tow(dt);
 }
    const tracking=watch?.court?.economy?.active?.find(a=>a.battle?.hp);
 const phase=watch?.opening?.phase;
 const sideText=phase==="scan"?`${bindings.sight.toUpperCase()} · Hacker Vision   ◆   Duty board or brass tag west of Bram`:phase==="pursuit"?"Evade Ash · Run west to the brass tag":tracking?taskText(tracking):watch?.court?.inquiry ? `Audit · ${Math.max(0,Math.ceil(watch.court.inquiry.due-s.simTime))}s · ${bindings.journal.toUpperCase()} Respond` : watch && sworn(s,"bram") && !watch.next ? `${bindings.journal.toUpperCase()} Ledger · ${bindings.map.toUpperCase()} Offices · ${bindings.menu.toUpperCase()} Orders` : watch?`Alarm ${watch.heat}/2 · ${watch.next?`${Math.ceil(seconds)}s · `:""}${watch.shift} delivered · ${bindings.menu.toUpperCase()} Orders`:"";
	if (sideQuestEl.textContent !== sideText) {
		sideQuestEl.textContent = sideText;
		sideQuestEl.hidden = !sideText;
	}
	const pursuit=watch?.court?.street;
 const kick = watch?`${titles[rank(s)]} · ${countSworn(s)}/${NPC_DEFS.length} sworn · ${s.coins} crowns${pursuit?.exposure?` · ${danger[pursuit.exposure]}`:""}`:"Rootfall · Free exploration";
	if (kickerEl.textContent !== kick) kickerEl.textContent = kick;

	// Interactive prompt & floating marker (live key binding!)
 const target = playing&&!fight(s) ? interactionTarget() : undefined;
	const reaching=fp&&(sheet||passing||effort>0||held.visible)?1:fp && target && target.kind!=="npc" && !(target.kind==="prop"&&target.person) ? 1:0;
    reach=reduceMotion.matches?reaching:T.MathUtils.damp(reach,reaching,12,dt);
    glove.hand.visible=fp&&(playing||!!sheet||!!passing)&&!stargazing&&reach>.01;
    if(glove.hand.visible){
        const span=.32*Math.tan(eyes.fov*Math.PI/360);
        const sway=reduceMotion.matches?0:Math.sin(stride)*walkWeight*.008;
        glove.hand.scale.setScalar(Math.min(1,eyes.aspect)*span/.232);
        glove.hand.position.set(span*Math.min(1.14,eyes.aspect*.64),span*(-1.56+.84*reach)+sway,-.32);
 glove.hand.rotation.set(.32+effort*.55,.57,.14,"YXZ");
    }
    reticle.classList.toggle("ready",Boolean(target));
	promptEl.hidden = !target;
	if (target) {
 const key = bindings.interact.toUpperCase();
 if(target.kind==="npc"||(target.kind==="prop"&&target.person))target.label+=` · Hold ${key} for actions`;
 const field=fieldAction(target);
 if(field)target.label+=` · Shift+${key} ${field.label}`;
		if (promptEl.dataset.key !== key || promptEl.dataset.label !== target.label) {
			promptEl.dataset.key = key;
			promptEl.dataset.label = target.label;
			const badge = document.createElement("kbd");
			badge.textContent = key;
			promptEl.replaceChildren(badge, document.createTextNode(target.label));
		}
	}
	const npc=target?.kind==="npc"?s.actors[target.id]:target?.kind==="prop"?target.person:undefined;
 markEl.hidden=!npc;
 if(npc&&target&&(target.kind==="npc"||target.kind==="prop")){
		const pt = new T.Vector3(npc.x, heightAt(npc.x, npc.z, s.floorId) + (fp?2.18:2.55), npc.z).project(view);
		markEl.hidden=pt.z>1 || pt.z < -1;
		markEl.textContent = target.kind==="npc"?NPC_BY_ID[target.id].name:specialist(target.id)?.name??"";
		markEl.style.left = `${T.MathUtils.clamp((pt.x + 1) * 50, 8, 92)}%`;
		markEl.style.top = `${T.MathUtils.clamp((1 - pt.y) * 50, 14, 88)}%`;
	}

	drawMinimap();
	pipeline.render(cfg.resolution, cfg.bloom, view);
	document.body.dataset.chunks = String(streamState.activeCount);
	document.body.dataset.prefetched = String(streamer.prefetchHits);
	document.body.dataset.released = String(streamer.releasedCount);
	document.body.dataset.floor = s.floorId;
	document.body.dataset.pos = `${Math.round(s.x)},${Math.round(s.z)}`;
	const mem = `${renderer.info.memory.geometries},${renderer.info.memory.textures}`;
	if (document.body.dataset.resources !== mem) document.body.dataset.resources = mem;
	requestAnimationFrame(animate);
}

// Bootstrap from the active transport.
syncHudKeys();
const init = await apiV2({ op: "load" }).catch((error) => {
	showPanel("ROOTFALL", "Cannot open your journey", error instanceof Error ? error.message : "Check site storage.");
	addBtn("Retry", () => location.reload());
	throw error;
});
syncResponse(init);
applyGraphicsConfig();
showTitleCover();
requestAnimationFrame(animate);
