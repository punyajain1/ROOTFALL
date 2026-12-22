# Kingdom-only release · full change record

Date: 2026-12-22 · Branch: `kingdom-only` (local) · Base commit: `485def1`, tagged `pre-kingdom-only` (local)

**Git status: nothing is committed, staged or pushed.** All changes below are uncommitted working-tree changes. The tag and branch exist only on this machine. To see the old version at any time: `git show pre-kingdom-only:<path>`. Totals for tracked files against `HEAD`: 180 files changed, 1,712 insertions and 23,854 deletions, plus 16 new files.

## 1. What the owner asked for

1. Seize the Kingdom is the only story: a human takes over an AI kingdom with real-world hacks, tricks and bribery. Remove old game code that is not required, but keep the visuals of the map.
2. The 18 in-game agents are autonomous. They decide for themselves, their decisions change the game, and the player must trick them with AI-hacking techniques to proceed.
3. The whole game runs in the player's browser, which acts as its server, and stays lightweight.
4. Decisions: approve the cleanup · discard old saves · keep free exploration (Sandbox) · turn the old investigation tools into spying tools · keep the six specialists scripted · personal AI keys only · do not push anything to git.

## 2. Deleted

### Old game code (`src/legacy/`, 27 files)
`agents, art, atlas, bell, chunks, content, contracts, diplomacy, game, gateway, geography, interface, knowledge, mcp_services, modes, quest, relics, routines, sandbox_lab, scrolls, sight, simulation, story, telemetry, trials, voice, world` (all `.ts`). These were the original chapter game, the Hall of Trials, the Guardrail Lab, the model gateway, the MCP and A2A services and the legacy world.

### Still needed by the renderer, so moved (not lost)
`audio.ts, controls.ts, estates.ts, regions.ts, hud.ts, post.ts, textures.ts` moved from `src/legacy/` to `src/client/` with identical content, except that `hud.ts` lost its unused legacy `titleScreen()` (it now keeps only the toolbar icons). Imports were updated in `rf_buildings.ts`, `rf_intro.ts`, `rf_game.ts` and `tests/rf_controls.test.ts`.

### Node edition (`src/server/`, 6 files)
`server.ts, rf_store.ts (SQLite saves), rf_api_v2.ts (/api/v2), rf_engine.ts (real MCP press tool), rf_agents_v2.ts (real A2A guild), rf_ink_v2.ts (Ink scenes)`. Also `Dockerfile` and `.dockerignore`.

### Clock Tower Mystery
- `src/campaign/scenes.ts` (InkJS bell, cup mark, origin reveals, ending epilogues), `src/campaign/guild.ts` (guild routes), `src/campaign/workshop.ts` (press rights).
- `src/client/rf_journal_ui.ts` (mystery journal and investigation board), `rf_inspect.ts` (cup, register, press close-ups), `rf_character_select.ts` (traveler selection screen), `rf_transport.ts` (Node `/api/v2` transport).
- From `src/campaign/rules.ts`: every mystery operation (accept, decline and track quests, `collect_find`, `encounter`, the mystery prop cases, about 30 mystery actor actions, origins, endings, `set_theory`, board links, `track_investigation`, `query_lens`), the Two Cups proof rule, origin eligibility, endings, scheduled courier tasks and evidence helpers.
- From `src/shared/rf_catalog.ts`: 9 institution definitions, 5 investigations, 4 origins, 5 endings, 15 side quests, 40 hidden finds, starter quests, starting knacks, random names and the old ability labels.
- From `src/shared/rf_types.ts`: evidence, events, tasks, investigations, quests, encounters, origin, ending, board, theory, seals, abilities, xp, workshop, caravan and petition fields, and the warned/disagreed actor fields.
- From `src/shared/rf_movement.ts`: the seven mystery-only props (`camp_cups, abandoned_cup, abandoned_ext_mark, archive_blueprints, tower_door_mark, tower_mechanism, tower_record`), find and encounter interaction targets.
- From `src/shared/rf_npc_sim.ts`: `courierPosition()`.
- From `src/client/rf_buildings.ts`: `buildFindBeacon()` and `buildQuestBadge()`.
- From `src/client/rf_game.ts`: quest badges, find beacons, encounter interactions, inspection cards, the mystery journal, investigation board (B key), Knowledge Lens search, old ability overlays, slot menu, traveler selection, mystery HUD lines and animations tied to mystery state.
- From `src/client/rf_home.ts`: “Clock Tower Mystery” and “Continue Clock Tower”.
- From `src/client/rf_intro.ts`: the four-scene mystery prologue.

