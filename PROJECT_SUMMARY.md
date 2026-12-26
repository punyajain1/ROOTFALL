# ROOTFALL · Project summary · 2026-12-22

[Agent handoff](AGENT_HANDOFF.md) · [Roadmap](ROADMAP.md) · [Development log](DEVELOPMENT_LOG.md)

## Objective

A lightweight, single-player browser game. The only human takes over a medieval kingdom run by 18 autonomous AI agents using real AI-attack techniques. Each technique is named in-game with its real-world meaning and defense. Free exploration of the same world remains available.

## Current state

- **One story.** Seize the Kingdom. The Clock Tower Mystery, the original chapter game, the Node and SQLite edition, MCP and A2A adapters, InkJS and the shared chat Function were removed on the owner's instruction. World visuals (terrain, buildings, interiors, caves, scenery vignettes, sky, audio) were kept. Legacy modules still used by the renderer moved to `src/client/` (`audio`, `controls`, `estates`, `regions`, `hud`, `post`, `textures`).
- **Browser runtime.** `src/local/campaign-worker.ts` runs every rule and agent and saves to IndexedDB `rootfall-kingdom` (`schemaVersion: 3`). The retired `rootfall-v2` database is deleted on first load (owner chose to discard old saves). The release is a static site in `dist/rootfall`.
- **Autonomous agents** (`src/campaign/minds.ts`, `src/shared/rf_minds.ts`, `src/shared/rf_roads.ts`). Agents leave buildings on errands along a 559-node road graph with A*, notice a wanted human, witness crimes and walk to report them, read notices and decide to obey, ignore or report, find altered records and reverse them, search from the last sighting, realize they were fooled and learn defenses that spread to their confidant. Watch posts, sworn agents, chases, inquiries and assemblies keep fixed control.
- **Hacking techniques** (`src/shared/rf_hacks.ts`). Twelve techniques with real-world explanation and defense, recorded as lessons in **J → Hacking techniques** from existing and new actions. New mechanics: forged notices on six boards (indirect injection), typed overrides with per-agent weakness offline or the model's verdict online (direct injection), walking witnesses with hush money and message interception (covering tracks), false complaints that stall Isolde twice (resource exhaustion), owner discovery of unseen record edits (data poisoning counter-move), and a fifth opening cover by luring Bram.
- **Spying tools.** Hacker Vision (rule, trust, goal, alert), Record Lens, Whisperglass carrier markers on the scene and atlas, Memory Lantern (beliefs, sightings, learned guards).
- **Optional Live AI.** Personal Groq or Gemini key only. Used for typed dialogue, spoken-override verdicts and notice decisions, applied only if the question is still open and only between planner-legal outcomes.
- **Kept systems.** First bell, crossing, seven seats, court gossip and audits, exposure and custody, economy, 19 paid contracts, six scripted specialists, real-time combat, grain escort, ROOT laws, both cameras, adaptive graphics, map, backups, offline cache.

## Verified on 2026-12-22 (Node 24.13.0, Chrome, SwiftShader)

- `npm run check`: strict TypeScript, Biome, **99/99** Node tests (nine in `tests/rf_minds.test.ts`).
- Offline browser journeys against the static preview: `test:pages` (notice lures Bram, spying tools, lessons, export, stale tab, imports, Sandbox restore, mocked Groq deciding a notice and a talk reply without saving the key), `test-world.ts` (fast travel, three interiors and caves, 182 chunks released, walking, both cameras, five presets, four agents moving on their own in 25 s), `test-first-bell`, `test-harvest`, `test-kingdom`, `test-contracts` (default, specialist, wolf, escort) and `test-upgrade`.
- Gzipped JavaScript: **540,065 bytes**, down from 634,155.

## Not verified or not built

Real provider requests with real keys, physical laptop GPU performance, playtests with new players, facing-cone vision and hearing, face-to-face gossip between agents, physical courier routes for court news, remaining visual, interaction and balance work in [opening phases 5–7](docs/FIRST_FIFTEEN.md), public deployment.

## Resume

```sh
npm ci --ignore-scripts
npm run check
npm run preview:pages   # then, in a second terminal, the journeys in docs/TESTING.md
```

Key files: `src/campaign/rules.ts` (operations), `src/campaign/minds.ts` (agents), `src/campaign/crossing.ts`, `first_bell.ts`, `dominion.ts`, `court.ts`, `street.ts`, `ledger.ts`, `contracts.ts` (kingdom), `src/local/campaign-worker.ts` and `storage.ts` (authority and saves), `src/client/rf_game.ts` (client).

## NPC encounters

Both views use the same contextual interaction in src/client/rf_game.ts. Hold interact for 360 ms for the wheel or tap to speak. The 18 agents offer free speech, Observe and a temporary Follow marker. The six specialists use scripted jobs and Observe. Nearby agent callouts, guarded reactions, walk-away and warnings use existing simulation state. Optional narration uses a local English browser voice. Notice boards offer editable drafts. No new AI service or package.

The campaign rules charge one crown for supper once per core agent, using the existing economy flags, wallet transfer and personal memory. The greeting remembers the meal even after short-term memory rotates. Check scripts/test-npc.ts and scripts/test-contracts.ts --specialist before changing interactions.

### Walk-ups, papers and voices

Eligible surface agents use a short audience errand to approach a visible human. The player can ignore the call. Existing paid work, favors, suspicion and supper choices shape the exchange. Hand a private order to a core reader through the dialogue or wheel. Each reader accepts one submission per campaign. The local planner uses posted-notice scoring and seal costs, without publishing or replacing a notice. The six specialists retain scripted roles. Sound on enables short generated vowel phrases with speaker-specific pitch and spatial panning. Optional local English narration remains separate.

## Landing page (2026-12-26)

`pages/index.html` and zero-network `pages/landing.js` stand apart from `/play` (no workers, game saves or AI RPCs on `/`). Standardized on **Seize the Kingdom** across the landing page and `pages/manifest.webmanifest`. Includes a 4-shot gallery, rank ladder, 3 reign endings, tabbed missions (story, 7 public board jobs, 6 specialists, escort/combat/economy), trust-chain diagram, 7 institutions + 4 independents, interactive offline order-scoring preview, 4 spying tools, filterable 12-technique codex, Live AI setup guide with pre-filled defaults (`openai/gpt-oss-20b`, `gemini-3.5-flash-lite`), controls, FAQ, and storage-clear dialog. `scripts/preview-pages.ts` now serves `.jpg`/`.jpeg`/`.webp` MIME types, and `scripts/test-upgrade.mjs` matches the current headline. Game JS gzip unchanged at 546,210 bytes (all JS gzip 551,310 bytes). Real Groq/Gemini keys remain unverified.
