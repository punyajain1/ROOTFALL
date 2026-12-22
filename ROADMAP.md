# ROOTFALL • Single player

[Agent handoff · setup, code map, verification and next work](AGENT_HANDOFF.md)
[x] verified • [ ] external/optional. See docs/BRIEF.md for the full acceptance criteria.

- [x] Offline Chrome grain delivery from acceptance to settlement and reload. See [the grain escort](docs/CROWNS.md#the-grain-escort).
- [ ] Five uncoached runs from a normal start. Check discovery of the shortage, route choice, both cameras, completion, reward recall and willingness to take a second job. Compare time spent travelling, reading and acting.
- [x] Direct field actions and interaction targets across 19 paid contracts, terrain-checked wagon trail, market unloading and shortage-dependent road options.
- [ ] Evaluate full wheel clearance and independent wagon blocking on narrow routes. Test additional paths in first person.

- [x] [First bell](docs/FIRST_FIFTEEN.md) • Timed inspection, stolen tag, pursuit, first delivery and restitution.
- [ ] Observe five first-time players. Tune the opening, then extend sight, evasion, messenger interception and physical feedback per the plan.

- [x] [Field encounters](docs/CROWNS.md#hunting-and-ambushes) • Five contract routes, real-time attacks, shield blocks and dodges in both views, wagon protection, saved progress, failure and recovery.

- [x] [Six specialists](docs/CROWNS.md#six-specialists) • 12 economy-dependent jobs, scripted schedules, reputation pay, proximity, journal directions, escort wagon and return markers.
- [x] [Paid contracts](docs/CROWNS.md#paid-contracts) • Market board, patron offers, rush rates, daily rotation, two tracked jobs, hunt and seal choices, payroll robbery, competing tax buyers and reserved payments.
- [x] Offline updates • Activate complete releases while a previous tab is open, refresh the landing page and preserve local saves.
- [x] Opening • Crossing-first landing page, title, illustrated guide and interactive prologue. Clock Tower Mystery remains separately accessible.
- [x] Crossing trial • validated dialogue proposals, status and fallback, four routes, two cargo orders, watch alarms, three local outcomes and Sandbox restoration
- [x] Kingdom • All 18 agents, ten editable records, sponsorship, warnings, map travel, tower succession and council orders.
- [x] Seven seats • Four independents, 18 roles, contact graph, delayed gossip, recoverable audits, treasury, quorum and council ledger. See [handoff](docs/KINGDOM_IMPLEMENTATION_PLAN.md).
- [x] Ranked actor memory, source-linked reports, loyalty decisions, guild prices and ratification. Personal Groq and Gemini keys tested with browser mocks.
- [x] [Crowns and corruption](docs/CROWNS.md) • Personal wallets, jobs, counteroffers, private markets, payroll, witnessed payments and ROOT fiscal policies.
- [x] The missing key • Tavern lead, competing bargains, delayed watch report and J ledger follow-up.
- [x] [Single-player sandbox](docs/SINGLE_PLAYER_SANDBOX.md) • Playable bonds, intelligence ledger, contracts, shift events, Treasury routes, stealth actions, custody, seeded variants and ROOT laws.
- [ ] Extend individual negotiations, visible patrols, meeting routines, costume feedback and stealth perception. Run first-time player sessions.
- [ ] Blind playtest each kingdom route, including navigation to roaming officers. Verify live providers and laptop GPU performance separately.
- [x] Baseline • Village, Notice board, Secret cellar (`Lantern seal`), chimney smoke, well shimmer, first quest, saves, MCP, traces, automated tests
- [x] P0 mock/offline • Multi-provider gateway routing, quotas, per-session cache, streaming, isolation, abort/timeout, SQLite budgets, optional `embedRemote()` hook and fallback
- [ ] P0 external • Live verification of Groq, Gemini, OpenRouter (`:free`), Ollama, compatible endpoints, neural embeddings and Langfuse/OTLP collector (requires operator keys in `.env`)
- [x] P1 • 9 regions with procedural 16×16 pixel textures, `UnrealBloomPass` bloom (Medium/High), sky/fog sync, weather/moats, region particles, orbit cutaways, connected road rumor propagation and campaign branches
- [x] P1 • 7 modular MCP tool domains (4 resources, 2 prompts, domain-selectable `inspect.ts`), optional OTLP/Langfuse exporter, A2A (6 routes), hybrid token + char 3-gram RAG + 2-hop GraphRAG, session-scoped `customScrolls`, expiring memory and autonomous routines
- [x] P2 • RPG skills with branch descriptions, economy, hidden dial + 8 shards (`Star atlas`) + Secret cellar, 3 endings and rewards
- [x] P2 • All 7 True Sight tools + color-coded Timeline view, interactive multimodal Scroll Inspector (4 canvas artifacts with hotspots), enriched journal and cloisonné atlas
- [x] P3 • Save slots with summaries, persistent `localStorage` settings, Gamepad API + remappable key bindings, procedural region audio/footsteps/rain/thunder/crackle + SFX/music levels, VoiceAdapter (Web Speech + external/LiveKit slot) and responsive layout
- [x] P3 • Story, Challenge Arena, Guardrail Lab (free-form prompt-injection sandbox), Scroll Inspector, Daily Challenge, Defender Mode, AI vs AI, Benchmark Arena, 6-card Creator Mode (JSON import/export + Sandbox `ingest`) and Sandbox Mode
- [x] P4 • 42-file `tsc` + Biome lint, **29/29 Node tests**, `npm run playtest` (60 fps SwiftShader with bloom/textures), all screenshots inspected, security headers, `Dockerfile`, `docs/DEPLOYMENT.md`, `docs/TESTING.md`, `docs/PERFORMANCE.md` and handoff checkpoint

## Fractured Kingdom (legacy build — retained under `/api`)
- [x] Dark HUD and title, warm pools of light, more detailed architecture
- [x] Stream outdoor terrain as the traveler moves, unload distant meshes and verify cell counts and collision
- [x] Physical routes, discoverable interiors, narrative clues and return travel
- [x] 32 Node checks and isolated Chrome journey, including tavern exit, re-entry and completion
- [x] Superseded in v2 • Walkable height variation (`heightAt()`), expanded continuous world (8.12×), and open-ended investigations (`rf_world_map.ts`, `rf_engine.ts`)
- [ ] Legacy host • Separate HTML entry if running legacy `play.ts` (`npm run playtest`) interactively against `/`

## Repository audit
- [x] Verify repository usage, add InkJS branching and delayed witness recall, check navigation with development-only Recast and run offline browser regressions.
- [x] Refine foreground occlusion and river motion. Verify stable renderer object counts over four tavern crossings.
- [ ] Measure long-session GPU bytes on hardware. Revisit Recast sampling for elevated v2 corridors and version story choices before expanding Ink further.

## ROOTFALL Redesign & Open World (M0–M6)
- [x] M0 • Baseline flood-fill measurement (6,730 sq units), Blender availability audit, design docs (`STORY_BIBLE.md`, `WORLD_MAP.md`, `GAMEPLAY_DESIGN.md`, `NPC_SYSTEM.md`)
- [x] M1 • Continuous `276×204` world (54,619 sq units = 8.12× baseline), 22 sites, unobstructed camp→bridge→market→tower sightline, fine 1×1 pixel terrain, interiors/caves, adaptive graphics (`Auto`/`Low`/`Medium`/`High`/`Ultra`), fog-of-war map (`M`)
- [x] M2 • Isolated `saves_v2` namespace preserving legacy `saves` byte-for-byte, `Two Cups` proof rule (both routes, copy dedup, delayed courier delivery once, uninvolved merchant unaware)
- [x] M3 • All 9 institutions with MCP (`@modelcontextprotocol/sdk`) workshop scoping, A2A (`@a2a-js/sdk`) guild routing + loop guard, 18 NPCs with autonomous schedules & offline dialogue
- [x] M4 • 20 named encounters, 15 optional quests (3/district), 40 hidden finds (8/district, walkable-validated), caves (`Waterfall Cave`, `Echo Caverns`), recurring travelers
- [x] M5 • True Sight / Knowledge Lens / Whisperglass / Memory Lantern, Evidence Journal, Investigation Board, all 4 unset-at-start origins (cross-seed stable, convergence choice, fallback, immutable), all 5 endings including secret `Break the Cycle`
- [x] M6 • 75-file `tsc` + Biome lint, 49/49 Node tests, `rf_playtest.ts` Chrome run (0 errors, 25/253 chunks, 60–61 fps SwiftShader), screenshot critique & polish pass (fixed Library desk legs, distant tower overlap, Guild sightline, unclipped centered map modal, Echo Caverns crystals)
- [x] Visual & Onboarding Overhaul (Phases A–D) • Brass tree crest + embers, live 3D Traveler Selection (4 archetypes, 3 non-origin knacks, name), skippable 5-beat 3D intro montage + Your Purpose card, `0.5u` beveled cobbles, animated pixel river shader, foreground dither cutaway, staggered shingled half-timber buildings, chimney smoke, camp rubble arc, bespoke 3D encounter vignettes, visible `!`/`?` side-quest beacons, Notice Board contracts, HUD side-quest tracker, and tabbed Journal
- [x] `ROOTFALL_UI_REFERENCE` Visual & HUD Alignment • Exact `tokens.css` palette & antique brass/leather chrome across `index.html`, `rf_map_ui.ts`, `rf_journal_ui.ts` (brass-slot **Pack** inventory tab), `rf_character_select.ts`, and `rf_intro.ts`; exact 1280×800 HUD anchors, `126px` minimap with copper diamonds & fog-of-war, live remappable key bindings (`Controls & Keys`) wired to `hud.ts` tray & prompt; **all open-world exteriors upgraded to `estates.ts` handcrafted facades** (slate turret spires, stone voussoir arched doors, lancet windows, crimson/teal banners, brass crests, tavern copper tankard, forge waterwheel, Clock Tower belfry/hands, ivy rune arches, crypt rubble/stairs/mint pillars, Observatory astrolabe, voxel waterfall bars, grounded lambert blossoms); **all v2 interiors & caves upgraded to full `regions.ts` theater-set dioramas** with dynamic orbiting cutaway walls, warm tabletop lighting, per-floor accents (`Waterfall Cave` curtain + pool, `Clock Tower` gear, `Observatory` astrolabe, `Abandoned House` cup stool), and the hero's golden relic halo arc (`60 fps rAF`, `25/400` chunks, `0` browser errors)
- [ ] External / hardware • Live LLM providers, remote telemetry/embeddings, external LiveKit voice, 20-min multi-hardware Auto graphics benchmark, GPU byte profiling, fresh-human playtest study, and Blender asset pipeline (if installed later)
- [x] V2 interface polish • Clock title, traveler selection, HUD keycaps, map and field notes, responsive evidence board, and browser checks for keyboard map access, link creation and removal, and narrow layouts.
- [x] Replace the five-scene tour with a four-scene investigation, player-paced reading controls and an optional first interaction at camp. Verify replay and repeat inspection in isolated Chrome.
- [x] Explain the player's role, investigation and stakes directly on the title screen, including short landscape layouts.
- [x] Living title • Four locations, optional synthesized sound and thirteen tolls, illustrated game guide, settings, credits, feature strip, progress-dependent scenery, slot-aware New Journey and Continue recap.
- [x] First-person camera, directional interactions, mouse and keyboard look, focus and outdoor stargazing with named constellations. Verify camp interaction, bridge travel, graphics modes and indoor camera transitions in Chrome.
- [x] First-person Village Market finish • Improve edges, camera response, distant texture stability, lighting and close-up model detail. Compare the street in Chrome at standard and double pixel density.
- [x] Both views • Smooth orbit, zoom, gait and elevation. Add crouching, optional head motion, detailed nearby geometry, animated campfire, ambient occlusion, anti-aliasing and worker prefetch. Test both cameras on Ultra and count worker hits during play.
- [ ] Profile remaining first-visit stalls at the bridge and shader compilation on physical laptop GPUs. Compare cold and warm sessions before increasing draw distance.

## Local-first Cloudflare Pages release
- [x] Static landing and game, offline cache, browser campaign worker, IndexedDB slots, backup, restore and stale-tab protection. Node compatibility and SQLite isolation retained.
- [x] Optional chat-only Pages Function with D1 counters, provider fallback and offline replies. Tested locally in Chrome and workerd using simulated providers.
- [ ] Publish to the chosen production hostname, verify offline updates in Safari and Firefox, and test opt-in live dialogue with production bindings. See [release guide](docs/CLOUDFLARE_PAGES.md).

## Interactive exploration
- [x] Contextual first-person hand, optional close-ups in both cameras for cups, register, scale, press and observatory. Wind at market awnings, moving rain and dust, conversational gestures, positional river audio and mix controls.
- [ ] Evaluate physical laptop frame pacing, speaker balance and touch ergonomics. Additional exploration ideas include animated drawers, wind in trees and a persistent observatory discovery.

## Controls and movement
- [x] Cancel key capture on exit, reject duplicate and reserved bindings, repair existing conflicts and handle Space consistently.
- [x] Prevent movement snapback under delayed interactions. Regression coverage includes the camp inspection with a delayed reply.