### Shared chat service
`functions/api/chat.ts`, `cloudflare/chat.ts`, `cloudflare/budget.sql`, `cloudflare/bindings.d.ts`, `pages/_routes.json`, and the `/api/chat` fallback, “Enable shared dialogue” button and `"shared"` access mode.

### Tests and scripts
- Tests (15): `bell, campaign, gateway, geography, knowledge, lab, modes, navigation, simulation, server, streaming, rf_server, rf_campaign` (`.test.ts`), `tests/test.ts`, `tests/recast.d.ts`.
- Scripts (5): `play.ts, verify.ts, inspect.ts, rf_playtest.ts` (Node world playtest), `test-chat.mjs`.

### Docs (15)
`ROOTFALL_PLAN.md, REPOSITORY_UTILIZATION.md, docs/BRIEF.md, GAME_DESIGN.md, MODES.md, KNOWLEDGE.md, CONTENT_CREATION.md, PROVIDERS.md, DEPLOYMENT.md, SETUP.md, STORY_BIBLE.md, STOLEN_CHARTER_PLAN.md, ROOTFALL_IMPLEMENTATION.md, survey.md, NPC_SYSTEM.md, AI_SYSTEMS.md`. NPC_SYSTEM and AI_SYSTEMS were replaced by `docs/AGENT_MINDS.md`.

### Images
- `images/legacy/` (26 screenshots of the original game).
- Mystery screenshots: `images/screenshots/intro-valley, investigation-board, journal-pack, journal-quests, traveler-select` (`.png`).

### Packages (`npm uninstall --ignore-scripts`, 177 packages removed from `node_modules`)
`@a2a-js/sdk, @modelcontextprotocol/sdk, @opentelemetry/api, @opentelemetry/sdk-trace-base, inkjs, recast-navigation, wrangler, miniflare, @cloudflare/workers-types`. `package.json` and `package-lock.json` were updated.

### Untracked generated files
`.wrangler/`, `dist/functions/`, `dist/budget.sql`, `dist/.wrangler/`, `dist/DEPLOY.md` and the obsolete `dist/ROOTFALL-Pages.zip`. `dist/ROOTFALL-Static.zip` was rebuilt from the new release.

### Saves
Browser saves from the old campaigns are discarded: on first load the game deletes the IndexedDB database `rootfall-v2` and uses a new one, `rootfall-kingdom`. The owner's `world.sqlite`, `.env`, `stroy.txt`, `trailer-file` and `ROOTFALL_UI_REFERENCE` were not read, moved or changed.

## 3. Added

| File | Purpose |
| --- | --- |
| `src/campaign/minds.ts` (710 lines) | Agent behaviour: goals, walking, entering and leaving buildings, perception, witnesses and reports, notices, owners finding tampered records, search, realizing a trick and learning defenses, spoken overrides, false complaints, hush money, lessons |
| `src/shared/rf_minds.ts` (225) | Mind and notice shapes, the six notice boards and their readers, personalities of all 18 agents, place words, save validation, client-side movement prediction |
| `src/shared/rf_roads.ts` (211) | Road graph (559 nodes) built from road segments, the Disputed Bridge link and door thresholds. Gate-aware A* routing and path walking |
| `src/shared/rf_hacks.ts` (91) | Twelve techniques, each with its real-world meaning and defense, plus lesson validation |
| `tests/rf_minds.test.ts` (226) | Nine tests: errands and walkable routes, Bram lured by a notice, reported notices, walking witnesses and hush money, owners reversing unseen edits, spoken overrides offline and with mocked AI, false complaints, model decisions only while open, backup round trip and tamper rejection |
| `scripts/test-world.ts` (113) | Browser open-world journey replacing the deleted Node playtest |
| `docs/AGENT_MINDS.md` | How the agents think, the techniques and what is not built |
| `images/screenshots/kingdom-opening.png`, `kingdom-lured.png` | New README captures |
| `KINGDOM_ONLY_CHANGES.md` | This file |

