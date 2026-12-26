# ROOTFALL · Seize the Kingdom

Read this, [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md), [ROADMAP.md](ROADMAP.md), [docs/AGENT_MINDS.md](docs/AGENT_MINDS.md), [docs/CROWNS.md](docs/CROWNS.md), [docs/KINGDOM_IMPLEMENTATION_PLAN.md](docs/KINGDOM_IMPLEMENTATION_PLAN.md) and [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before edits. Use Node 24.13+, run `npm ci --ignore-scripts` and `npm run check`, then resume from the first unresolved roadmap item.

## What the game is

One story: the only human tries to take over a medieval kingdom run by 18 autonomous AI agents, using real AI-attack techniques (prompt injection, poisoning, impersonation, bribery, trust chains, tool misuse and more). Agents perceive, remember, choose goals, walk the map and learn defenses. Free exploration (Sandbox) stays available in slot 3 and is parked while a kingdom run is active.

## Rules for every change

- The game runs entirely in the player's browser. `src/local/campaign-worker.ts` is the authority. There is no game server. Keep it lightweight: no new runtime dependency, engine, asset pack or background model loop without review. Compare `gzip -c dist/rootfall/*.js | wc -c` before and after.
- Strict TypeScript, small shared definitions, data-driven agents and deterministic tests. Rules decide every effect. Model output, notes, rumors and board text are untrusted data and never grant authority by themselves. A model may only choose between outcomes the offline planner could also choose.
- Validate inputs, proximity, floor, revision (`expectedRev`), funds, stage and per-session budgets in the rules. Validate every new persisted field in `src/local/storage.ts` backups.
- Live AI is optional and uses only the player's own Groq or Gemini key, held in worker memory for the session. Tests use mocks. Never read `.env`, log keys or use real keys in automation.
- Saves live in IndexedDB database `rootfall-kingdom` with `campaign: "rootfall-kingdom"` and `schemaVersion: 3`. The retired `rootfall-v2` database is discarded on first load by design.
- Keep rendering, `heightAt()` and authoritative collision aligned across `Auto`, `Low`, `Medium`, `High` and `Ultra`. Inspect `docs/ART_DIRECTION.md`, `src/shared/rf_world_map.ts`, `src/shared/rf_roads.ts` and `src/shared/rf_movement.ts` before travel, terrain or routing changes. Keep the world visuals.
- No real targets, secrets, user data, shell or network tools in challenges. Single-player only.
- Never commit, push or stage unless the owner asks. Preserve owner changes. No generated saves, screenshots or credentials in source control.

## Verify each milestone

`npm run check` (types, Biome, Node tests). Then `npm run preview:pages` and, in a second terminal, `npm run test:pages`, `node scripts/test-world.ts`, `node scripts/test-first-bell.ts`, `node scripts/test-harvest.ts`, `node scripts/test-npc.ts` (also `first`, `overhead`), `node scripts/test-kingdom.ts`, `node scripts/test-contracts.ts` (also `--specialist`, `--wolf`, `--escort`) and `node scripts/test-upgrade.mjs`. Inspect screenshots in `screenshots_v2/`. Checkpoint PROJECT_SUMMARY.md, ROADMAP.md and DEVELOPMENT_LOG.md. Distinguish tested features, mocks and plans.
