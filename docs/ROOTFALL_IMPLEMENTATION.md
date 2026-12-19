# ROOTFALL implementation plan for the next agent

Read the [scope and open decisions](../ROOTFALL_PLAN.md) first. This is a proposed build sequence. The deliverable spans the whole campaign and world. The first playable investigation tests whether the rest is worth building the same way.

## 1. Start from the working game

Read [AGENTS.md](../AGENTS.md), [PROJECT_SUMMARY.md](../PROJECT_SUMMARY.md), [development log](../DEVELOPMENT_LOG.md), [roadmap](../ROADMAP.md), [repository audit](../REPOSITORY_UTILIZATION.md), [content guide](CONTENT_CREATION.md), [art direction](ART_DIRECTION.md) and [security model](SECURITY_MODEL.md). Preserve owner changes. Avoid reading credentials or touching the player's database.

On Node 24, run the following from the project root. Stop the temporary manual server with Ctrl+C after playing. The browser runner owns its own server.

```sh
npm ci --ignore-scripts
npm run check
SAVE=:memory: PROVIDER=offline PORT=4173 npm start
npm run playtest
```

Record baseline screenshots, travel times, visible prompts, player speed, reachability and frame times. Walk the camp, bridge, village, first door and a remote road. Ask a new player what they are trying to find. Record where they need help. The last checkpoint reports 36 passing tests. Rerun them before drawing conclusions.

| Existing seam | Change needed | Keep working |
|---|---|---|
| geography.ts, world.ts, chunks.ts, estates.ts, art.ts | Replace fixed site arrays and special village bounds with shared world definitions, height and entrances | Seeded scenery, instancing, chunk disposal, server collision checks |
| story.ts, content.ts, contracts.ts, trials.ts, bell.ts | Separate authored facts, investigations and Ink scenes from sequential chapter checks | Original test fixtures, optional practice modes and reusable Ink patterns |
| game.ts, interface.ts, hud.ts, atlas.ts, sight.ts, scrolls.ts | Replace region menus and explicit answers with visible leads, world objects, a map and evidence | Controls, readable text, remapping, audio and inspection tools |
| routines.ts, simulation.ts, agents.ts, knowledge.ts | Move from local duty loops and rumor strings to actual positions, deliveries and personal recall | Bounded simulation, retrieval filters, save defaults and relationship logic |
| server.ts, quest.ts, mcp_services.ts, diplomacy.ts, gateway.ts | Resolve actions by actor, location and permission. Commit outcomes once | SQLite slots, isolation, SDK tools, A2A, quotas and traces |

Check the browser module allowlist in server.ts and packaging in Dockerfile for every new module or asset. Keep server-only logic and undiscovered story data off the browser.

## 2. Prove the opening before filling the map

**Proposed first case — The house with two cups.** The human wakes at a cold roadside camp. Two cups are still warm. A toll sounds from the tower and a messenger counts one fewer traveler than the player can see. Give one initial lead, “Find out who shared your fire.” Save the explanation of the agents and the Architect for later evidence.

| Player action, in any order | What changes | What the player can try next |
|---|---|---|
| Inspect the abandoned house | A cup bears a maker's mark matching the camp cup | Ask a merchant about the mark or inspect a shelf tag |
| Ask at the tavern | A regular remembers someone buying two meals | Seek an order receipt or the witness's account |
| Question the librarian | A dated register says the house was empty | Inspect the record's source and revision |
| Follow the marsh path | An echo or courier record places a resident there | Ask the keeper to compare a memory with the register |
| Present corroborated evidence | A messenger takes a petition to the hall. An authorized clerk reviews it | Follow the courier, seek another witness or return later |
| Revisit the gate | A guard recognizes a limited permit or explains a refusal | Enter an archive passage or seek a second review |

Proposed proof rule — accept a dated contradiction plus independent support. A household object and signed order can support the register discrepancy. A witnessed delivery and a keeper's memory can establish the same fact through a separate route. Copies of the same report count once. Keep at least one complete path available with no random drops, model calls or favorable reputation.

