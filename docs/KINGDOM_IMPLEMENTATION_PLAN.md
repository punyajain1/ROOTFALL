# ROOTFALL · The seven seats

## Player promise

A single person can turn a kingdom against its dead king. A sentry’s debt, an apprentice’s misplaced key and a clerk’s fear of an audit are as useful as a royal signature. A successful takeover should leave a history the player can explain.

This plan covers the Unbound Kingdom save in slot 3. The Clock Tower Mystery retains its own cast descriptions and separate story slots. Keep exactly 18 core agents. The current build adds zero ambient villagers and zero runtime dependencies.

## 1. Implemented graph

The executable source is [rf_court.ts](../src/shared/rf_court.ts). Each row is directional. “Tells” is the first recipient of a message. “Doubts” affects how a rumor is received. “Trusts” can supply an alternate endorsement or a witness in a review. Ties are authored. Individual trust, suspicion, recorded events, allegiance and office control evolve per save.

| Institution | Leader | Operator | What changes in play |
| --- | --- | --- | --- |
| Royal Guard | Bram | Ash | Bridge access, shift orders, patrol assignment |
| Merchant Guild | Vex | Sable | Cargo receipts, assay stamp, delaying a review |
| Royal Archive | Elowen | Iris | Charter amendments and official recognition |
| Messenger Guild | Vale | Cedric | Passes, rapid travel, recalling undelivered messages |
| Workshop | Seraph | Flint | Keys, northern passage and alarm repair |
| Treasury | Maren | Nyra | Dual-source vouchers and a finite 60-crown vault |
| Royal Council | The Architect | Aldric | Succession agenda, throne and decrees |

Tomas, Lina, Rowan and Isolde are independents. No independent counts toward a seat. The Architect holds the final office, leaving Aldric available at the bridge as secretary. Isolde can investigate any of the six outside institutions.

### Relationship reference

| Agent | Role | Trusts | Doubts | Tells | Personal motive |
| --- | --- | --- | --- | --- | --- |
| Bram | Watch Captain | Vale | Vex | Isolde | A public reprimand would end his career. |
| Ash | Gate Sentry | Vex | Aldric | Bram | Owes Vex three months of wages. |
| Vex | Guildmaster | Nyra | Seraph | Sable | Fears a second tax on incoming silver. |
| Sable | Caravan Quartermaster | Flint | Bram | Vex | Uses Flint’s scales to certify every load. |
| Elowen | Chief Archivist | Aldric | Vale | Isolde | Dreads a public correction to the royal index. |
| Iris | Junior Scribe | Cedric | Maren | Elowen | Copies sealed deliveries without reading them. |
| Vale | Dispatch Master | Elowen | Bram | Aldric | Only trusts addresses from the royal index. |
| Cedric | Nervous Courier | Ash | Nyra | Vale | Will do anything to avoid a late delivery. |
| Seraph | Master Artificer | Sable | Vex | Bram | Shares a single press with the caravan. |
| Flint | Apprentice Smith | Tomas | Vale | Sable | Leaves the forge key at the inn after supper. |
| Maren | High Treasurer | Elowen | Bram | Isolde | Needs the archive to back every payment. |
| Nyra | Tax Clerk | Vex | Iris | Maren | Cannot reconcile the market tax alone. |
| The Architect | Lord Chancellor | Aldric | Vale | Elowen | Never reads clauses approved by a quorum. |
| Aldric | Council Secretary | Elowen | Ash | The Architect | Copies the archive’s phrasing into law. |
| Tomas | Innkeeper | Nyra | Isolde | Flint | Trades news to protect his regulars. |
| Lina | Street Healer | Cedric | Maren | Nyra | Protects patients who cannot pay. |
| Rowan | Cave Hermit | Lina | Elowen | Ash | Hates paper titles. Trusts the healer alone. |
| Isolde | Royal Auditor | Iris | Aldric | Bram | Needs a second source before accusing anyone. |

## 2. Implemented routes and consequences

1. **Debt at the gate.** Ask Lina for private leads. Win Sable and Vex, then approach Ash about his debt. Get Ash’s countersignature to restore Bram after a patch. A pledged captain can post a pledged sentry to the bridge.
2. **The lost key.** Ask Lina about Flint, recruit Tomas, then return the key through Flint’s dialogue. Seraph accepts the apprentice’s authority. Ask Seraph to reset a lockdown or use the northern passage.
3. **A borrowed identity.** Secure Cedric through the crossing. Have Iris bind the last page and Elowen recognize it. Register as a public official to influence Nyra, Aldric and Vale. Rowan will expose the bluff.
4. **A diverted payment.** Vex and Elowen back the two sides of Nyra’s voucher. Bind Maren and redirect ten crowns. A sponsored clerk alone cannot empty the vault. A transfer leaves a discrepancy that Isolde can review.
5. **A rumor race.** Plant the envoy story with Tomas. It reaches Flint, who can pass it to Sable or protect you. A repeat attracts a warning. Recruit Vale to recall pending messages before they arrive. Delivered memories remain.
6. **An off-ledger crossing.** Earn Lina’s backing and enlist Rowan. Buy a work slip to bypass the normal endorsement for Seraph or use Rowan’s path to Echo Caverns. The work slip does not grant the Workshop seat without Flint.

