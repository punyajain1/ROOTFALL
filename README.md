# ROOTFALL • The Clock Tower Mystery

**ROOTFALL** is a single-player dark medieval isometric voxel RPG and investigative mystery about a village where records, rumors, memories, and machines disagree—and every AI-security concept lives inside the story itself.

You wake beside dying camp embers with two warm cups in the ash and a village ledger claiming you arrived alone. Crossing the lantern-lit Cinderwater river into **Whispering Village** opens a continuous `276×204` voxel world of **22 locations**, **9 interconnected institutions**, **18 named NPCs**, **5 core investigations**, **15 optional side quests**, **20 roadside encounters**, and **40 walkable hidden finds**. Every clue, route, origin reveal, and ending works **100% offline** with zero API keys required.

> **Design premise:** What you *think* happened (`playerTheory`, rumors, board links, dialogue) never decides authority. Only verified, dated, independent evidence, properly scoped tool permissions, and real player choices unlock doors, settle ledgers, reveal your forgotten origin, and shape the village’s ending.

---

## What you actually do in the game

1. **Choose your Traveler (no origin menu)** — Pick a name (or roll a random one), preview 4 live 3D archetypes (**Oxblood Wayfarer**, **Moss Ranger**, **Slate Scholar**, **Amber Lantern-Bearer**), and select a starting roadside knack. Your story **origin stays unset** until your own actions and corroborated proof uncover it.
2. **Watch the opening montage** — A skippable 4-beat live 3D camera sweep introduces the valley, the Clock Tower’s thirteenth pause, the nine institutions, and your cold camp—ending on a clear **Your Purpose** card. Replay it anytime from **Menu (`P`)**.
3. **Investigate the House with Two Cups & beyond** — Start at the camp cups and cross **Lantern Bridge** to the village square. Pursue **5 core investigations** with multiple viable routes (for example, correcting the dated archive register *or* gathering independent memory testimony), follow delayed courier deliveries moving across the valley, and verify receipts against duplicates using `sourceRoot` deduplication.
4. **Take on living side quests & encounters** — Accept or skip optional contracts posted on the market **Notice Board** and marked above NPCs (`!` / `?` world beacons), explore caves and marsh shrines, and resolve 20 handcrafted 3D roadside encounters.
5. **Use investigation tools & your grimoire** —
   - **True Sight (`1` / `V`)** — Reveals nearby institutional connections between characters.
   - **Knowledge Lens (`2`)** — Searches and compares recorded evidence, source roots, and dates.
   - **Whisperglass (`3`)** — Tracks in-transit delayed courier deliveries across the world and atlas.
   - **Memory Lantern (`4`)** — Highlights characters carrying personal testimony and echoes.
   - **Evidence Journal (`J`)** — 5 tabs: **Main Story**, **Side Quests**, **Evidence**, **Pack** (antique brass-and-leather inventory grid for tools, crowns, seals, and satchel items), and **World & Guilds**.
   - **Investigation Board (`B`)** — Corkboard for pinning your own links between people, places, and evidence (kept strictly separate from server-verified facts).
   - **Atlas Fog Map (`M`)** — Explores chunk-by-chunk from fog of war, lets you pin custom diamond markers and route notes, and unlocks fast travel only after visiting a site.
6. **Uncover 1 of 4 origins & choose 1 of 5 endings** — Resolve **4 origins** (*Forbidden Outsider*, *Forgotten Creator*, *Trapped Investigator*, *Architect’s Experiment*) via consequential actions plus independent corroboration (with a convergence choice if multiple qualify) and reach **5 InkJS endings** (*Liberation*, *Become the Architect*, *Escape*, *Restoration*, and hidden *Break the Cycle*).

---

## Visual direction & craft

