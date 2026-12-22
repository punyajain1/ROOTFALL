# ROOTFALL · Start here

The game is **Seize the Kingdom**: the only human takes over a medieval kingdom of 18 autonomous AI agents with real AI-attack techniques. It runs entirely in the browser. Free exploration of the same world is kept in slot 3.

## Before changing anything

1. Read [AGENTS.md](AGENTS.md), [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md), [ROADMAP.md](ROADMAP.md), [agent minds](docs/AGENT_MINDS.md), [economy](docs/CROWNS.md), [kingdom plan](docs/KINGDOM_IMPLEMENTATION_PLAN.md) and [architecture](docs/ARCHITECTURE.md).
2. Run `git status --short`. The kingdom-only release was made on branch `kingdom-only` and is **not committed**. Tag `pre-kingdom-only` marks the last commit before it. Leave staging, commits and pushes to the owner unless asked. A checkout of HEAD alone omits the new agent minds, roads and world test. Transfer the working tree with untracked source and docs, excluding credentials, saves, dependencies and generated screenshots.

   See the [release inventory](KINGDOM_ONLY_CHANGES.md) for removals and the [testing guide](docs/TESTING.md) for coverage. The older agent transcript in `changesbyclaude.md` records intermediate states. Use `git diff --cached --name-status` to check the index locally.
3. Node 24.13+ and Chrome. Never read `.env`, log keys or use real keys in automation.

## Reproduce

```sh
npm ci --ignore-scripts
npm run check
npm run preview:pages
```

In a second terminal, with the preview running:

```sh
npm run test:pages
node scripts/test-world.ts
node scripts/test-first-bell.ts
node scripts/test-harvest.ts
node scripts/test-kingdom.ts
node scripts/test-contracts.ts
node scripts/test-contracts.ts --specialist
node scripts/test-contracts.ts --wolf
node scripts/test-contracts.ts --escort
node scripts/test-upgrade.mjs
gzip -c dist/rootfall/*.js | wc -c
```

Restart the preview after source edits. Screenshots from `test-world.ts` land in `screenshots_v2/`.

## Where to work

| Concern | Files |
| --- | --- |
| Agent behaviour | `src/campaign/minds.ts`, `src/shared/rf_minds.ts` (boards, personas, validation, prediction), `src/shared/rf_roads.ts` |
| Techniques and lessons | `src/shared/rf_hacks.ts`, `learn()` calls in the kingdom modules |
| Operations and checks | `src/campaign/rules.ts`, `src/campaign/requests.ts` |
| Kingdom systems | `src/campaign/crossing.ts`, `first_bell.ts`, `dominion.ts`, `court.ts`, `street.ts`, `ledger.ts`, `contracts.ts`, `business.ts`, `src/shared/rf_court.ts`, `rf_dominion.ts`, `rf_specialists.ts` |
| Dialogue and models | `src/campaign/dialogue.ts`, `turn.ts`, `src/local/personal.ts`, `src/local/campaign-worker.ts` |
| Saves | `src/local/storage.ts`, `src/campaign/book.ts` |
| Client | `src/client/rf_game.ts`, `rf_home.ts`, `rf_intro.ts`, `rf_map_ui.ts`, `rf_buildings.ts` |

## Next work

Start with the first open item in [ROADMAP.md](ROADMAP.md): five new players. If none are available, record that gap and continue with face-to-face gossip or facing-cone vision, keeping the offline planner deterministic and every new field validated in backups.