**Exit check.** Play both routes in different orders. Leave during delivery, reload and return. The clerk acts once, the right gate changes, an uninvolved merchant remains unaware and the journal explains the source. A declined petition leaves an actionable lead. A new player should explain the anomaly and name two next actions within the opening minutes.

### One shared mystery with four possible origins

**Confirmed direction.** Players wake with amnesia and no assigned origin. Their investigations, decisions and relationships determine which origin becomes true. The world seed may vary optional content but never selects an identity. All four origins share the opening, village systems, central investigation and confrontation with the Architect. A player never has to select an origin from a menu.

**Proposed example.** A second mark appears beneath the maker’s stamp on the cup. The same mark exists on the tower door. Each lead offers a different question about the mark.

| Origin | Possible supporting clue | What the player can ask |
|---|---|---|
| Forbidden outsider | A dissident courier left the mark on an invitation | Who risked bringing me here? |
| Forgotten creator | The oldest plans carry the mark in the human’s handwriting | Why do I recognize a mechanism I have never seen? |
| Trapped investigator | A field log with the mark ends mid-entry | What was I investigating when the exit closed? |
| Architect’s experiment | An observation schedule predicts the arrival of a marked traveler | Did the tower expect me to find this? |

**Proposed reveal sequence.** Start with an ambiguous mark. Let the player follow a lead to a witness, test the account against an independent record and recover a specific memory. For example, repairing the tower mechanism could bring back the moment the human drew its plans. Let the player recognize the connection before the Architect comments on it. Pinning a theory in the journal never selects an identity.

**Proposed rules for resolving the origin**

1. Keep early clues compatible with several histories. Record unique, server-verified actions per slot. Repeated conversations, journal guesses, random drops and model output cannot decide an origin.
2. Give each path a consequential action and independent corroboration. Examples include protecting a dissident and tracing the invitation, rebuilding a mechanism and authenticating its plans, completing a missing investigator’s inquiry and verifying the log, or disrupting an observation and finding the tower’s prediction.
3. At a shared story milestone, check all eligible paths together. If several qualify, offer a scene where the player decides how to use a recovered memory. For example, rebuilding the device from memory supports the creator path while tracing its last inspection supports the investigator path. Show the stakes of each action in the scene. Avoid a hidden tie-break based on clue order.
4. If no path qualifies, provide a guaranteed lead through the main investigation. Every path must work offline without optional loot. Once the evidence resolves the origin, save it with the supporting event IDs and reveal the matching memory. Further exploration cannot rewrite that history. Keep the village’s fate available as a separate decision.

**Implementation check.** Track evidence, the player’s stated theory and confirmed story facts separately per slot. Give InkJS and NPCs only the facts they can reveal at that point. Test all four paths on one seed. Replay identical decisions across seeds, reorder independent clues, repeat actions, follow conflicting leads and reload before and after the reveal. Require the same origin for equivalent decisions. Verify that the confirmed identity persists, grants no automatic permissions and leaves the tower reachable. Check that the journal, NPC replies and map labels never spoil the answer.

## 3. Establish geography, art and movement

1. Measure the existing reachable outdoor area by flood fill from spawn at a fixed sample spacing with normal story access unlocked. Count reachable samples times cell area. Exclude water, scenery, interiors and inaccessible margins. Apply the same method to the expanded map. Increasing both axes sixfold would inflate area 36 times. Begin near 2.5–3.2 times the linear dimensions and remeasure.
2. Author a map with stable identifiers for districts, paths, buildings, entrances, portals, collision shapes, heights, discovery zones and encounter sockets. Share geometry between drawing, movement, NPC routing and atlas projection. Keep secret contents and eligibility on the server. Derive bounds from the map. Keep old numeric identifiers confined to legacy fixtures.
3. Keep the tower visible above the market from several directions. Spread the other institutions along linked streets. Give each major destination at least two approaches, with a clear public path and a detour, shortcut or conditional crossing. Reserve gardens, merchant houses, residential lanes, farms and underground links.
4. Build the camp-to-house-to-market route at final visual quality first. Then extend roads in loops. Place reveals at bends using light, sound, tracks and silhouettes. Test paths both ways before decorating them. Interiors may stream separately. Return to the actual entrance and keep time, weather and events continuous.
5. Start from the current 5×5 window of 12-unit chunks. Load nearby terrain first, queue distant props, cancel stale work, instance repeated assets and dispose only resources the chunk owns. Cache shared textures. Keep a coarse distant tower visible. Simulate actors separately from scene lifetime.
6. Add elevation through one sampled surface shared by feet, slopes, camera and collision. Mark bridges, stairs, caves and overpasses with explicit traversal links and floor IDs. Test both banks, diagonal steps, blocked slopes and transitions under bridges. Validate movement along the whole step.
7. Replace the region selector with a full-screen map projected from world coordinates. Reveal terrain, paths and landmarks as explored. Persist custom markers, unexplored route notes and one tracked investigation per slot. Verify discovered fast travel endpoints and current restrictions on the server. Preserve hidden content until found.

