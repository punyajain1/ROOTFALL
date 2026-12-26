# ROOTFALL · Roadmap

[Project summary](PROJECT_SUMMARY.md) · [Testing](docs/TESTING.md) · [x] verified · [ ] open

## Next

- [x] Approach errands, in-hand order inspection, refusal, guard reactions and speaker-specific synthesized syllables. Chrome checked a report in first person and acceptance overhead.

- [x] NPC encounters in both cameras. Hold interact for the action wheel, tap for dialogue, move to leave. Offline browser coverage with Bram and Mira.
- [ ] Check narration audibly on machines with local English voices, narrow-screen wheel labels, and conversations during moving patrols with fresh players.

- [ ] Run the [landing-page comprehension check](docs/LANDING_PAGE_PLAN.md) with five new players before expanding the guide.
- [ ] Five uncoached players from a fresh kingdom. Use the [playtest sheet](docs/FIRST_FIFTEEN.md#uncoached-playtest-sheet). Record time to the first successful trick, whether they can name the technique afterwards, whether an agent's own decision surprised them, and where they got stuck. Tune persona scores, decision intervals and alert decay before adding content.
- [ ] Verify Live AI with a real restricted Groq and Gemini key: dialogue, spoken overrides, notice decisions, request cap, failures.
- [ ] Facing-cone vision and footstep hearing for agents. Test behind walls, in both cameras and across chunk edges.
- [ ] Agents exchange alerts and beliefs face to face when they meet, so warnings spread physically.
- [ ] Physical couriers for court news so every report can be intercepted on the road.
- [ ] Finish [opening phases 5–7](docs/FIRST_FIFTEEN.md) with visible institutional changes, movement polish and player-led balancing.
- [ ] Wheel clearance and independent blocking for the escort wagon on narrow routes.
- [ ] Physical laptop GPU frame pacing and first-visit stalls.
- [ ] Publish to a production hostname and check offline updates in Safari and Firefox.

## Done

- [x] Playable opening and Bread Before Dawn visible approach: untimed start beside Cedric at the wagons, two primary conversation choices with free text and `More actions…`, bell only on approach/Bram contact, cart inspection and NPC reaction captions, chosen wagon visibly crossing the bridge, broken-axle farm cart with repair/rent/favor choices, and visible market unloading with `Market receipt · `. Verified by `npm run check` (104/104 tests) and all 13 offline browser journeys; five-player uncoached playtests remain open below.
- [x] Standalone indie landing page (`pages/index.html` + zero-network `pages/landing.js`, zero RPCs on `/`) standardized on Seize the Kingdom with 4-shot gallery, missions, institutions, interactive forged-order preview, 12-technique codex, Live AI setup guide, controls, FAQ and preserved storage-clear flow. Verified with `test:pages`, `test-upgrade.mjs` and responsive Chrome captures.
- [x] Direct actions and interaction targets across 19 paid contracts. The market escort includes a repaired or hired cart, a favor route, shortage relief, overdue wages, a levy and a seal decision. [Route and limits](docs/CROWNS.md#the-grain-escort).

- [x] Kingdom-only release: retired the Clock Tower Mystery, original chapter game, Node and SQLite edition, MCP and A2A adapters, InkJS and the shared chat Function. Kept all world visuals. Static preview server without Wrangler. Old saves discarded on first load. JS gzip 634,155 → 540,065 bytes.
- [x] Autonomous agent minds: road graph routing, errands, perception of wanted humans, walking witnesses, notice reading, record discovery, search, realization and learned defenses. Client prediction along paths and rigs that follow agents between floors.
- [x] Twelve named techniques with lessons, real-world meaning and defense in the ledger.
- [x] Forged notices on six boards, offline persona scoring or optional model decision. Bram lure as a fifth opening cover.
- [x] Typed overrides with per-agent weakness offline and the model's verdict online.
- [x] Hush money, message interception, false complaints to Isolde.
- [x] Spying tools: Hacker Vision with goals and alert, Record Lens, Whisperglass, Memory Lantern.
- [x] [Browser journeys](docs/TESTING.md#browser-journeys) documented across 13 invocations (`test:pages`, `test-world.ts`, `test-first-bell.ts`, `test-harvest.ts`, `test-npc.ts` ×3, `test-contracts.ts` ×4, `test-kingdom.ts`, `test-upgrade.mjs`), including the offline upgrade, first-person wolf fight, overhead escort and mock-provider decisions.
- [x] Seat contact guidance (`src/shared/rf_seat_guide.ts` + `tests/rf_seat_guide.test.ts`), bringing `npm run check` to 103/103 tests; current build is 104/104 after opening and Bread Before Dawn coverage.
- [x] First bell, crossing, seven seats, gossip, audits, exposure and custody, ROOT laws.
- [x] Crowns and corruption, 19 paid contracts, six specialists, real-time combat, grain escort.
- [x] Both cameras, adaptive graphics, chunk streaming, interiors and caves, map, offline cache, backups.