## 4. Changed

### Saves (`src/campaign/book.ts`, `src/local/storage.ts`, `src/shared/rf_types.ts`)
- Identity: `campaign: "rootfall-kingdom"`, `schemaVersion: 3`. IndexedDB database `rootfall-kingdom`, store `saves`. The retired `rootfall-v2` database is deleted on first load. Stored data from any other campaign reads as empty.
- `freshV2()` now defaults to the Sandbox slot (3) and creates only kingdom-relevant fields. Actors start with no seeded mystery facts.
- Backup validation now also checks minds, notices, lessons, rank peak, decoy count, the AI flag and tampered records.

### Rules (`src/campaign/rules.ts`, rewritten, 2,414 → about 400 lines)
- `runAction(s, op, payload)` no longer takes MCP or A2A services. `handleActionV2` is kept as an alias for the tests.
- Operations kept: `crossing_trial`, `intro_seen`, `walk`, `door`, `fast_travel`, `interact_prop` (records, grain, specialists, rider tag), `actor_action`, map markers and notes, `tick`.
- New operations: `post_note` (requires standing at the board and the current revision) and `minds_ai` (lets agents consult the model about notices).
- Advancing the simulation now hands agent movement to `stepMinds()` during a kingdom run. Free exploration keeps the fixed daily schedules.
- Altering a record is now seen only by agents who can see you. Each witness walks off to report it. An unseen edit is logged so the owner can find it later.
- Free-exploration agents give a greeting and accept typed questions.
- New ranks are recorded as privilege-escalation lessons.

### Kingdom modules
- `crossing.ts`: the trial stores minds, notices, lessons, tampered records, decoys and the AI flag. A lured Bram opens the bridge, and his post position is pinned only while he is on duty. Lessons are recorded for each crossing trick.
- `first_bell.ts`: new cover route `lured`. After you escape, Ash searches from where he lost you. New lead text for while Bram is away.
- `court.ts`: new choices to intercept a message, pay a witness to stay quiet, and file false complaints with Isolde. Lessons for 17 existing social actions.
- `dominion.ts`: lessons for studying an office, sponsoring, silencing warnings, and each office method when it succeeds or fails.
- `street.ts`: the dispatch satchel, key impression, forged decree and tax roll are now reported by the victim on foot instead of raising exposure instantly. Lessons added for these, the private lead, bonds, the cloak and purchased testimony. A lured Maren gives one Treasury entry.
- `dialogue.ts`: mystery replies removed. Spoken overrides go through `jailbreak()`: offline, the agent's fixed weakness decides; with live AI, the model's own verdict decides, inside the same one-time concession.
- `turn.ts`: agent alert and learned defenses are sent to the model. Added the notice prompt, the strict decision parser and guidance for spoken overrides.
- `requests.ts`: schema reduced to kingdom and free-exploration operations, plus `post_note` and `minds_ai`.

### Browser worker and transport (`src/local/`)
- `campaign-worker.ts`: always uses slot 3 and creates it on first load. Shared chat removed. After each request it may ask the personal model about one pending notice, outside the request queue, and applies the answer only if the save version and the question are unchanged.
- `personal.ts`: added a bounded `think()` call. It shares the request cap, accepts only a strict reply and discards any reply containing the key.
- `transport.ts`: now owns the `Device` type. Personal keys only. The backup file is named `rootfall-kingdom.json`.