### Proposed geography and content budget

| Area | Distinct locations | Encounters | Optional quests | Hidden finds |
|---|---|---:|---:|---:|
| Village | Market, tower, hall, guard station, tavern, library, workshop, memory house, guild | 3 | 3 | 8 |
| South fields | Farmstead, disputed crossing, caravan camp | 4 | 3 | 8 |
| West woods | Hermit's cottage, ruined watchtower, waterfall cave | 5 | 3 | 8 |
| East marsh | Cemetery, drowned shrine, abandoned settlement | 4 | 3 | 8 |
| Northern foothills | Ruined observatory, echo caverns | 4 | 3 | 8 |
| Total | 20 named places | 20 | 15 | 40 |

These are production allocations. Count distinct interactions and authored discoveries, never repeated spawns or cosmetic variants. Time the quickest safe route and the scenic alternative. As a first tuning experiment, flag stretches over 45 seconds without a decision, landmark, clue or encounter. Adjust after watching players.

### Visual review

Use original 3D pixel art with timber frames, weathered stone, rust roofs, moss, dark water and amber windows. Use a quiet blue-black palette outdoors. Give each building a silhouette, signature prop, lighting pattern and sound. Try a glass archive roof, a workshop wheel, hanging guild pennants and a memory house with dim echo lanterns. Make inhabitants readable through clothing, gait and carried tools.

Keep angled rotation and zoom comfortable. Fade obstructing trees and roofs. Check fog, mist, moonlight, fireflies, wet banks, hearths, warm paths and tower bells at several times of day. Provide readable contrast and captions for sound clues. Capture full village views from four directions, street level, interiors and remote vistas. Reject floating props, repeated box facades, blocked doors and invisible barriers.

Retain Three.js unless measured limitations justify a migration. Review the audit before adding tools. Evaluate Blender MCP availability and license terms for authoring offline. If unavailable, document the constraint and build a modular kit procedurally or from reviewed Kenney or Quaternius assets. Track attribution and budget sizes. Evaluate AI Town scheduling patterns and terrain ideas from Atlas and Super Terrain independently of their runtimes. Record any actual workflow used and the resulting artifact.

### Adaptive graphics for laptops

**Confirmed scope.** Support automatic performance adjustment and manual Low, Medium, High and Ultra presets across a range of laptops. Preserve the same playable world on every preset. A low setting must still show a clue in the mist, a courier on the bridge and the distant tower.

**Existing controls.** Read [the performance notes](PERFORMANCE.md). The current settings in interface.ts store three resolution scales. game.ts uses scale to control shadows and post.ts uses it for bloom. Separate preset selection from render scale so High and Ultra can use the same resolution with different detail. Keep the HUD and journal sharp at every scale.

| Proposed preset | Initial render scale | Visual priorities |
|---|---|---|
| Low | 0.5× | Simple contact shadows, no bloom, sparse particles, simplified distant trees |
| Medium | 0.75× | Nearby shadows, subtle bloom, moderate foliage and fog |
| High | 1× | Detailed nearby buildings, broader shadow coverage and denser foliage |
| Ultra | 1× | Longer sightlines for detailed scenery, finer shadows and richer weather within a pixel budget |

