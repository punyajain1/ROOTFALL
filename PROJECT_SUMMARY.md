# ROOTFALL • 2026-12-19

[Agent handoff · setup, code map, verification and next work](AGENT_HANDOFF.md)

## Seize the Kingdom

**Field actions** • Shift + F handles the tracked commission directly when there is one action. F opens alternatives. All 19 paid contracts use nearby world targets. Bread before dawn now has an offline market-to-market browser test.

**[Bread before dawn](docs/CROWNS.md#the-grain-escort)** • Track paid jobs in the HUD. In a shortage, choose the untimed escort, inspect the tally inside Alder Farmstead, repair or replace the wagon and bring grain through the road post. The short timed routes remain available.

**[First bell](docs/FIRST_FIFTEEN.md)** • Start a fresh kingdom to play the timed inspection. Find cover or outrun Ash, then decide whether the village eats first or Cedric gets paid. His memory and the market reflect the first delivery. Settle the cost at the market board. Existing saves skip the new opening.

**Field encounters** • [Hunting and ambushes](docs/CROWNS.md#hunting-and-ambushes) cover the public boar hunt and both commissions from Finn and Dorian. In both views, block light attacks with **2**, dodge heavy attacks with **3** and strike with **1** during the green opening. Enemies attack in real time.

**Six scripted specialists** • Open **J → Find paid work** for 12 [private commissions](docs/CROWNS.md#six-specialists), daily routines and independent reputation. The AI roster stays at 18.

**Paid work** • Press **F** at the Village Market board or ask a posting agent about paid work. Take up to two [contracts](docs/CROWNS.md#paid-contracts) and check **J → Active contracts** for deadlines and clues. The seven routes respond to payroll, shortages and treasury balances.

Press **F → Private business** to carry letters, trade or negotiate. Try “Offer 5 crowns” and confirm the price separately. **J → Royal ledger** tracks income, favors, investigations and payroll. See the [crowns and corruption guide](docs/CROWNS.md).

Press **J** for a shortage contract, risk level and contact intelligence. Listen to an agent for personal terms. The Memory House now checks Treasury credentials. With all six outside seats and the throne, return to the Architect to ratify ROOT and vote on a law. See the [playable checkpoint](docs/SINGLE_PLAYER_SANDBOX.md#playable-build-checkpoint) for controls and limits.

**The missing key** • Ask Tomas to “Listen for debts and grudges”. At Flint, try “I’ll cover your tavern tab” or “I’ll tell Seraph about your key”. Check J, append the master key and approach Seraph. [Remaining single-player plan](docs/SINGLE_PLAYER_SANDBOX.md).

Choose **Seize the Kingdom** or **Resume the Kingdom**. Existing crossing attempts continue in slot 3. Eighteen agents share seven institutions and four independent roles. Hold both members of a pair to control a seat. See the [implementation plan and full relationship graph](docs/KINGDOM_IMPLEMENTATION_PLAN.md).

1. Talk with **F**. Get Bram to deliver grain and silver in either order to secure all three bridge officers. Two alarms cause a temporary lockdown. You can also leave the bridge early to alter the market board or guild roll.
2. Use **J** for the council ledger and **M** for the roster, locations and outstanding endorsements. Ask an agent about their rule. Use typed orders or choices. A mistaken order can alert a contact. Ask for a review, or have a sworn contact recall warnings.
3. Recruit Lina or Vale to ride to posts from the map. Redirect an agent to the market, ask for a report or spend an available seal on a contact. Ten physical records offer alternatives to an endorsement.
4. At two outside seats, Isolde can review questionable records. Use the ledger to find her witnesses. A failed review can cost you a leader. Ask Tomas about rumors, Lina about debts and Rowan about the cave path.
5. With three outside seats, have Aldric add succession to the agenda and approach the Architect. Release the council, recruit Isolde to rule through her, or secure all six outside seats to claim the crown.

**P → Kingdom · Orders & influence** lets you restart or end this run. **Return to free exploration** discards the campaign attempt and restores the parked Sandbox. The original investigation remains under **Saved Journeys → Clock Tower Mystery**. Live conversation is optional.

## Local-first Pages release

Run `npm run preview:pages` after `npm ci --ignore-scripts`. Open http://127.0.0.1:4174 and run `npm run test:pages` in another terminal. Run `npm run test:chat` separately for a local D1 and workerd check using simulated providers. See [deployment instructions](docs/CLOUDFLARE_PAGES.md).

The browser runs shared `src/campaign/` rules inside `src/local/campaign-worker.ts`, stores saves in IndexedDB and caches the game for offline play. Personal Groq and Gemini keys connect directly from the worker for the session. Only shared chat uses `/api/chat`. Ask an agent what they remember or why they passed on a report. With three seats, ask Aldric to cap guild fees and watch the vote in the ledger. D1 holds usage counters only. Local protocol simulations share gameplay checks with the Node edition. The Node edition retains SQLite, MCP and A2A. The server module allowlist below applies to Node. Public deployment and real provider traffic remain unverified.

Redesigned single-player 3D voxel dark-fantasy investigative open world built alongside preserved legacy backend systems and isolated legacy saves.

## Resume
On Node 24.13+:
- `npm run check` — strict TypeScript (`tsc`), Biome lint across **114 files**, and **71/71 Node tests** (36 legacy + 35 v2). Loopback socket tests (`server.test.ts`, `streaming.test.ts`, `rf_server.test.ts`) require loopback permission.
- `npm start` — runs loopback server at `http://127.0.0.1:4173` (serves redesigned v2 UI at `/` backed by `/api/v2` and preserves legacy `/api` for compatibility tests).
- `node scripts/rf_playtest.ts` — launches isolated temp SQLite server (port 4197, `PROVIDER=offline`) seeded with a legacy save row, runs headless Chrome verification across title/legacy isolation, opening camp, Lantern Bridge, graphics presets, Village Market, True Sight, Fog Map + custom marker, Journal, Investigation Board, reload Continue, Clock Tower, Archive, Workshop, Memory House, caves, and landmarks, captures `screenshots_v2/*.png`, and verifies byte-for-byte legacy save preservation.
- `npm run playtest` — legacy browser suite against `:memory:` port 4198 (targets the older `/` DOM UI; retained untouched).

## Module Map (v2 — structured layout)
- **Browser-safe shared modules (`src/shared/`)** (allowlisted in `src/server/server.ts`): `rf_types.ts`, `rf_seed.ts`, `rf_world_map.ts`, `rf_catalog.ts`, `rf_movement.ts`, `rf_npc_sim.ts`, `rf_graphics.ts`.
- **Browser rendering & UI (`src/client/`)** (allowlisted in `src/server/server.ts`): `rf_textures_ext.ts`, `rf_buildings.ts`, `rf_chunks_v2.ts`, `rf_map_ui.ts`, `rf_journal_ui.ts`, `rf_character_select.ts`, `rf_intro.ts`, `rf_game.ts` (reuses `src/legacy/estates.ts`, `regions.ts`, `post.ts`, `audio.ts`, `hud.ts`, `controls.ts`).
- **Server-only authority (`src/server/`)** (excluded from allowlist, verified by `tests/rf_server.test.ts`): `server.ts`, `rf_store.ts`, `rf_ink_v2.ts`, `rf_agents_v2.ts`, `rf_engine.ts`, `rf_api_v2.ts` (reuses `src/legacy/gateway.ts`).
- **Legacy v1 modules (`src/legacy/`)**: Original campaign & shared handcrafted assets (`estates.ts`, `regions.ts`, `hud.ts`, `controls.ts`, `audio.ts`, `post.ts`, `gateway.ts`, etc.).
- **Tests & runners (`tests/`, `scripts/`)**: `tests/rf_world.test.ts`, `tests/rf_campaign.test.ts`, `tests/rf_server.test.ts`, `tests/test.ts`, legacy `tests/*.test.ts`, `scripts/rf_playtest.ts`, `scripts/verify.ts`, `scripts/play.ts`, `scripts/inspect.ts`.
- **Images (`images/`)**: Curated showcase shots in `images/screenshots/`, archived root shots in `images/legacy/`, automated captures in `screenshots_v2/`.

## Redesigned Open-World Build (M0–M6)
- **World scale & geometry (`rf_world_map.ts`, `rf_chunks_v2.ts`, `rf_buildings.ts`, `rf_textures_ext.ts`)**: Continuous `276×204` world (`x ∈ [-138, 138]`, `z ∈ [-102, 102]`). Flood-fill reachable outdoor area: **54,619 sq units (8.12× legacy 6,730 baseline)**. Shared `heightAt()`, winding Cinderwater river + 5 bridges, 22 physical sites (20 named locations across 5 districts + Roadside Camp + Abandoned House), fine 1×1 seamless pixel terrain voxels, district biomes, coarse distant Clock Tower silhouette (auto-hidden up close), animated flames/waterwheel/windmill/clock hands/lanterns/waterfall, furnished interiors and subterranean caves (`Waterfall Cave`, `Echo Caverns`), 5×5 chunk window with nearest-first 1/frame travel queue and explicit GPU disposal.
- **Fresh isolated save namespace (`rf_store.ts`, `rf_api_v2.ts`)**: Node edition saves live strictly in SQLite `saves_v2` (`campaign: "rootfall-v2"`, `schemaVersion: 2`, `generatorVersion: 1`). Legacy `saves` table is untouched and only checked read-only to disable **Continue** and show `"Earlier saves from the original campaign are preserved separately."` Shared `inference` provider budget ledger stays independent of resets.
- **Nine institutions & autonomous NPCs (`rf_catalog.ts`, `rf_npc_sim.ts`, `rf_engine.ts`, `rf_agents_v2.ts`)**: Library, Workshop (real `@modelcontextprotocol/sdk` scoped `lock_press_rights` tool), Memory House, Messenger’s Guild (real `@a2a-js/sdk` routing with loop guard), Market (atomic capped trade), Tavern (witnesses vs distorted rumors), Guard Station (signed permit checks), Town Hall (petition review, Dawn/Dusk seals, mandate audit), and Clock Tower. 18 named NPCs with voice samples, objectives, duties, contacts, daily route graphs, carried props, and memory separation.
- **Investigations, abilities, board & map (`rf_movement.ts`, `rf_journal_ui.ts`, `rf_map_ui.ts`, `rf_game.ts`)**: 5 core investigations led by **The House with Two Cups** (both `register` and `memory` routes, copy deduplication via `sourceRoot`, delayed courier deliveries `ScheduledTask` committing once, uninvolved merchant stays unaware). True Sight (`1`/`V`), Knowledge Lens (`2`), Whisperglass (`3`), Memory Lantern (`4`), Evidence Journal (`J`), interactive Investigation Board (`B`), full-screen fog-of-war map (`M`) with persistent custom markers, route notes, and server-verified fast travel.
- **World density (`rf_catalog.ts`)**: 20 distinct encounters, 15 optional quests (3 per district), 40 hidden finds (8 per district, validated walkable!).
- **Four Origins & Five Endings (`rf_ink_v2.ts`, `rf_engine.ts`)**: `origin` starts unset (`""`), never random or menu-chosen, never decided by `playerTheory`. All 4 origins (`forbidden_outsider`, `forgotten_creator`, `trapped_investigator`, `architect_experiment`) resolve from consequential action + independent corroboration with InkJS reveals, multi-eligible player convergence choice (no clue-order tie-break!), guaranteed offline fallback lead, and immutability once locked. All 5 endings (`liberation`, `become_architect`, `escape` reflecting `warnedActors`, `restoration`, and hidden secret `break_the_cycle`) work offline via InkJS epilogues.
- **Adaptive graphics (`rf_graphics.ts`, `post.ts`)**: `Auto` (starting Medium) + manual `Low` (0.8×), `Medium` (1×), `High` (up to 1.25×), `Ultra` (up to 1.5×), all pixel-budget limited. Warmup/pause/travel-stall isolation, 2×5s `>33ms` p95 downgrade, 30s `<22ms` p95 upgrade, 10s cooldown, live effective tier readout, zero world rebuild on switch, identical clues/collisions/outcomes.

## Verified vs Mocked vs Unfinished
- **Verified (automated + offline Chrome)**: 114-file `tsc` + Biome lint (0 errors/warnings); **71/71 Node tests** (36 legacy + 35 v2 including Traveler customization & side-quest lifecycle); Recast WASM connectivity on camp→Clock Tower & legacy doors; `node scripts/rf_playtest.ts` (62 fps camp rAF, 25 steady / 510 released chunks, 0 browser errors, live key remapping `M→G→M` on tray, legacy SQLite row byte-for-byte intact); side-by-side visual comparison against `ROOTFALL_UI_REFERENCE/` (`01-undercrypt.png`–`04-capital.png`) and all 8 original `regions.ts` interior screenshots across `screenshots_v2/*.png` covering exact HUD tokens/geometry, 1280×800 / 1024×600 / 480×800 narrow layout, Low (bloom off) / Ultra / Auto presets, `2px` focus outline, antique leather-and-brass **Pack / Inventory** tab, `estates.ts` handcrafted open-world exteriors (fixing `observatory` door z-fighting + adding tankard crest, spinning waterwheel, Clock Tower belfry, waterfall bars, astrolabe ring, and shrine monoliths), grounded lambert blossoms (no unlit confetti dots), warm amber Village Market paving & striped stalls, deep teal river dashes, `regions.ts` theater-set dioramas for all v2 interiors & caves with dynamic orbiting wall cutaways, warm lighting & per-floor accents, and the hero's golden relic halo arc.
- **Mocked / Offline-only**: `gateway.ts` multi-provider routing tested with mocks; gameplay & dialogue verified via deterministic `Offline guide`.
- **Unverified / Open**: Live LLM providers (`Groq`, `Gemini`, `OpenRouter :free`, `Ollama`, compatible endpoints), remote neural embeddings, live OTLP/Langfuse collectors, external LiveKit voice, dedicated/integrated/Apple Silicon laptop hardware 20-minute Auto frame-time benchmarks, GPU byte-level profiling (only renderer geometry/texture counts tracked), fresh-human playtest study, and Blender asset authoring (Blender not installed). Legacy `play.ts` targets the legacy `/api` game UI and would need a separate legacy HTML host if run interactively against `/`.

## UI polish checkpoint
The v2 title uses a brass clock crest. Traveler choices show selected states, and the HUD separates captions from key prompts. The map supports keyboard opening, larger labels and a compass. Field Notes groups evidence with its source. Threads of Evidence lays out clues in expanding rows without changing saved positions or link IDs. See index.html and src/client/rf_game.ts, rf_character_select.ts, rf_journal_ui.ts and rf_map_ui.ts. Offline checks passed across all 49 tests and the isolated Chrome journey. Physical mobile devices and live providers remain untested.

## First investigation
The separate Clock Tower Mystery prologue leads from two warm cups to a suspicious register and a lapse in the courier’s memory. Four scenes teach how to investigate. A personalized guide shows current bindings and two routes. New travelers can inspect the cups immediately through the ordinary camp action or explore freely. Replay from the pause menu returns to the current game without initiating an inspection. Reduced motion starts the story paused.

## Title screen premise
The cover opens at the disputed crossing with a crown and eye crest. A three-shot prologue introduces the dead king’s order and leads directly to Bram. The premise stays visible on short screens.

## Living title and Continue
The home menu in src/client/rf_home.ts now introduces the only human in a kingdom of agents and offers five illustrated field-guide pages, Saved Journeys, graphics, optional sound, scene playback and credits. Continue previews the active traveler, location, investigation, recent clue or public event and next lead. New Journey uses a vacant story slot or asks which journey to replace. The pause menu can return to the title. The reel borrows streamed scenery and changes with campaign flags without moving the player. Sound starts off and reduced motion starts the camera paused.

## First-person exploration and night sky
The overhead camera remains the default. C switches to an eye-level perspective camera with drag or captured mouse look, focus, wheel zoom and directional selection among nearby interactions. T opens an outdoor stargazing view with seven named constellations and restores the previous orientation on return. The sky and moon use an original, locally generated texture. Outdoor first-person lighting stays dark independently of the simulation clock. Save rules and collision are unchanged.

## First-person market finish
Market stalls use joined, scalloped canvas, braced timber, brass fittings, fruit bins and faceted produce. Shared lantern frames, lit house elevations and clearer paving improve eye-level exploration. The canvas uses smooth scaling, mipmapped textures, bounded display-density scaling and edge antialiasing. First-person look and focus ease over time unless reduced motion is active. No changes to save data or permissions.

## Both camera modes

Use C to change view and hold X to crouch. Graphics & Display includes head motion, effective quality, p95 frame interval and worker hit count. The renderer uses Three.js SMAA and N8AO on High and Ultra. Ultra adds hardware-limited multisampling. Shared scene changes include nearby bevels, normal maps, distance-driven character gait, animated hinges after permitted transitions, fire, sparks, lamp shafts, water highlights, wind and sky haze. Terrain data is prepared by a module worker with a bounded cache. See docs/PERFORMANCE.md for tier budgets, fallback behavior and measurement limits.

## Interactive objects and atmosphere
The shared browser client has a contextual Three.js glove, optional SVG inspections and environment audio. The local and Node campaign rules retain ownership of evidence and permissions. No new dependencies, save fields or online services. Release archives in dist grew by 4,821 bytes each compared with the first Pages build.

## Controls and movement
The Field Guide rejects conflicting shortcuts, normalizes Space and cancels capture when focus leaves the remap button. Older conflicting assignments are repaired on load. Movement pauses while an action is pending and stale idle polls cannot rewind fresh steps.
