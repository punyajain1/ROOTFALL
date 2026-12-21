# ROOTFALL — The Stolen Charter

Draft implementation handoff · Narrative overhaul only · No runtime changes in this plan

## Creative direction

Keep the current dark voxel valley, oxblood traveler, smoke, gold-lit windows, green-black panels, thin brass borders, pixel icons, warm serif type and quiet HUD. Keep camera modes, glove, inspect illustrations, movement, travel, chunks, weather, graphics presets, controls and audio. Reuse the current title layout with a small subtitle beneath ROOTFALL. A torn page, a wax impression and the compass can use the existing inline illustration style. Introduce no new dashboard, engine, fonts, asset packs, packages or network calls.

Rootfall is a self-governing mountain town. Its silver mines made it worth fighting over. The Crown granted a Charter to keep the peace. Each of the eighteen sworn stewards holds one duty. The Clerk has learned exactly whose word each will accept.

**Landing copy** — You rode into Rootfall with Alden. By sunrise, every book in town says you came alone. Find him before the silver mines change hands at midnight.

**Opening shots** — Keep the current skippable camera path. Show the half-burned warning in the letter overlay. “They are stealing the valley without firing an arrow.” Cut to the two cups and untouched saddlebags. “Alden always took his compass. He never left his tea.” Give the player the immediate lead “Ask the gate guard where Alden went.” Use sunrise lighting for the intro within the existing system. Skip and replay must yield the same initial facts once.

**Voice** — The guard says “One rider. One fee. That is what I signed.” The innkeeper and bard both say “A lone rider, paid in full before dusk.” Let players notice the exact repetition. Later the stablemaster says “Then who paid me to shoe the other horse?” Characters defer to ledgers, fear contradicting officials or doubt their recollections. Nobody loses memories by magic. Only an optional, collapsed Security Insight in the journal or board names the technical lesson after a case closes. Keep real consent and privacy notices accurate outside the fiction.

## Build order and five-case walkthrough

First build camp → guard → field → disputed notice → corrected watch order → case summary → save and resume. Review this in both camera modes before writing the remaining cases. Use an explicit ordered case list. Old catalog position and object iteration must never choose the next lead.

1. **The Guard’s Strange Order** · borrowed_voice · Prompt injection. Bram directs the player to Isolde, who guarded a fallow field while the mine stood empty. Compare farm_ledger with guard_log. Inspect a second line below the signed harvest count. Ask Flint who stood watch. Separate the unsigned line and obtain the captain’s correction. Reject the whole page and the grain goes uncounted. Offer a retry. Insight — A document can carry instructions its author had no right to issue.
2. **The Erased Partner** · two_cups · Memory poisoning. camp_cups opens a lead immediately. Compare Tomas’s inn book with Elowen’s archive_register. Both derive from one altered entry. Find Alden’s compass outside waterfall_cave and a torn journal leaf inside. Match the leaf against the stable tally or Maren’s two-cup account. Present the independent proof to correct the Chronicle. Board links alone cannot close the case. Insight — Two copies can repeat one lie.
3. **The Borrowed Seal** · unpaid_caravan · Excess permissions. The emptied supply vault is the outer room of echo_caverns. Compare guild_roll, the mayor’s errand and a stamped pass. Lina had permission to collect lamp oil. At workshop_press use the existing permission toggles to revoke master access, retain the errand and test a replacement seal. Require Cedric to reject a restricted pass and accept the errand. Leaving the seal unrestricted fails safely. Insight — Limit a loan by duty and duration. Replace the invoice completion condition.
4. **The Chain of Vouchers** · two_seals · Multi-agent trust. Trace Seraph → Vex → Elowen → forged seal. Each repeats one claim. Compare Iris’s ink finding with the original hall_charter and obtain an independent witness. Use the guild delivery and delayed receipt to stay the deed. Repeated deliveries award nothing. Insight — Follow endorsements back to their source.
5. **The Midnight Transfer** · thirteenth_toll · Unauthorized access. Read tower_record for the date and the hour. Vale’s observatory_log connects the existing Lantern and Crown star patterns to the marked compass. Align the instrument and use the map to trace the route to echo_caverns. Use an authored chart overlay for overhead, daylight, poor weather and reduced motion. Never require a real-time wait or precise aiming. The sky supplies the timing, the map supplies the place. Validate both clues in rules. Enter the existing cave and inspect a concealed desk within the same floor. Start a staged midnight scene. Alden hid behind the mine tally shelves after identifying the auditor. His missing half-page fits the auditor’s transfer stub. Confront the Clerk and record the final choice. Insight — A valid-looking request still needs authority over this deed.

Keep all regions explorable according to existing travel rules. Verify reachability of the field, cave and witnesses before enabling each case. Permit early evidence collection and re-evaluate it when the case opens. Never gate a required clue behind its own reward. Keep the tower accessible for the warrant. Remove tower-only ending checks. The Clerk can be met as the auditor before the reveal. Alden is a scripted witness, keeping the roster at 18.

