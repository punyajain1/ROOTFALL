# Architecture

## Browser edition

The [Pages build](CLOUDFLARE_PAGES.md) bundles the game separately from the optional chat Function. The service worker caches versioned static assets. The game’s dedicated Web Worker executes `src/campaign` rules, including Ink scenes and local simulations of guild and workshop permissions. The renderer sends requests through `src/local/transport.ts`. IndexedDB transactions reject stale writes. Backups and imports are local. Device owners can modify local state, so it cannot establish online privileges.

Only opted-in NPC questions cross the network during gameplay. The Function validates the request, reserves a D1 quota for each provider attempt and returns untrusted dialogue. Game progress stays under deterministic campaign rules. No Node server modules are shipped to players.

## Node edition and legacy systems

The loopback Node process serves type-stripped modules and a fixed Three.js import map. game.ts predicts motion, queues steps and flushes before actions. world.ts replays identical collision rules on both sides. art.ts owns the village and reusable character rigs. regions.ts creates just the current destination. atlas.ts draws the kingdom and interface.ts handles menus. Canvas and the DOM share input. Slot state is independent of render objects.

POST /api accepts same-origin JSON. Empty body loads or opens a session. Operations include walk (steps), tool (name), talk (text), reset, rewind, slot (id), travel (id), skill (id), benchmark (id), query (q). Successful replies carry s, active and line. Query includes edges, results, balances and 4 lightweight slot summaries. Streaming talk emits application/x-ndjson snapshots with text followed by the final state. No raw upstream frames are forwarded. The client queues movement, flushes on `pagehide` via `keepalive` fetch, and rejects overlapping actions. The server skips SQLite writes when unchanged and rejects concurrent requests on a save with 409.

SQLite saves(id TEXT PRIMARY KEY, data TEXT) contains a JSON book with active, slots and optional checkpoints. Old single-state rows upgrade on load with defaults in simulation.ts. Slots 0–2 are story saves and 3 permits unlocked travel. Checkpoints are captured on relic awards. The inference(provider TEXT PRIMARY KEY, budget TEXT) table stores provider counters without prompts or keys.

quest.ts binds the nearby NPC to a scoped MCP server and paired client. Tools delegate to story.ts. OpenTelemetry spans project safe decisions into the event list. diplomacy.ts uses the official A2A handler for six dispatches. Agents consume filtered retrieval and generate text via gateway.ts. See AI_SYSTEMS.md and KNOWLEDGE.md.

## Fractured Kingdom overworld

Region 0 contains the full outdoor coordinate space. geography.ts is shared between the browser and server for doors, bounds, river crossings and cell geometry. world.ts retains the village collision footprint, including the northern vault. The renderer builds 12-unit cells from coordinates in chunks.ts. A 5×5 window moves with the player. Each step across a straight cell boundary releases five old cells and builds five new ones. Crossing both axes in one frame changes nine. No network fetch or model call is required for terrain. The shared texture, two character rigs, hero, lights and postprocessing pipeline live across transitions. The village is a separate larger set, released away from town or inside an interior. Mesh, geometry, instance and material disposal is explicit. Interior scenes release the entire outdoor window and rebuild at the return position.

Additional POST /api operations are begin for a pristine prologue, outside at an interior gate and investigate with site ID 9 or 10. Travel checks chapter, proximity or prior discovery. The sandbox can skip discovery. Quest state, visits and discoveries live in the save, never in a render chunk.

## ROOTFALL v2 Architecture (`/api/v2` + `saves_v2`)

The redesigned single-player open world runs alongside the retained legacy `/api` backend:
- **Browser-safe shared modules** (`rf_types.ts`, `rf_seed.ts`, `rf_world_map.ts`, `rf_catalog.ts`, `rf_movement.ts`, `rf_npc_sim.ts`, `rf_graphics.ts`) run identically in Node and Chrome for collision, elevation (`heightAt()`), PRNG, NPC routes, and adaptive quality tiers.
- **Browser rendering & UI** (`rf_game.ts`, `rf_chunks_v2.ts`, `rf_buildings.ts`, `rf_textures_ext.ts`, `rf_map_ui.ts`, `rf_journal_ui.ts`, `rf_character_select.ts`, `rf_intro.ts`) reuse `estates.ts` for open-world site exteriors, `regions.ts` for all `12×12` theater-set interiors/caves (with dynamic orbiting wall cutaways and per-floor accents), `hud.ts` pixel icons, `controls.ts` live remappable bindings, `post.ts` bloom pipeline, and `audio.ts` Web Audio engine.
- **Server-only authority** (`rf_store.ts`, `rf_ink_v2.ts`, `rf_agents_v2.ts`, `rf_engine.ts`, `rf_api_v2.ts`) stays strictly excluded from the `server.ts` browser module allowlist (verified by `rf_server.test.ts`).
- **Isolated storage**: `saves_v2(id TEXT PRIMARY KEY, data TEXT)` stores `{ campaign: "rootfall-v2", schemaVersion: 2, generatorVersion: 1, active, slots }` separately from legacy `saves` (read-only check only for the title-screen preservation notice). Shared `inference` provider budget counters persist independently of campaign resets.
- **Protocol & narrative integration**: `rf_engine.ts` runs authoritative rules, `Two Cups` proof & `sourceRoot` dedup, delayed `ScheduledTask` deliveries, and scoped `@modelcontextprotocol/sdk` workshop tool checks; `rf_agents_v2.ts` runs `@a2a-js/sdk` guild routing and offline/gateway dialogue; `rf_ink_v2.ts` drives InkJS 2.4.0 scenes and all 5 ending epilogues.