ROOTFALL pairs the antique brass, leather, and parchment HUD specified in [ROOTFALL_UI_REFERENCE](ROOTFALL_UI_REFERENCE/README.md) with handcrafted voxel architecture reused from [estates.ts](estates.ts) and [regions.ts](regions.ts):
- **HUD**: Dark pine-fade location header (`aside`), `126px` circular brass minimap with copper diamonds and fog-of-war discovery, six-slot antique leather tool tray with nearest-neighbor pixel icons from `hud.ts` and live key bindings, gold-ruled action strip (`#prompt`), square `0px` controls, and visible `2px` `#F3D099` focus outlines.
- **Open world (`rf_chunks_v2.ts`, `rf_buildings.ts`)**: `5×5` streamed chunk window (`12×12` units/chunk) with `0.5u` beveled cobbles, stepped dark pines, grounded lambert-lit blossoms, animated world-space pixel river dashes, foreground dither cutaway, and handcrafted exteriors (`estates.ts` turret spires, arched voussoir doors, lancet windows, crimson/teal banners, tavern tankard sign, spinning forge waterwheel, Clock Tower belfry/hands, ivy rune arches, crypt stairs with twin mint pillars & skull crest, Observatory astrolabe, and voxel waterfall bars).
- **Theater-set interiors & caves (`regions.ts`)**: Every enterable building and cave mounts a dense `12×12` diorama surrounded by `#070814` void (or deep teal dashed water for Memory House and Messenger’s Guild), with ornate diamond carpets, 3-wall bottle racks, colorful bookcases, triple forge hearths, Undercrypt sarcophagi and skull altar, Citadel stained glass, dynamic orbiting cutaway walls, warm localized lighting, and per-floor accents (`Waterfall Cave` curtain + pool, `Clock Tower` gear wheel, `Observatory` armillary astrolabe, `Abandoned House` cup stool).
- **Adaptive graphics (`rf_graphics.ts`)**: `Auto` (starting `Medium`) plus manual `Low` (`0.5×`, shadows & bloom off), `Medium` (`0.75×`, `1024px` shadows, subtle bloom), `High` (`1×`, `2048px` shadows), and `Ultra` (`1×`, `2048px` shadows, rich bloom & denser foliage). Presets switch live with zero world rebuild and identical clues, collisions, and outcomes.

---

## Play locally

Requires **Node 24.13+** and a desktop browser with WebGL2.

```sh
npm ci --ignore-scripts
npm start
```

Open `http://127.0.0.1:4173` and select **New Game**.

### Default Controls (remappable via `P → Controls & Keys`)

| Key | Action |
|---|---|
| `WASD` / Arrows | Move (`Shift` to sprint) |
| `Q` / `E` | Orbit camera (`N` faces north, scroll zooms) |
| `F` | Interact, inspect clues, enter doors, exit glowing waygates |
| `J` | Evidence Journal & **Pack** (inventory) |
| `M` | World Atlas fog-of-war map, markers & fast travel |
| `B` | Investigation Board (corkboard links) |
| `1` / `V`, `2`, `3`, `4` | True Sight, Knowledge Lens, Whisperglass, Memory Lantern |
| `P` | Menu (Graphics, Controls & Keys, Save Slots, Replay Intro, Restart) |
| `Esc` | Close panels or cancel an active reply |

---

## AI Security & Protocol Systems

ROOTFALL teaches AI security through playable systemic rules rather than slides or shell challenges (no real targets, secrets, or network tools exist inside gameplay):
- **Source provenance & copy deduplication**: Duplicate reports descended from one torn page share a `sourceRoot` and never count as independent corroboration.
- **Scoped MCP tool authority (`@modelcontextprotocol/sdk`)**: Gearwright Workshop validates `lock_press_rights` via strict Zod schemas and rejects excess privileges (`mint_keys`) or unquarantined slips.
- **A2A guild routing (`@a2a-js/sdk`)**: Messenger’s Guild executes in-process `dispatchGuildA2A` tasks with sender/recipient allowlists, scope checks, and loop prevention.
- **Authoritative server boundary**: Client UI, `playerTheory`, rumors, corkboard links, and LLM output never mutate permissions or grant access. All mutations pass through `/api/v2` with same-origin, Host, Content-Type, cookie, rate-limit, busy-lock, and optimistic `expectedRev` (`409`) checks.
- **Deterministic simulation + optional LLM dialogue**: Movement, NPC schedules, and delayed courier deliveries (`ScheduledTask`) run with zero LLM calls. Optional remote dialogue (`gateway.ts`) stays strictly offline by default.

---

## Save Isolation & Optional Providers