**Proposed automatic behavior.** Start new installations on Auto at Medium. Map existing saved scales to their manual presets. Save the player’s preference locally. Show the current effective quality beside Auto. A manual selection stays fixed until the player changes it.

1. Sample visible gameplay frames after warmup. Exclude menus, hidden tabs and pauses. Log stalls during travel separately so a slow chunk load can be diagnosed.
2. As an initial tuning rule, lower one tier after two consecutive five-second windows with a 95th percentile frame time above 33 ms. Raise one tier only after 30 seconds below 22 ms. Allow at least ten seconds between changes. Clamp at Low and Ultra.
3. Adjust decorative detail, shadow resources, postprocessing and render scale. Keep actor identity, simulations, collisions, interactable objects, discovery distances and model budgets independent of graphics. Release replaced render targets and avoid rebuilding the world on a switch.
4. Test sustained load, brief spikes, recovery, tier limits, resizing, saved preferences and manual override with controlled frame timings. In the browser, switch presets beside a hidden clue and while following a courier across a chunk boundary. Verify both remain usable and the same save reloads correctly.

## 4. Make consequences persist

**Build the minimum save and event support before connecting the first institutions.** Replace assumptions such as actor number derived from region, evidence indexed by chapter and checkpoint only on chapter advance. Keep stable actor, site, item, encounter, event and investigation IDs distinct. Separate physical location from narrative progress.

| Record | Minimum information | Invariant |
|---|---|---|
| World slot | Schema and generator version, seed, clock, revision, position, floor, discoveries, actor states, active cases, applied rewards | Loading a different slot exposes none of this slot's state |
| Event | Unique ID, cause, source, time, participants, affected resources, visibility, state changes, narrative consequences | Replaying a delivery cannot grant twice |
| Actor | Role, voice, current goal, schedule, location, known facts, relationships, trust, suspicion, permitted tools | Knowledge follows observation or delivery |
| Evidence | ID, origin, source location, involved NPCs, links, reliability, concepts, discovery rule, significance | Independent sources survive deduplication and access checks |
| Scheduled task | Sender, recipient, due time, expiry, cause, attempt count, outcome | Each task terminates, expires or enters a bounded retry |
| Encounter | Template and instance IDs, socket, owner, conditions, state, reward history | Chunk reload cannot reroll or respawn a claimed reward |

A player action should send intent, target ID and expected revision. Resolve the current slot and validate distance, floor, time, capabilities, resources, cost and evidence from server state. Apply changes, delivery tasks, receipt and checkpoint atomically. Return only visible changes. Reject stale actions and refresh the view. Do not hold a database transaction open while waiting for a model. Recheck authority when it returns.

**Example.** The librarian files a correction. Only the witness and librarian initially know it. A courier carries a scoped copy to the hall. On delivery the clerk can review it. A signed permit reaches a guard, who then opens one entrance. A tavern visitor may report a distorted version later. A rumor can create a lead. It cannot grant access.

**Confirmed decision — start fresh.** Give the redesigned campaign its own save namespace. Leave the original save records and checkpoints untouched. The new game needs no import flow or second playable campaign. Keep the existing provider usage ledger independent of campaign resets.

- If only original saves exist, show New Game and disable Continue. Explain that earlier saves are preserved separately.
- Start at the camp using fresh defaults. Carry over no previous decisions, evidence, inventory, relationships, memories, permissions, discoveries or checkpoints.
- Continue, rewind, reset and slot selection must operate only on redesigned saves. Validate campaign identity before restoring a slot. Keep sandbox data separate. Use fresh defaults for missing fields within the redesigned format.
- **Acceptance test.** Seed a temporary database with a completed original campaign. Start a new journey, make a discovery, reload, continue and reset. Verify the discovery survives Continue and clears on reset. Compare the original records and checkpoints before and after for exact equality.

## 5. Connect the nine institutions

Build each row as a real transaction with a visible result. Test an allowed action, refusal and delayed consequence for every row.

