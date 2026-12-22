# ROOTFALL single-player sandbox delivery plan

## Design target

A player should be able to explain which person they influenced, what changed in the world and who might retaliate. Keep the 18 named actors, seven institutions, slot 3 with parked free exploration, dark brass panels, typography, J ledger, M map and both cameras. Use small typed tables, the existing simulation clock, worker, storage and dialogue transport. No extra packages, engines, cloud simulation or background inference.

## 1. The missing key • first playable increment

At Tomas’s inn listen for debts. Learn that Flint left the forge key and that Tomas is his confidant. At Flint offer to settle his tab or threaten to tell Seraph. A paid settlement costs three crowns and earns trust. Pressure saves money but raises suspicion, leaves a false record and schedules a warning to Bram after 45 simulation seconds. Vale can recall it while pending. Both alternatives substitute for Sable’s signature, never the Workshop seat. Append a master key, then secure Seraph’s press to open the existing passage. Preserve the original endorsement and key-return routes. Keep the choice mutually exclusive and show its status in J. Test distance, information requirements, parsing, affordability, double spending, delivery, recall and passage changes. This proves one negotiation, not general language understanding.

## 2. Reusable negotiations and personalities

- Extract successful deal definitions into shared role data. Each has a fear, desired concession, witness, costs, refusal, competing offer, cooldown and authorized effect. First expand to Bram’s reputation, Cedric’s deadline, Elowen’s index, Vex’s tax and Isolde’s burden of proof. Give every other actor one distinctive bargain before expanding the roster.
- In campaign/turn.ts add a versioned optional intent proposal with speaker, offer, requested favor and referenced evidence IDs. Retain old clients. Give the model only encountered evidence and public offers. Resolve local phrasing and offline buttons through the same legal action list. Ask a clarifying question for uncertain terms. Require explicit confirmation for inferred payments or threats.
- In dialogue.ts render the engine outcome and then a short character line. Distinguish a lie from an observed fact in memory. A broken promise changes the next offer and may cause betrayal. Never use model text to write flags. Test paraphrases, negations, quotes, mixed requests, stale revisions, cancellation, invented proof and provider outages.
- Treasury milestone • enter using an inspector disguise plus Archive backing, a courier decree, amended tax papers, a diverted patrol or a rival’s testimony. Give each a distinct cost, witness and remedy. Verify all five from fresh saves without granting vault funds merely for entry.

## 3. Intelligence and active routines

- Extend J with expandable contact paths, discovered duties, rumors with origin and age, held permissions, pending deliveries and cases. Keep names and locations navigable. Hide undiscovered personal links while preserving sworn reports. Select a discovered contact to focus M. Implement with existing DOM and plain lines, keyboard focus and compressed narrow layouts.
- Feed the existing clock a bounded queue of shift handoffs, contracts, courier stops, hearings and votes. Keep at most one task per actor and twelve messages. Advance unloaded districts by timestamps. A loaded courier follows authored walkable waypoints. A stopped courier delays delivery. Only completion of an authorized task can change records. Show a visible route, handoff and ledger entry.
- Test uninterrupted versus reloaded outcomes, offscreen delivery, blocked paths, recalls, missed meetings and simultaneous accusations. Keep the existing first crossing solvable while actors move.

## 4. Exposure, stealth and physical play

- Keep local suspicion and bridge heat separate. Add kingdom exposure from corroborated incidents. Count a source once. Levels 0–5 mean unknown, questioned, watched, wanted, hunted and detained. At each step show the cause, consequence and recovery path. A guard must actually reach a visible player to arrest them.
- Add facing, distance, floor and collision checks for observation, eavesdropping, hiding, taking fictional keys, intercepting satchels and changing clothes. Disguises pass visual checks only. Workbench forging consumes a blank and an impression and records a witness. Test behind walls, both cameras and chunk boundaries. Inspect art, movement and world definitions before altering paths.
- Reuse a guarded interior for confinement. Inventory goes into recoverable escrow once. Permit a jailer bargain, registry correction or sworn favor, plus a timed release to prevent soft locks. Confirm backups restore custody and escrow exactly once.

