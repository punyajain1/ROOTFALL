# Testing

On Node 24.13+:

```sh
npm ci --ignore-scripts
npm run check
```

`npm run check` runs strict TypeScript, Biome lint over `src`, `tests` and `scripts`, and all 14 `tests/*.test.ts` suites (104 tests).

## Node suites

| Suite | Covers |
| --- | --- |
| `rf_minds.test.ts` | Agents leaving buildings and staying on walkable ground, bounded catch-up, a notice luring Bram, doubted and self-signed notices, walking witnesses and hush money, unseen tampering found and reversed, spoken overrides offline and with mocked model verdicts, Isolde's false complaints, model decisions applied only while open, backup validation of minds, notices and lessons, supper, private handed orders and approach errands |
| `rf_crossing.test.ts`, `rf_first_bell.test.ts` | The opening, cover routes, pursuit, custody, first cargo consequences |
| `rf_court.test.ts`, `rf_dominion.test.ts`, `rf_seat_guide.test.ts`, `rf_sandbox.test.ts` | Seats, gossip, audits, records, unfinished-seat contact guidance, succession, 100 seeded scenarios to ROOT |
| `rf_economy.test.ts`, `rf_contracts.test.ts` | Wallets, payroll, bribes, contracts, specialists, combat, the grain escort |
| `rf_local.test.ts`, `rf_personal.test.ts` | Backup validation, dialogue without authority, personal provider isolation with mocks |
| `rf_world.test.ts`, `rf_terrain.test.ts`, `rf_controls.test.ts` | Reachable area, collision, chunk window, PRNG, adaptive graphics, road graph routing to every door, terrain worker, key bindings |

## Browser journeys

Start `npm run preview:pages` (builds, then serves `dist/rootfall` on 127.0.0.1:4174). In a second terminal:

| Command | Covers |
| --- | --- |
| `npm run test:pages` | Offline title, landing-page no-JS mission visibility and 390 px mobile layout, opening at the wagons, walking to the duty board, posting a forged notice, Bram leaving, all four spying tools, the techniques ledger, export, stale-tab refusal, invalid and valid import, return to free exploration, and the worker with mocked Groq deciding a notice and a talk reply without storing the key |
| `node scripts/test-world.ts` | Free exploration, fast travel, three interiors and caves, chunk release, walking, both cameras, every graphics preset, agents moving on their own in a new kingdom. Screenshots in `screenshots_v2/` |
| `node scripts/test-first-bell.ts` | Fresh kingdom beside Cedric, untimed opening, Cedric’s cover, sight, tag theft, reload mid-shipment and first grain wagon |
| `node scripts/test-harvest.ts` | Full Bread Before Dawn grain escort on foot with reloads, broken axle choice and market receipt |
| `node scripts/test-npc.ts` | Offline Chrome, Bram in both views, tap, wheel, numbered choice and typed response. First-person supper, greeting and walk-away. Screens in /tmp. |
| `node scripts/test-contracts.ts` (`--specialist`, `--wolf`, `--escort`) | Board and negotiation, Mira, real-time combat in both views |
| `node scripts/test-kingdom.ts` | Prepared 17-pledge save to the throne, assembly and reload |
| `node scripts/test-upgrade.mjs` | Old offline cache replaced in place, IndexedDB marker kept |

The full browser suite is 13 invocations: four invocations of `test-contracts.ts` and three of `test-npc.ts` (`default`, `first`, `overhead`), plus the six other scripts. Run them separately. The world test writes screenshots relative to the current directory. To protect existing captures, run it from a temporary directory on macOS or Linux while the preview is active.

```sh
root="$PWD"
shots="$(mktemp -d)"
(cd "$shots" && node "$root/scripts/test-world.ts")
echo "$shots/screenshots_v2"
```

Stop the preview with Ctrl+C. Browser tests use isolated profiles and prepared or fresh saves. They do not replace sessions with new players.

For private orders, run `node scripts/test-npc.ts first` (Bram reports a forged signature) and `node scripts/test-npc.ts overhead` (Bram accepts and departs). Each starts a fresh offline browser context with Sound on. Screenshots land in /tmp/order-*.png and /tmp/outcome-*.png. Unit coverage in tests/rf_minds.test.ts includes refusal, invalid seals, range, revision, replay and approach/return.