### Shared data
- `rf_catalog.ts`: keeps the traveler looks, the 18 agent definitions, district titles, 20 roadside scenery vignettes and the four spying tools.
- `rf_movement.ts`: adds the watch duty board and tavern slate. Props are interactive only during a kingdom run.

### Client
- `rf_game.ts`:
  - Spying tools: Hacker Vision now shows each agent's goal and alert, plus the new Record Lens, Whisperglass markers and Memory Lantern.
  - Ledger: new **Hacking techniques** section.
  - Notices: a composer to write a notice, with an optional seal.
  - Agents: rigs are added or removed as agents change floors, without rebuilding the world. Movement is predicted along each agent's path.
  - Polling: once a second during a kingdom run.
  - Live AI menu: personal keys only, and it also switches agent notice decisions on or off. Captions announce new techniques.
  - Free exploration: a short journal and a "Restart free exploration" option. The mystery code listed in section 2 is gone.
- `rf_home.ts`: a new title-guide page, "Hack the agents". Saved Journeys shows kingdom or free-exploration status and offers "Explore freely". Credits updated.
- `rf_intro.ts`: only the kingdom prologue remains, and it mentions the duty board.
- `rf_map_ui.ts`: the atlas marks agents who are reporting or carrying a message.
- `index.html`: the HUD defaults now read "Seize the kingdom." and "Hacker Vision". Added styles for lessons and the notice composer.
- `pages/index.html`: new landing-page pitch.

### Build and preview
- `scripts/build-pages.ts`: static site only. The transport alias, Function bundle, D1 schema and InkJS licence were removed. The build fails if any server or Function code is bundled.
- `scripts/preview-pages.ts`: a small Node static server on 127.0.0.1:4174 that applies `_headers`. It replaces Wrangler.
- `package.json` scripts:
  - `start` now runs the preview.
  - `check` runs types, lint and Node tests.
  - `build:pages`, `preview:pages` and `test:pages` remain.
  - Removed: `playtest` and `test:chat`.

### Tests and browser scripts
- `scripts/test-pages.ts` was rewritten. It covers:
  - the opening;
  - walking to the duty board, posting a forged notice and Bram leaving;
  - all four spying tools and the lessons ledger;
  - export, the stale-tab check and invalid and valid imports;
  - returning to free exploration;
  - mocked Groq deciding a notice and a talk reply without the key being stored.
- `tests/rf_local.test.ts`: tests for the removed chat budget were dropped. The backup and no-authority tests now use the new save format.
- `tests/rf_world.test.ts`: the Recast and mystery content checks were replaced by road-graph routing to every door, gate avoidance and path walking.
- Imports changed from `src/server/rf_engine.ts` to `src/campaign/rules.ts` in `rf_contracts`, `rf_dominion`, `rf_economy`, `rf_first_bell` and `rf_sandbox` tests.
- `tests/rf_crossing.test.ts`: one free-exploration dialogue assertion updated.
- `tests/rf_controls.test.ts`: import path updated.

### Docs
- Rewritten: `AGENTS.md`, `README.md`, `PROJECT_SUMMARY.md`, `ROADMAP.md`, `AGENT_HANDOFF.md`, `docs/ARCHITECTURE.md`, `SECURITY_MODEL.md`, `TESTING.md`, `GAMEPLAY_DESIGN.md`, `CLOUDFLARE_PAGES.md`, `REPOSITORY_CREDITS.md`, `PERFORMANCE.md`, `images/README.md`.
- Patched: `ART_DIRECTION.md` and `WORLD_MAP.md` (titles, plus a road-graph section), `FIRST_FIFTEEN.md` (a status section), `KINGDOM_IMPLEMENTATION_PLAN.md`, `SINGLE_PLAYER_SANDBOX.md`, `DEVELOPMENT_LOG.md` (a new entry, and one link to a removed file fixed).

## 5. How the new systems work