| Institution | Interaction and dependency | Observable result |
|---|---|---|
| Library | Retrieve permitted records with citations and revision dates. Compare conflicting sources | A correction changes what a clerk can learn |
| Workshop | Inspect a physical device. Use an actor-scoped MCP operation on doors, messages, documents or supplies | A mechanism moves and a receipt names its authority |
| Memory House | Recall relevant personal experiences with provenance, age and confidence | A keeper revises testimony without changing the official record |
| Messenger's Guild | Use the A2A SDK to route a task with sender, recipient, scope and expiry | Follow delivery or learn why a request expired |
| Market | Negotiate a bounded order. Check price, stock, funds and approval together | Inventory and balance change once. News can reach the tavern |
| Tavern | NPCs exchange only what they witnessed or heard | Two patrons can disagree and point to different sources |
| Guard Station | Evaluate the current permit and consult a named issuer | A specific passage opens or a refusal suggests a lead |
| Town Hall | Delegate a review, compare replies and request human confirmation when required | A local policy change reaches affected actors |
| Clock Tower | Reconstruct the Architect's decisions from verified facts, relationships and records | Show how the final decision changes daily life in the closing scenes |

### Conversations and autonomous life

- Give each key actor a voice sample, private objective, duties, contacts, daily route, refusal behavior, knowledge sources and limits. Write one scene where two agents disagree for understandable reasons. Let the player follow an actual scheduled trip from a home to work and the tavern.
- Move authority for NPC positions into the simulation. Resolve interaction against the same position shown on screen. Use a coarse route graph between places and local steering near the player. Compare the existing grid with a Recast runtime prototype on steps, bridges and moving obstacles. Adopt runtime WASM only if it improves reachability or cost. Keep independent navigation checks.
- Run nearby movement in detail. Advance distant travel by due times and named route stops. Reconcile each actor once when a chunk loads. Bound catch-up after inactivity. Resolve blocked paths through replanning or an alternate rendezvous. A departed witness must leave another lead.
- Build model context from visible recent events, filtered retrieval, personal memory, mood, goal and permitted actions. Treat dialogue and retrieved text as untrusted. Separate private conversation, rumor, established facts and tool receipts. Expire or summarize memories without losing required evidence.
- Reserve inference for free questions, consequential social exchanges and decisions. Movement, idle schedules and rumors must work without it. Limit calls, retries, context length, delegation depth and daily usage. Stop circular tasks by cause and participant. Ignore late responses after a slot switch.
- Reuse [provider settings](PROVIDERS.md) for Groq, Gemini AI Studio and free OpenRouter routes. Respect individual quotas, cooldowns and privacy when failing over. Never assume a model is free. Use configured, authorized providers with synthetic conversation only for a separate live smoke test. Check paraphrases, refusal, a follow-up using memory, cancellation and degraded service. Record provider and model, latency, request count and result without keys or private transcripts. Label offline responses clearly and leave live validation open if unavailable.

## 6. Turn evidence into play

Replace mandatory chapter order with authored investigations. Each needs a question, physical trigger, credible alternate account, eligible sources, at least two paths for essential conclusions, a server proof rule, a visible consequence, a recovery path and a next lead. No exact phrase, model verdict or fixed answer button should award success.

| Proposed investigation | What to inspect | Consequence to verify |
|---|---|---|
| Two cups | Conflicting retrieval, overwritten memory and a resident missing from the roll | A correction reveals an archive passage |
| A borrowed voice | Direct and document-borne instructions, private records and tool permissions inside a sealed story fixture | A device quarantines a suspect order and restores service after review |
| The unpaid caravan | Unreliable stock reports, excessive authority and missing approval | An authorized trade reconciles stock and changes a merchant's trust |
| Two seals at dusk | Identity, A2A trust, delegation and conflicting orders | A guard waits for the right witness and reopens a road |
| Thirteenth toll | Competing objectives and cascading failures across the hall, archive and tower | Contain the incident and discover what the Architect concealed |

Keep all cases inside fictional game resources. No executable player content, external targets, real credentials, system commands or general network tools. Use server-verified outcomes and record both refusals and successful actions. Give hints in layers from physical tell to source to missing relationship. Never display a solution in advance.

### Tools and progression

