# Architecture

ROOTFALL is a static web game. The player's browser is the whole runtime. There is no game server.

```
Page (Three.js, HUD, input)  ── postMessage ──►  Campaign worker  ──►  IndexedDB "rootfall-kingdom"
 src/client/rf_game.ts           src/local/transport.ts   src/local/campaign-worker.ts      src/local/storage.ts
                                                              runs src/campaign/* rules and agent minds
Terrain worker (src/client/rf_terrain_worker.ts)            Service worker (pages/sw.js) caches every file
Optional: campaign worker → Groq or Gemini with the player's own session key
```

## Layers

| Layer | Files | Role |
| --- | --- | --- |
| Shared data | `src/shared/` | World map, collision, `heightAt()`, road graph (559 nodes), catalogue, court graph, offices, seat guidance (`rf_seat_guide.ts`), specialists (`rf_specialists.ts`), mind and technique shapes, graphics tiers. Runs in the page and the worker. |
| Rules | `src/campaign/` | `rules.ts` dispatches every operation and checks proximity, floor, revision and stage. `crossing.ts`, `first_bell.ts`, `dominion.ts`, `court.ts`, `street.ts`, `ledger.ts`, `contracts.ts`, `business.ts` hold the kingdom. `minds.ts` moves and decides for agents. `dialogue.ts` and `turn.ts` handle talk and the bounded model contract. |
| Worker | `src/local/` | Request schema validation (`requests.ts`), one queued request at a time, optimistic revision checks, IndexedDB commits inside one transaction, backup validation, the personal provider session. |
| Client | `src/client/` | Rendering, chunk streaming (5×5 window of 12-unit chunks), terrain generation (`rf_terrain.ts`), night sky (`rf_sky.ts`), interiors, rigs predicted along agent paths, HUD, map, ledger, spying tools, audio, controls, post-processing. |
| Release | `scripts/build-pages.ts`, `pages/` | esbuild bundles `game.js`, `campaign.js` and `terrain.js` into `dist/rootfall` with a standalone landing page (`landing.js`, `clear-storage.js`, `install.js`), gallery images, manifest, headers and service worker. The landing page registers the offline service worker; the campaign worker and AI requests start on `/play`. `scripts/preview-pages.ts` serves it on `127.0.0.1:4174`. |

## Saves

One book with four slots for format stability. Slot 3 holds free exploration. Starting the kingdom parks that world inside `trial.parked` and restores it on exit. The worker commits only when the stored version matches, so a second tab that wrote first wins and the stale tab is told to reload. The retired `rootfall-v2` database is deleted on first load. Backups are JSON exports validated field by field before import, including minds, notices, lessons and tampered records.

## Time

`advanceSimulationV2()` advances the clock from wall time on each request, bounded to 300 seconds. The client polls every second during a kingdom run and every 9.5 seconds in free exploration. Movement steps are batched every 200 ms. Agents walk in the worker and the renderer extrapolates along their path for up to 1.5 seconds.

## Authority boundary

Rules decide every effect. Text from the player, notices, rumors and model replies is data. The model can phrase dialogue, judge a spoken override inside a fixed one-time concession, and pick obey, ignore or report for a notice. It cannot move money, grant a seat, open a gate or invent a destination.