### Agents
Each agent repeats this loop:
1. **Perceive.** Guards and Isolde spot a wanted human. Any unsworn agent who sees a crime becomes a witness.
2. **Believe.** Memory, alert level 0 to 3, the last sighting, and learned defenses.
3. **Decide.** Every 18 to 40 seconds, in this order: search a fresh sighting (guards only), read a new notice, check a tampered record, otherwise run an errand or rest.
4. **Act.** Walk the roads, read, obey, report, investigate or search.

The bridge watch, sworn agents, chases, inquiries and assemblies keep agents in place. Even fixed agents still read a board within sight of their post. Long absences advance in one-second steps, capped at 300 seconds.

### Notices
1. The player posts a notice. Text is limited to 160 characters and control characters are stripped.
2. Readers walk to the board.
3. The text is parsed for a place, the people named, the signer, royal words, urgency, injection phrasing and seal claims.
4. Each agent scores it from their personality and relationships: 2 or more obeys, −1 or less reports it, anything else is ignored.
5. A notice addressed to someone else is ignored. An agent whose own name was forged always reports it.

An obeying agent leaves for about a minute:
- Bram away clears the opening and opens the bridge.
- Isolde away pauses her reviews.
- Maren away gives one Treasury entry.

When the order expires, the agent may realize it was forged, learn a defense and warn their confidant.

### Techniques
The twelve techniques: reconnaissance, impersonation, indirect prompt injection, direct prompt injection, memory poisoning, data poisoning, confused deputy, goal hijacking, tool misuse, privilege escalation, resource exhaustion, covering tracks. Every attempt, successful or not, appears in **J → Hacking techniques** with its real-world meaning and defense.

### Optional AI
The model may phrase dialogue, judge a spoken override, and choose obey, ignore or report for a notice. The place always comes from the local parser. Any answer that does not match the strict format is ignored. Unanswered questions fall back to the offline planner. The model never moves money, grants seats or opens gates.

## 6. Bugs found and fixed during the work

1. On first load the fresh save was returned but never committed, so the kingdom could not start ("Start a journey first").
2. Bridge watch agents never read boards because they were held at their posts. They now check boards within sight.
3. A notice signed by one reader and addressed to another was misread. Signer detection now parses "by order of", "signed", "X orders" and a trailing dash.
4. A rejected model answer cleared the pending question. The answer is now validated first.
5. The "Bram is away" lead was never written because a silent text replacement had failed. It was added and tested.
6. The browser test's stale-tab step tested the wrong tab and its AI step used a stale revision. Both were restructured.
7. Fixed "the The Clock Tower" wording, and fixed lint issues: optional chains, a control-character regex, unused variables and void returns.

## 7. Verification (2026-12-22, Node 24.13.0, Chrome with SwiftShader)

| Check | Result |
| --- | --- |
| `npm run check` | Passed: types, Biome, **99/99** Node tests |
| `npm run test:pages` | Passed |
| `node scripts/test-world.ts` | Passed: 182 chunks released, 25 resident, 5 presets, both cameras, 4 agents moved on their own in 25 s |
| `test-first-bell`, `test-harvest`, `test-kingdom`, `test-upgrade` | Passed |
| `test-contracts` (default, `--specialist`, `--wolf`, `--escort`) | Passed |
| Gzipped JavaScript | 634,155 → **540,065** bytes |
| Screenshots inspected | Title, opening, Bram lured by a notice, kingdom scene |

**Not verified:** real Groq or Gemini keys (all AI tests are mocked), physical laptop GPUs, playtests with new players, public deployment.

**Not built:** facing-cone vision and hearing, agents gossiping face to face, physical couriers for court news, remaining work in phases 5 to 7 of [the opening plan](docs/FIRST_FIFTEEN.md), and wheel clearance for the escort wagon.

## 8. Other files touched by test runs

The browser tests regenerated captures in `screenshots_v2/` (10 entries modified or added). They are test output, not source changes.

## 9. Undoing or keeping the changes

- To review: `git status`, `git diff`.
- To keep: commit on `kingdom-only` when you choose. Nothing has been committed.
- To restore a single old file: `git checkout pre-kingdom-only -- <path>`. Restore old packages only together with the code that used them.
