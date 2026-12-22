# ROOTFALL · Start here

The active campaign is **Seize the Kingdom**. You play the only human in a medieval AI civilization. Discover who trusts whom, bend fictional rules, issue orders and see the consequences. The opening bridge is the first opportunity. The long-term goal is control of seven institutions and succession. The separate Clock Tower mystery remains playable.

## Before changing anything

1. Read [AGENTS.md](AGENTS.md), its required design files, [PROJECT_SUMMARY.md](PROJECT_SUMMARY.md) and [ROADMAP.md](ROADMAP.md). Use [DEVELOPMENT_LOG.md](DEVELOPMENT_LOG.md) for evidence. Older plans describe several generations of the game. Check the active code and tests before treating a proposal as shipped.
2. Run `git status --short`. This handoff was written with uncommitted changes. Preserve them. A fresh clone of HEAD alone can omit the opening, tests and this guide. Share the complete project source including untracked source files. Exclude credentials, saves, dependencies, generated builds and OS metadata.
3. Use Node 24.13+ and Chrome. Keep provider tests offline. Never read .env, log tokens, use personal keys in automation or run tests against the owner's database.

## Reproduce the build

From the project root, in the first terminal run

```sh
node --version
npm ci --ignore-scripts
npm run check
npm run preview:pages
```

Open [Pages preview](http://127.0.0.1:4174), wait for **Ready offline**, then open Play. Restart the preview after source edits to rebuild. Test with an isolated browser profile to avoid an older service worker. Never clear the player's site data to refresh code.

In a second terminal with that preview running, choose the relevant checks

```sh
node scripts/test-first-bell.ts
node scripts/test-harvest.ts
node scripts/test-contracts.ts
node scripts/test-contracts.ts --specialist
node scripts/test-contracts.ts --wolf
node scripts/test-contracts.ts --escort
node scripts/test-kingdom.ts
npm run test:pages
```

Stop the preview with Ctrl+C before rebuilding. Run these separately

```sh
npm run test:chat
RF_TEMP_SHOTS=1 node scripts/rf_playtest.ts
gzip -c dist/rootfall/*.js | wc -c
```

Chat checks use mocks and local Worker/D1 infrastructure. The world playtest launches its own offline Node server on port 4197 with a temporary SQLite file. Inspect screenshots under `screenshots_v2/`. The old `npm run playtest` exercises a different UI. For a separate disposable manual Node session use `SAVE=:memory: PROVIDER=offline npm start` on port 4173. Stop temporary servers when finished.

## Where to work

| Concern | Starting files | Preserve |
| --- | --- | --- |
| Pages app | `pages/index.html`, `index.html`, `src/client/rf_home.ts`, `src/client/rf_intro.ts` | Landing page, title and intro agree |
| Browser saves | `src/local/transport.ts`, `src/local/campaign-worker.ts`, `src/local/storage.ts` | IndexedDB, offline reload and backup validation |
| Node edition | `src/server/rf_store.ts`, `src/server/rf_api_v2.ts` | Keep saves_v2 separate from legacy saves and inference. Keep server modules off the browser allowlist |
| Opening and power | `src/campaign/first_bell.ts`, `crossing.ts`, `dominion.ts`, `street.ts` in the same directory | Fresh kingdom in slot 3. Existing saves skip the new inspection |
| Job definitions | `src/shared/rf_court.ts`, `rf_specialists.ts`, `rf_movement.ts` | 7 public jobs and 12 specialist commissions. Keep 18 core agents and 6 scripted specialists |
| Action authority | `src/campaign/rules.ts`, `contracts.ts`, `ledger.ts`, `memory.ts` | Check floor, distance, revision, permissions, funds and stage. Pay once. Validate new persisted fields |
| World and controls | `src/client/rf_game.ts`, `rf_buildings.ts`, `rf_map_ui.ts`, `src/shared/rf_world_map.ts` | Both cameras, shared collision, chunk disposal and existing brass/ivory styling |
| Optional AI | `src/local/personal.ts`, `src/campaign/turn.ts`, [Pages guide](docs/CLOUDFLARE_PAGES.md) | Groq/Gemini session keys or optional shared chat. Authored dialogue works offline. Rules decide every effect |

## Reference journey and evidence

Start a fresh kingdom to see the 60-second inspection. Sending silver first can cause a shortage. Below four sacks, choose **Bread before dawn → Escort the grain** at the Village Market board. The timed sign-out is a different route. Use **J** to track jobs, **M** for the map, **F** for choices and **Shift + F** for eligible direct actions. See [CROWNS.md](docs/CROWNS.md) for paths, costs and outcomes.

The last checked build passed 135 automated tests. Its JavaScript measured 634,155 bytes gzip, excluding HTML, other assets and saves. Treat that as a comparison point. No fixed size cap.

The offline Chrome test seeds a shortage and 12 crowns at the market before acceptance. It walks to the farm, signs the tally, reloads, repairs, carries grain, pays one crown, returns for ten and reloads at 21 crowns. It does not test discovering the job from a new game. All 19 contracts have interaction-target checks. Branch tests use staged positions. Only the grain repair and levy route has this full browser walkthrough.

## Next work

1. Run the first unresolved roadmap playtest with five new players when available. Use [FIRST_FIFTEEN.md](docs/FIRST_FIFTEEN.md) for proposed success criteria. Record where each player gets stuck, whether the reward is understood and whether they choose another goal. Keep automated results separate.
2. Independently extend browser coverage to first-person grain delivery and an alternate seal decision. Verify inventory, exposure, NPC response and reload. Cover a failed delivery and ensure no duplicate payment.
3. Exercise tight turns and narrow bridges. The cart checks its center against terrain and follows a short trail. It can reset after prolonged blockage. Full wheel clearance, independent blocking and persistent cart damage remain open. Keep a recovery route.
4. Update summary, roadmap and log with actual results, bundle delta and any remaining gaps. Preserve the lightweight, single-player architecture.

## Prompt to give the next agent

> Read AGENT_HANDOFF.md and AGENTS.md, inspect the working tree and run the baseline checks. Continue from the first unresolved roadmap item. If human testers are unavailable, document that gap and extend the first-person and alternate-route browser tests. Fix reproducible issues, preserve saves and the existing theme, and report exactly what you verified.