## 5. Replay and ROOT authority

- Store a ruleset version and deterministic scenario seed per new kingdom. Select authored variants for debts, loyalties, patrol phases, policies, shortages and initial opportunities. Preserve identities, minimum two outside links per house and legacy layouts. Run reachability tests across 100 seeds with at least two opening routes, three viable seats and a recoverable full takeover.
- Add a separate progression display for Unauthorized Human, Impersonator, Social Engineer, Shadow Official, Administrator and ROOT. Award successive milestones for accepted cover, a verified trust chain, four seats, a lawful throne and a ratified charter backed by all six outside seats. Keep the other endings.
- At ROOT let players change one in-world law at a time, starting with tolls, permit requirements and who may issue orders. Preview affected offices, vote, then show price, route and dialogue consequences. Preserve previous law for repeal. Never change application permissions.

## Release gates for every increment

Use npm run check, mock provider tests, offline browser journeys, kingdom succession and cache upgrade checks. Verify a fresh run, backup round trip, parked Sandbox and untouched legacy saves. Compare gzip bytes for the same built JS files with the same tool. Review any increment above 10 KiB and remove unused assets before accepting it. Do not add a graph library, model SDK, texture pack or per-frame AI work. Observe three first-time players separately, recording time to first self-directed choice, confusion, failed attempts and recovery. Scripted passes cannot replace this playtest.

## Playable build checkpoint

The sections above describe the design target. This checkpoint describes the implemented scope.

- **Negotiation**. Approach any of the 18 agents, select **Listen for a private lead**, then pay or promise to return in 90 simulation seconds. The new offers use the same bond mechanic with individual requests, costs and selected role-specific outcomes. An unfulfilled promise creates a lasting memory, suspicion and exposure. A versioned optional model intent can suggest a listed deal. Use **Review orders** to confirm. No key is needed. Special offices keep their quorum or witness requirements.
- **Intelligence**. J shows scenario, exposure, current shipment, vote, obligations and pending reports. Expand a known agent and use **Locate on map**. Cedric walks the bridge handoff after the crossing. Intercepting him delays dispatches. The shift cycle changes fees and gives a short Treasury entry window. Follow the scenario contact to accept a delivery, collect at the market board and return for three crowns.
- **Treasury**. Enter the Memory House using a guard-station cloak and Elowen’s backing, a dispatch blank from Cedric pressed with Ash’s key impression at the workshop, an altered market tax entry, a diversion from sworn Bram or testimony from sworn Vex. A sworn tax clerk also authorizes entry. Entry never transfers funds.
- **Exposure**. A report, disputed record or default can increase exposure. At three, riders check your disguise. At four, avoid Ash and Bram. A nearby visible guard can detain you. Records provide temporary cover. Seek Lina for sanctuary. In custody use the guard register to pay, call a sworn witness or use a key impression. Parole after 45 seconds also restores the purse and pack. The simulation pauses major street decisions while detained.
- **ROOT**. After taking the throne with all six outside seats, speak to the Architect and ratify the charter. A 20-second vote can abolish guild fees, open the Treasury and Archive passage or let Aldric pardon exposure. One law applies at a time. Repeal restores the preceding law. Other endings remain available.

### Scope and verification

The local simulation uses bounded flags, timestamps and existing gossip queues. Variants change the shortage, employer, price, contact weighting and shift offset. The underlying relationship graph and map remain authored. The first implementation uses one visible bridge courier, scheduled offscreen reports, a local pursuit and a timed patrol gap. It does not simulate every courier journey, guard rotation or institutional meeting physically. Disguises and concealment are rule states with ledger feedback. Unique negotiation trees for each role, fully animated disguises, broader stealth perception and blind-player balancing remain follow-ups.

See tests/rf_sandbox.test.ts for seeded progression and focused mechanics. The 100-seed test positions actors for rule checks, verifies an alternative pass opening and takes the convoy route to ROOT. It does not walk every seed end to end. scripts/test-kingdom.ts imports a prepared 17-pledge save in Chrome and exercises the final succession, charter, vote and reload. Provider tests use fixtures. No public deployment or live provider traffic.