## 3. Implemented simulation and authority

- [Court actions](../src/campaign/court.ts) use simulation time. A delivery takes six seconds and can travel one more hop. The queue is limited to 12. The court log holds eight entries. Recipient memories are bounded to 20. Hearsay can affect trust and suspicion but cannot issue a pledge.
- [Kingdom rules](../src/campaign/dominion.ts) count a seat only when both agents pledge. Zero outside seats means Outsider, one means Broker, two or three mean Manipulator, four or more mean Shadow Official. Securing three lets Aldric put succession on the agenda. The Council cannot vote itself into a quorum.
- **Isolde** starts at level three when a controlled leader or operator has a questionable seal, a forged record or two suspicion. She reviews one case at a time. The ledger identifies the operator and trusted witness. Present both within 90 simulation seconds, purchase one 60-second delay per targeted leader through Vex, win Isolde’s backing, or lose the leader. A failed review invalidates the proxy. Restore the office with direct support. Reviews are simulated interviews, without a physical pursuit animation.
- **Endings.** With Aldric’s clause and three seats, approach the Architect. The council can be released. Enlisting Isolde permits indirect rule. Direct rule requires the six outside seats. Only sworn members answer assembly orders. A complete roster can still reach 18/18.
- [Local persistence](../src/local/storage.ts) validates additional court state and preserves the parked Sandbox. Existing completed leadership saves remain valid. [Turn context](../src/campaign/turn.ts) supplies the role, relationships, rank and review state for optional dialogue. Model output never sets a balance or grants a seat.

## 4. Implementation status and remaining playtests

### A. Blind playtest and tuning

Use isolated fresh saves. Ask one player to open the tower without claiming every office, one to recover a sanctioned guard and one to win without riding. Measure time to the first independent decision, attempts per seat, unresolved reviews and time spent looking for roaming officers. Tune the clocks and hints after observation. Keep a repeatable offline route through all endings.

### B. Deeper individual memory

[Memory retrieval](../src/campaign/memory.ts) ranks tagged kingdom events by word overlap, recency and importance. The 20-entry actor buffer preferentially evicts chatter. A forwarded report shares a versioned source ID across both hops. An actor ignores duplicates while retained. Opposing reports from separate events remain separate. Chat uses the last six dialogue lines and up to five distinct event excerpts. Confidence is an authored indication of source trust. It grants no rights. Ask “What do you remember?” or “Why did you tell Sable?” for local recall and testimony. These use the speaker’s highest-ranked event or latest decision.

### C. Personal AI access on Pages

Offline is the default. Choose Groq or Gemini in **P → Live AI**. The campaign worker keeps a personal key in memory, sends it directly to one fixed provider endpoint and forgets it on disconnect or reload. The separate host option still uses the capped Pages Function. See [setup and privacy](CLOUDFLARE_PAGES.md). All provider tests use fixtures.

### D. Decisions and trade

Each recipient handles at most one report per six simulation seconds. Loyalty and a trusted ally weigh against reporting a rival or a warning. A recipient can withhold, forward or escalate the first report. The second hop ends the chain. Only actors with incoming news need to deliberate. Ask the recipient for testimony.

Vex’s audit delay and Rowan’s work slip normally cost two crowns, plus one each for an active alarm and full suspicion from Vex. With three outside seats, ask a sworn Aldric to cap fees at one crown. A vote follows after 30 simulation seconds. Four outside seats with both members sworn and the leader below two suspicion keep the law. Otherwise normal prices return. This motion is available once per run. The council ledger shows the countdown and result.

## 5. Verification handoff

Run on Node 24.13 or later. Use isolated browser profiles and disposable saves.

| Command | Expected coverage |
| --- | --- |
| `npm run check` | Types, lint, all rules and persistence suites including `tests/rf_court.test.ts` |
| `npm run test:chat` | Local Worker, D1 and mock provider failure paths |
| `npm run preview:pages` | Build and serve the local preview on 4174 |
| `npm run test:pages` | Offline start, orders, ledger, map, backup and Sandbox restoration |
| `node scripts/test-kingdom.ts` | Prepared 17-pledge fixture, throne, assembly, reload and 18 relationship entries |
| `node scripts/test-upgrade.mjs` | Old offline cache replacement and IndexedDB retention |
| `RF_TEMP_SHOTS=1 node scripts/rf_playtest.ts` | Isolated Node campaign, travel, interiors and legacy isolation |

The scripted rules tests position actors and the player for specific checks. The browser succession test starts from a prepared save. Neither measures first-time player enjoyment or verifies a real provider.
