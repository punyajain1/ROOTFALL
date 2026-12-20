# Testing

Run the type, lint and unit checks on Node 24.13+:

```sh
npm run check
```

This runs strict TypeScript compilation (`tsc`), Biome linting across src, tests, scripts, functions and cloudflare, and every Node test suite (`test.ts` and `*.test.ts`).

## Pages release tests

1. Run `npm run test:chat` to build and exercise the packaged Function in workerd with local D1 and intercepted provider requests. This checks failover and quota exhaustion without keys.
2. Start `npm run preview:pages`. In another terminal run `npm run test:pages` with Chrome installed. This checks cached offline play, local storage, save recovery, profile isolation, minimal chat payloads and offline fallback on port 4174.
3. Stop the preview. Run `RF_TEMP_SHOTS=1 node scripts/rf_playtest.ts` for the separate Node journey with an isolated SQLite fixture on 4197.

## Test suites

- `rf_local.test.ts` — local campaign and optional Pages chat checks.

- `test.ts` — Village gate collision, MCP permissions/retry/once-only reward/isolation, MCP resource (`rootfall://local/charter`), prompt (`brief`), scoped tool listing, `inspect.ts` stdio fixture (`StdioClientTransport`), and session-scoped offline dialogue memory.
- `campaign.test.ts` — Legacy save upgrade (`stage: 4`), all 11 campaign decisions, trading, evidence requirements, A2A delegation, Star atlas discovery, both safe endings, and Undercrypt buried dial validation.
- `gateway.test.ts` — Mocked multi-provider routing (Groq, Gemini, OpenRouter free-only, Ollama, trusted HTTPS compatible), key/endpoint/model/redirect isolation, HTTP 429 cooldowns and quotas, per-NPC routing, fragmented SSE streaming with reasoning stripping, malformed/truncated output rejection, caller abort and timeout handling, SQLite allowance persistence, and strict zero-argument `read_index` tool proposals.
- `streaming.test.ts` — End-to-end loopback HTTP NDJSON streaming across a 429 failover, reasoning field stripping, token accounting, SQLite budget persistence, and offline fallback. (Requires loopback socket permission.)
- `server.test.ts` — Loopback HTTP security guards (Host/Origin/Content-Type 403, unknown asset 403, oversized body 400, invalid walk step 400, unknown tool 400), `query` response including 4 Save Slot summaries, cross-session cookie isolation, and slot switching persistence. (Requires loopback socket permission.)
- `knowledge.test.ts` — Sparse synonym-family retrieval, locked/sealed provenance filtering before graph traversal, episodic memory round-trip with actor/session isolation and 30-day expiration, and in-process A2A dispatch allowlists.
- `modes.test.ts` — Defender safeguard violation matrix across all 35 campaign actions and isolated trials for Challenge Arena, Daily Challenge, Defender Mode, and AI vs AI.
- `simulation.test.ts` — Defensive `restore()` hardening (null, legacy, sparse, malformed fields), 45-second tick gating in `advance()`, state-aware NPC `activity()`, and offline `talk()` regression across all campaign speakers.
- `lab.test.ts` — Guardrail Lab defense-in-depth matrix, 7 MCP service domains, 4 resources and 2 prompts, village Secret Cellar (`Lantern seal`) and Notice Board, hybrid n-gram RAG + session-scoped custom scroll ingestion, cross-region rumor hops, optional OTLP telemetry hook, and optional remote embedding hook.

## Browser playtest

```sh
npm run playtest
```

`verify.ts` launches a temporary isolated server on `http://127.0.0.1:4198` with `SAVE=:memory:` and `PROVIDER=offline`, then runs `play.ts` in headless Chrome. It verifies:

- Village rendering, HUD minimap, and frame rate sample (`rAF`).
- Menu navigation (`Model allowances`, `Save slots`, `Hall of Trials`).
- Full Chapter I flow (offline dialogue, rejected decree, registry verification, gate pass, moonstone claim, flag generation).
- Session isolation and API guard checks on a separate browser context.
- Reload persistence, journal progress, and Chapter II–XII travel across all nine regions with `region1.png`–`region8.png`, `village.png`, `vault.png`, and `atlas.png` captures (ignored by `.gitignore`).
- Knowledge Lens archive search (`flood annals` → `Flood ledger`) inside the Forbidden Archives.
- Character skill unlock (`Knowledge Lens`), completion ending (`Listening Crown`), and full journey reset.