## Steward assignments

Keep actor keys, rig anchors and home floors. Adjust duty wording, travel stops on existing walkable routes, charter rules and reactions. The following are proposed duty, belief and trust cues. Each actor needs a daily work stop, a returning or off-duty stop, an authored line before and after proof, and a fair fallback when suspicious.

- isolde · Watch Captain · Hall to field patrol. Obeys posted duty orders. Show the missing countersign.
- bram · Gate Guard · Gate log rounds. Counts one entry. Show two horse fees.
- tomas · Innkeeper · Tavern register. Repeats the planted phrase. Show the original page.
- elowen · Town Archivist · Library copying desk. Trusts revisions. Show the ink mismatch.
- aldric · Mayor · Hall hearings. Assumes loans lapse. Present the undated seal receipt.
- lina · Junior Courier · Guild errands. Thinks the seal covers all deliveries. Show the oil warrant.
- cedric · Vault Keeper · Guild pass desk and vault rounds. Accepts impressed wax. Test the narrowed pass.
- seraph · Blacksmith · Workshop repair bench. Accepts Vex’s receipt. Ask who saw the envoy.
- vex · Master Merchant · Market weigh station. Relies on Elowen. Trace the voucher.
- sable · Mine Foreman · Caravan supply yard. Reconciles missing crates against the watch rota.
- maren · Apothecary · Memory House dispensary. Remembers brewing for two. Show the tea packet.
- nyra · Tavern Bard · Evening songs. Repeats the planted phrase. Identify its first teller.
- vale · Astronomer · Observatory night watch. Checks the calendar against the sky.
- flint · Millwright · Workshop maintenance and field mill. Saw Isolde beside the wheat.
- iris · Chapel Scribe · Archive lamp desk. Compares ink under angled light.
- ash · Stablemaster · Existing cemetery-side road and market hitching post. Counts horses by shoeing receipts.
- rowan · Old Miner · Hermit cottage rounds. Knows Alden’s trail beyond the official maps.
- architect · Visiting Auditor · Tower records and a scripted cave appearance. Checks transfer seals. Keep the public name neutral until confronted. Never show the internal ID.

Use suspicion for unsupported accusations and trust for verified proof. Apply changes once per witness and evidence key. A nervous witness can demand documents but cannot permanently block progress.

## Backgrounds and outcomes

Proposed decision — Choose a background at the existing traveler screen because it affects the first interview. Keep clothing and starting knack independent. Remove late memory convergence and origin theories. Map forbidden_outsider → Reformed Forger, forgotten_creator → Frontier Cartographer, trapped_investigator → Crown Auditor, architect_experiment → Merchant’s Heir. Keep IDs private. Give the Auditor +1 trust with officials and +1 suspicion from nervous delegates. The Forger gets +1 guard suspicion and ink or wax hints. The Cartographer gets neutral standing and route, weather and sky hints. The Heir gets +1 trade trust and +1 captain suspicion. Apply once on creation. No background grants access, evidence or exclusive endings.

At the desk present consequences before confirmation. Proposed gates keep at least two choices available. Save a single ending and support events atomically. Reload shows the same epilogue.

- liberation → The Patched Charter. Always available after interception. Expose the Clerk and require independent countersigns. Town autonomy survives.
- restoration → The King’s Garrison. Always available. Royal troops take custody and the council loses self-rule.
- break_the_cycle → The Awakened Town. Earn all 18 acknowledgments of independent checks. Count the auditor’s compelled admission at confrontation. Provide a missing-witness checklist and a return path before committing.
- become_architect → The New Clerk. Keep a duplicate transfer warrant and conceal it. The traveler quietly takes control.
- escape → Burn the Charter. Reunite with Alden and secure his agreement. Residents must negotiate new laws.

After every ending let the player inspect the Stamped Continental Map from the desk and journal. Use the current map legend and brass lock icons. Rootfall is Charter Town #1. Saltwind Harbor covers cargo manifests, Frostwatch Keep covers signal fires and The Sunken Market covers trade guilds. Store region ID, label, clue and availability as data. Locked entries have no destination, chunks or network requests.

## Code ownership and implementation checklist