- **Redesigned campaign saves**: Stored strictly in SQLite table `saves_v2` (`campaign: "rootfall-v2"`, `schemaVersion: 2`, `generatorVersion: 1`) across 3 story slots + 1 unlocked Sandbox slot.
- **Original legacy saves**: Preserved untouched in SQLite `saves`. If only legacy saves exist, **Continue** stays disabled with a note explaining they are preserved separately. Legacy `/api` endpoints remain active for compatibility tests.
- **Optional LLM providers**: Leave `PROVIDER=offline` for zero remote inference. To test remote providers, copy `.env.example` to a private `.env`, set your keys and ordered `PROVIDER` list, and run `node --env-file=.env server.ts`. Shared `inference` provider budget counters persist independently of campaign resets. See [Provider guide](docs/PROVIDERS.md) for limits and privacy.

---

## Architecture Overview

| Layer | Modules |
|---|---|
| Shared (browser + server) | `rf_types.ts`, `rf_seed.ts`, `rf_world_map.ts`, `rf_catalog.ts`, `rf_movement.ts`, `rf_npc_sim.ts`, `rf_graphics.ts` |
| Browser rendering & UI | `rf_game.ts`, `rf_chunks_v2.ts`, `rf_buildings.ts`, `rf_textures_ext.ts`, `rf_map_ui.ts`, `rf_journal_ui.ts`, `rf_character_select.ts`, `rf_intro.ts`, `hud.ts`, `controls.ts`, `post.ts`, `audio.ts`, `estates.ts`, `regions.ts`, `textures.ts` |
| Server-only (off browser allowlist) | `rf_store.ts`, `rf_ink_v2.ts`, `rf_agents_v2.ts`, `rf_engine.ts`, `rf_api_v2.ts`, `gateway.ts` |
| Entry & tests | `server.ts`, `index.html`, `rf_world.test.ts`, `rf_campaign.test.ts`, `rf_server.test.ts`, `rf_playtest.ts` (+ legacy `*.test.ts` suites) |

---

## Verification & Status

Run checks (loopback tests require local socket permission):

```sh
npm run check         # tsc, Biome lint (75 files), 49/49 Node tests
node rf_playtest.ts   # isolated temp SQLite server (port 4197) + headless Chrome
```

- **Verified locally (offline)**: Strict TypeScript (`tsc`), Biome lint (**75 files**, 0 errors/warnings), **49/49 Node tests** (36 legacy + 13 v2), Recast WASM navigation checks, and headless Chrome (`60 fps rAF` SwiftShader at `1280×800` Medium, `25` resident / `400` released chunks, live `M→G→M` key remap, `1024×600` & `480×800` responsive layouts, Low bloom-off / Ultra / Auto presets, `2px` focus outline, `0` browser errors, byte-for-byte legacy `saves` preservation).
- **Mocked / offline-only**: Multi-provider `gateway.ts` failover and streaming tests use mocks; gameplay dialogue verified via deterministic `Offline guide`.
- **Unverified / external**: Live LLM providers (`Groq`, `Gemini`, `OpenRouter :free`, `Ollama`, compatible endpoints), remote embeddings, OTLP/Langfuse collectors, external LiveKit voice, 20-minute physical laptop `Auto` benchmarks, OS/GPU byte-level profiling, fresh-human playtest study, and Blender asset authoring (Blender not installed).

---

## Documentation

- **Active design & engineering**: [Project summary](PROJECT_SUMMARY.md) · [Roadmap](ROADMAP.md) · [Development log](DEVELOPMENT_LOG.md) · [Story bible](docs/STORY_BIBLE.md) · [World map](docs/WORLD_MAP.md) · [Gameplay design](docs/GAMEPLAY_DESIGN.md) · [NPC system](docs/NPC_SYSTEM.md) · [Art direction](docs/ART_DIRECTION.md) · [UI reference](ROOTFALL_UI_REFERENCE/README.md)
- **Technical reference**: [Architecture](docs/ARCHITECTURE.md) · [AI systems](docs/AI_SYSTEMS.md) · [Security model](docs/SECURITY_MODEL.md) · [Providers](docs/PROVIDERS.md) · [Setup](docs/SETUP.md) · [Testing](docs/TESTING.md) · [Performance](docs/PERFORMANCE.md) · [Deployment](docs/DEPLOYMENT.md) · [Credits](docs/REPOSITORY_CREDITS.md)
- **Legacy reference**: [Legacy design](docs/GAME_DESIGN.md) · [Practice modes](docs/MODES.md) · [Repository utilization](REPOSITORY_UTILIZATION.md)