- **True Sight** overlays visible devices and permitted relationship links on the scene. **Knowledge Lens** compares a physical record with retrieved sources.
- **Whisperglass** reveals authorized message fragments near their route. **Memory Lantern** recovers permitted echoes at the relevant person or place.
- **Evidence Journal** logs facts, uncertainty and contradictions automatically. **Investigation Board** lets players link people, places, messages and evidence, mark a theory and return to a source. User theories stay separate from verified conclusions.
- Earn seals, access marks, records and ability upgrades by acting on discoveries. Keep a viable route if a relationship deteriorates or a tool is missed. Use InkJS for authored reveals and endings. Save stable decision IDs and story versions. Keep variable dialogue outside scripted state.

### The decision at the clock tower

**Confirmed direction.** Earlier actions and the final decision together determine the ending. The human’s origin colors the confrontation and leaves room for more than one outcome.

**Five confirmed endings.** Write four main endings and one difficult secret ending, Break the Cycle. The earlier actions and costs below are proposed story details. Show the stakes through people the player knows before asking for a commitment.

| Ending | Earlier actions that matter | Final act and price |
|---|---|---|
| Liberation | Help institutions settle disputes without the tower | Divide authority among the guilds. Villagers gain independence but lose a single arbiter when the guilds disagree. |
| Become the Architect | Earn the trust of residents who need the tower’s protection | Take the oath to keep the village running. The human must stay in the tower. |
| Escape | Reconstruct the road home and decide whether to warn the village | Cross the threshold alone. Those who received a warning can prepare for the next erasure. |
| Restoration | Recover names and preserve an earlier copy of the register | Restore missing residents at the cost of memories formed since that copy was made. |
| Secret ending — Break the Cycle | Reconcile the missing resident’s testimony with the tower’s hidden record and enlist both sides | Give each resident control of their memories. The human spends their one chance to recover the rest of their own past. |

**Proposed resolution rules.** At the tower, derive available actions from verified events in the active save. Reserve at least two meaningful decisions for every reachable finale, even if the player skipped all optional content. Let earlier deeds change who speaks, which paths open and who benefits. Keep the secret route optional. Show consequences in a short epilogue without assuming a playable postgame.

**Verification.** From one pre-finale save, make two different final decisions and compare the closing scenes. Then hold the final decision constant and change one earlier action, such as warning the courier before escaping. Verify that the epilogue reflects who was warned. Reach all five endings offline. Verify that Break the Cycle stays hidden until the player earns it and that missing its clues leaves the main story playable. Test an unavailable choice, a duplicate request and a reload after the decision. Persist the ending and its supporting event IDs once per completed journey.

## 7. Populate the wider world

Author essential facts, key people, landmarks and proof sources by hand. Use deterministic variation for eligible roadside sockets, minor travelers, loot and ambient exchanges. Derive separate random streams from world seed, generator version, area and category. Persist assignments, cooldowns, discovered clues, departures and claimed rewards. Loading chunks in a different order must produce the same world.

**Encounter production list.** Begin with Lost Traveler, Abandoned Courier, Wandering Merchant, Forgotten Guardian, Broken Automaton, Whispering Shrine, Hermit and Disputed Bridge. Proposed additions are a flooded ferry, silent procession, empty toll booth, runaway ledger cart, midnight census, doubled footprints, stalled mill, bell without a clapper, ash orchard, borrowed gravestone, watchfire relay and caravan with two manifests. Give each an eligible location, time, trigger, goal, possible refusal, follow-up and visible aftermath.

Design at least 15 optional quests across the allocation in section 3. Mix short local choices with multi-location inquiries. Trigger them by sight, overheard speech, letters, odd sounds, conflicting memories, rumors, assistance or hidden paths. For example, help the Lost Traveler recognize a cottage, find a record of their earlier visit and decide whether to tell the keeper. Their next appearance and the keeper's testimony should reflect the decision. No optional quest can supply the only route to a required fact.

Place at least 40 distinct finds across forgotten scrolls, memory fragments, seals, echo crystals, broken devices, courier records, fictional journals, hidden maps, rare relics and ordinary trade goods. Use clues like wear marks under bridges, fabric snagged behind waterfalls and lamps in abandoned camps. Mix lore, alternate paths and useful supplies. Avoid automatically revealing caches on the map.