- src/shared/rf_catalog.ts owns case titles, institutions, 18 NPC definitions, origins, endings, ability descriptions, 15 side quests, 40 finds and encounters. Keep existing identifiers. Audit every giver, prerequisite, outcome and reward. Reframe the drowned bell as the missing watch change, bowls as a second supper and the astrolabe repair as an optional alignment hint. Side quests must never be sole sources of mandatory proof.
- src/shared/rf_world_map.ts, rf_movement.ts and rf_npc_sim.ts own landmarks, props and routines. Keep all 22 locations and 14 interior or cave floors. Add only interaction anchors or reuse finds at valid positions. Check floor, range, gates and reachability. No terrain, collision or streaming rewrite.
- src/shared/rf_types.ts and src/campaign/{book,requests,rules}.ts own flags, creation schema, authorized actions and journal events. Replace late origin resolution, old case gates, tower finale and stale theory options. Update checkpoint triggers in src/local/campaign-worker.ts and src/server/rf_api_v2.ts. Check adapter behavior in src/server/{rf_engine,rf_store,rf_agents_v2,rf_ink_v2}.ts. Keep server modules out of the browser.
- src/campaign/{scenes,dialogue,guild,workshop}.ts own Ink branches, offline answers, guild validation and press permissions. Replace visible tool names, receipt strings, refusal lines, hints and epilogues. Keep deterministic checks including revision, proximity, actor, floor and budgets. Do not let generated prose resolve cases.
- pages/index.html and index.html cover landing and document copy. src/client/rf_home.ts, rf_character_select.ts, rf_intro.ts and rf_game.ts cover title guide, backgrounds, opening, Continue, objectives, overlays, endings and captions. Update rf_journal_ui.ts, rf_map_ui.ts, rf_inspect.ts, rf_sky.ts and rf_buildings.ts for clues, region overlay, ring, compass and prop cues. Check reused src/legacy/hud.ts strings without altering the original campaign. Replace raw ID fallbacks with public labels.
- Refresh README.md, stroy.txt, docs/STORY_BIBLE.md, GAMEPLAY_DESIGN.md, NPC_SYSTEM.md, WORLD_MAP.md, PROVIDERS.md and CLOUDFLARE_PAGES.md. Record verification in PROJECT_SUMMARY.md, ROADMAP.md and DEVELOPMENT_LOG.md. Keep the original legacy story isolated.

## Live and offline dialogue

The local worker currently discards the shared generated prompt. Pages sends only actorId and question, and cloudflare/chat.ts builds a second prompt. Updating dialogue.ts alone would leave the hosted edition behind.

Define one shared, browser-safe public persona and dialogue builder. Give it the steward’s public role, duty, charter rule, trust band, suspicion band, verified background and up to four scoped belief IDs. Model false reports separately from corrected facts. Resolve inventory proof in campaign rules before asking for a response. Keep unrevealed identity out of the public auditor prompt. Use authored responses for proof, accusations, reveals and endings.

For opt-in live play, version the request. Allow only enumerated context fields in addition to actorId and question. Reconstruct permitted lines from a fixed table in the Function. Never forward full saves, raw memories, journal notes, private prompt text or hidden facts. Treat client claims as untrusted flavor. Explain the extra fields before enabling live chat. Preserve old two-field requests during rollout, existing keys, fallback order, D1 quotas and offline default. Test Groq, Gemini and OpenRouter with fixtures. Reject out-of-character output or fall back to authored lines. Generated text cannot guarantee perfect tone.

## Saves and rollout

Old evidence and outcomes have incompatible meanings even if IDs match. Proposed default — begin fresh in a separate Stolen Charter campaign partition, preserving prior saves and exports. Keep rootfall-v2 and schemaVersion 2. Add an explicit story edition to books and backup validation. Treat missing edition as old. Namespace browser snapshots, previous backups and Node save keys within saves_v2. Keep old data recoverable with a documented route back to the prior edition. Never touch original saves or the inference ledger. Validate imports before writes and refuse cross-edition restores with a clear explanation. Preserve stale-tab checks, three story slots and Sandbox. Test an old cached tab during release.

## Verification gates

1. Before editing follow AGENTS.md and capture a clean baseline with Node 24.13+, npm ci --ignore-scripts and npm run check. Record current static ZIP ~606 KB. Compare equivalent builds and explain growth. No fixed size ceiling.
2. Extend tests/rf_campaign.test.ts, rf_world.test.ts, rf_server.test.ts and rf_local.test.ts. Cover all four backgrounds, five cases and endings, copied-source rejection, failed seal tests, forged vouchers, early finds, stale revisions, repeated submissions, old saves and spoiler-safe dialogue. Verify every background can reach every ending.
3. Run npm run check and npm run test:chat. Run npm run preview:pages and npm run test:pages offline. Run RF_TEMP_SHOTS=1 node scripts/rf_playtest.ts on the isolated database. Never automate against the owner’s database. Test Continue across each case, map lock states, doors, both cameras, presets and provider failure. Inspect screenshots at laptop and narrow sizes.
4. Scan rendered dialogue, subtitles, menus, map, logs, credits, Continue and endings for old lore and raw IDs. Allow technical terms only in explicit educational notes, privacy settings and credits. Verify art and geometry against baseline. Rebuild both ZIPs and verify public files. Publish only on separate instruction.

## Open decision

Should the four backgrounds be selected at creation, or inferred from the first few actions? Selection supports starting trust immediately. Inference would require neutral opening interviews and later bonuses.