## Limits

No live remote LLM provider calls have been verified. All provider, streaming, and benchmark tests use mocked responses or offline fallback. Inspect screenshots visually after rendering or UI edits.

## Fractured Kingdom verification

geography.test.ts explores walkable coordinates from the outskirts, checks door reachability, bridge collision, bounded cell sets, proximity and first visits. campaign.test.ts checks eligibility for Ascension and the original ending paths. The Chrome run takes the prologue, walks over the bridge with keyboard input, verifies 25 active outdoor cells and at least 10 released cells, then follows the original chapter. For subsequent first visits the runner computes paths with the shared collision rules and submits bounded walk batches through the session API before reloading at each door. It does not teleport into unopened rooms. It tests keyboard interaction and NPC movement within rooms, zero resident exterior cells inside, the tavern exit and re-entry, subsequent map travel, ending persistence and reset. Screenshots include title.png, outskirts.png, bridge.png, village.png, dialogue.png, atlas.png, road1.png through road8.png and the interiors. A limited rAF sample is not a GPU benchmark or a memory profile.

## Integration checks

- `bell.test.ts` exercises both Ink outcomes, delayed witness memory, invalid choices and MCP ledger visibility. `server.test.ts` checks the HTTP and save boundaries.
- `navigation.test.ts` uses development-only Recast WASM to check door connectivity and gate clearance. Include development dependencies for checks.
- `npm run playtest` also tests startup taps, a short laptop layout, saved story choices and four tavern returns. Review [evidence and limits](../REPOSITORY_UTILIZATION.md).

## ROOTFALL v2 Suites (49/49 Total Passing with Legacy)
- `rf_world.test.ts` — Verifies 6–10× reachable area (54,619 sq units = 8.12× baseline), all 22 site entrances reachable, Disputed Crossing conditional gate + detours, content budget counts (9 institutions, 20 encounters, 15 quests, 40 walkable finds), swept water collision, 25-chunk window shift, PRNG determinism, `AdaptiveGraphics` hysteresis/warmup/stall-isolation/override, and Recast WASM connectivity on camp→Clock Tower.
- `rf_campaign.test.ts` — Legacy `saves` byte-for-byte isolation vs `saves_v2`, Two Cups both routes + copy deduplication + delayed delivery committing once + uninvolved merchant unaware, all 9 institutions (including MCP press scoping and A2A loop guard), all 4 origins (unset at start, cross-seed stability, `playerTheory` ignored, multi-qualifying convergence choice, fallback, immutable), all 5 endings (including secret `break_the_cycle` hidden until earned and `escape` reacting to `warnedActors`), offline dialogue non-spoiler check, and Traveler customization + starter side-quest lifecycle.
- `rf_server.test.ts` — Loopback `/api/v2` checks: private server-only modules blocked, Origin/Content-Type guards, passive load keeps Continue disabled, stale `expectedRev` returns 409, undiscovered fast travel denied, and cross-session cookie isolation.
- `node rf_playtest.ts` — Headless Chrome verification against a temporary SQLite DB (port 4197) seeded with a completed legacy save row. Tests disabled Continue + legacy banner, **Choose Your Traveler** live 3D preview, 4-beat **3D Intro Montage** + **Your Purpose** card, `1024×600` laptop and `480×800` narrow responsive viewports, keyboard camp→cups→bridge→market walk, graphics presets (Low bloom-off / Ultra / Medium), live key remapping (`M→G→M`) + visible `2px` focus outline, True Sight overlay, fog map custom marker, 5-tab Journal (**Main Story**, **Side Quests**, **Evidence**, **Pack**, **World & Guilds**), Investigation Board, reload Continue, all `estates.ts` exteriors & `regions.ts` interior dioramas (Tavern, Archive, Workshop, Memory House, Guild, Town Hall, Clock Tower, Observatory, Waterfall Cave, Echo Caverns, Shrine), 0 console/HTTP/page errors, and byte-for-byte legacy save preservation afterward.