Schedule arrivals, meetings, missing workers, night shrines, faction inquiries, caravans and route changes using time, prior choices, relationships, discovery and seeded variety. Reject conflicting placements, inaccessible targets and events that remove the last viable story path. Test many seeds with optional events disabled as a control.

## 8. Delivery order and evidence

| Milestone | Depends on | Required demonstration before scaling |
|---|---|---|
| M0 Baseline and design | Current game | Reproducible build, measured map, old save fixtures, route sketch, art palette, frame-time baseline and save isolation test plan |
| M1 Opening and continuous streets | M0 | Camp to market, two clues in either order, physical doors, matching fog map, coherent sightlines and a route tested on Low through Ultra and Auto |
| M2 First complete investigation | M1 | Section 2 works through real retrieval, messaging, memory, guard action and persistence. Record live and offline dialogue separately |
| M3 Living village | M2 | All nine institutions work. Follow two NPCs through a day. Observe a controlled chain across at least three institutions |
| M4 Wilderness and encounters | M1 geography and M3 simulation | Meet density and area targets, or document measured shortfalls. Revisit a traveler after unloading the area. Test long and short roads |
| M5 Investigations and endings | M3 and M4 | All abilities and board links work. Check all four origins against the shared story, complete the mystery in two orders and verify all five endings and their epilogues |
| M6 Release review | M5 | Fresh-player review, original save isolation and new campaign resume, adaptive graphics hardware results, complete browser runs, screenshots, remaining issues and handoff |

### Verification at every milestone

1. Run type checks, lint and all Node suites via npm run check. Add tests for old saves, missing fields, wrong actor, stale requests, duplicate delivery, unauthorized tools, insufficient resources, unavailable providers, timeouts, seed stability, session separation and sandbox boundaries.
2. Run npm run playtest with temporary saves. Keep existing legacy fixtures. Add actual keyboard and pointer journeys without API shortcuts for the opening and at least one complete investigation. Test map discovery, reverse travel, interior return, repeated crossings, travel denial, reload during a handoff, alternate proofs and restart.
3. Derive navigation test bounds and destinations from the same map manifest. Independently check reachable endpoints, gates and elevation. Walk representative paths in the browser. Test a missing NPC, closed crossing and a depleted model budget without blocking the story.
4. Proposed Auto target at a 1280×800 viewport — 95% of gameplay frames within 33 ms during a 20-minute route through the market, woods, bridges and interiors. Compare integrated graphics, Apple Silicon and a laptop with a dedicated GPU where available. Record effective presets and changes. Label missing device coverage. Software rendering tests alone cannot establish laptop performance. Capture the actual machine, browser, cold and warm crossings, stalls, chunk count, draw calls, textures, geometries and memory trend. Repeat ten loops and compare settled counts. Renderer counts alone cannot establish GPU memory usage. Investigate growth before enlarging the world.
5. Inspect full screenshots at desktop and short laptop sizes, day and night, through fog and rain. Check readable prompts, visible characters, route landmarks, sound cues and evidence controls. Ask a fresh player to find a lead without guidance and explain who changed a decision and why. Revise confusing sections and replay.

### Handoff after each milestone

Update PROJECT_SUMMARY.md, ROADMAP.md and DEVELOPMENT_LOG.md with actual changes, test commands, evidence, known issues and the next concrete task. Keep AGENTS.md, REPOSITORY_UTILIZATION.md and credits accurate. Maintain docs/STORY_BIBLE.md, docs/WORLD_MAP.md, docs/GAMEPLAY_DESIGN.md, docs/ART_DIRECTION.md, docs/NPC_SYSTEM.md, docs/AI_SYSTEMS.md and docs/SECURITY_MODEL.md as their subjects change. Include stable IDs, save boundaries, geographic measurements, story dependencies, actor schedules and unresolved decisions.

Report what players can do, what was observed, what failed and which checks remain. Stop temporary servers. Never commit saves, generated credentials or private logs.
