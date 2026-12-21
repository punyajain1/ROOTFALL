# ROOTFALL — NPC & Autonomous Life System (v2)

## Authority Boundary
- Simulation owns every NPC's authoritative `(x, z, floorId, activity, route, knownFacts, trust, suspicion)` through `rf_npc_sim.ts` and shared campaign rules. Pages executes them in a local Web Worker and Node through `rf_engine.ts`. Optional Pages chat can supply dialogue only.
- Rendering interpolates toward the exact simulated coordinates. Interaction proximity checks run on the same coordinates shown on screen.
- Movement, schedules, rumors, deliveries, and complete investigations require **zero LLM calls**.

## Clock Tower Mystery · Original cast and institutional roles
| Actor ID | Name | Institution | Voice / Duty | Carried Prop |
|---|---|---|---|---|
| `elowen` | Elowen | Library | Careful archivist safeguarding dated registers | Scroll tube |
| `tomas` | Tomas | Tavern | Warm innkeeper trading witnessed stories | Tankard |
| `maren` | Maren | Memory House | Gentle keeper distinguishing echoes from official rolls | Echo lantern |
| `bram` | Bram | Guard Station | Terse warden enforcing signed permits | Halberd |
| `seraph` | Seraph | Workshop | Practical smith scoping mechanical device rights | Hammer |
| `vex` | Vex | Market | Honest broker reconciling stock, prices, and crowns | Brass scale |
| `cedric` | Cedric | Messenger's Guild | Brisk courier carrying scoped A2A dispatches | Satchel |
| `aldric` | Aldric | Town Hall | Deliberative clerk reviewing corroborated petitions | Ledger |
| `architect` | The Architect | Clock Tower | Measured intelligence maintaining the town's oath | Brass key |
| `lina` | Lina | Recurring (Dissident) | Guarded runner carrying a hidden marked invitation | Cloak |
| `iris` | Iris | Library / Archive | Bookbinder guarding the flood copy | Folio |
| `flint` | Flint | Workshop | Apprentice checking crate provenance | Wrench |
| `nyra` | Nyra | Tavern Regular | Sharp-eyed patron who remembers two meals | Cup |
| `sable` | Sable | Caravan / Market | Assayer auditing double manifests | Coin pouch |
| `rowan` | Rowan | West Woods | Hermit watching waterfall echoes | Staff |
| `ash` | Ash | East Marsh | Gravekeeper tracking borrowed headstones | Spade/lantern |
| `vale` | Vale | Northern Foothills | Former inspector whose field log stopped mid-entry | Spyglass |
| `isolde` | Isolde | Town Hall / Crossing | Dawn arbiter witnessing two-seal agreements | Signet |

## Daily Route Graph & Delivery Mechanics
- Each actor follows a named 4-phase loop across real roads (home / post → work → market/square → tavern/watch), interpolated via shared road waypoints (`rf_npc_sim.ts`).
- When a player acts on evidence (e.g., presenting corroborated proof to Elowen or Aldric), a `ScheduledTask` spawns with `sender`, `recipient`, `dueTime`, `expiry`, `cause`, `attempts`, `scope`, and `outcome`.
- While in transit, the courier visibly walks the road segment between sender and recipient. Whisperglass reveals the route fragment.
- Reloading during transit resumes cleanly; when `simTime >= dueTime`, the task commits **exactly once** (idempotent via `appliedEventIds`), updating only the recipient's knowledge and affected gate/policy — uninvolved actors stay unaware!
- If a witness is absent or a road is blocked, the system leaves an alternate rendezvous note or secondary record so no investigation deadlocks.

## Knowledge, Rumor Distortion & Dialogue
- Facts are strictly typed: `observed` (direct witness), `delivered` (scoped A2A receipt), `record` (dated register), `rumor` (distorted tavern gossip — never grants access!).
- Optional LLM inference (`gateway.ts`) consumes only visible recent events, filtered personal recall, mood, goal, and untrusted-data framing.
- Late LLM responses after a slot switch or revision change are dropped safely.
- Offline fallback answers naturally using actor voice, duty, trust, known facts, and observed/delivered memory.

## The Unbound Kingdom

The main campaign in slot 3 uses src/campaign/crossing.ts for the watch notice, ledger, seal and witness routes. Warnings and lockdowns resolve on game ticks. The cart and captions display committed deliveries. Returning to exploration restores the parked snapshot.

src/campaign/turn.ts defines bounded context and the seven-field proposal. Character rules come from authored definitions. A model can suggest an intent, but the campaign checks the target, distance, current permissions and alarm state. Dialogue text and suggested numeric deltas grant no authority. The watch has offline choices and local text matching for provider failures.

The Unbound Kingdom uses the [seven-seat graph and implementation plan](KINGDOM_IMPLEMENTATION_PLAN.md). The original cast table above applies to the separate investigation. The kingdom campaign uses the same 18 IDs, with roles and directional relationships in `src/shared/rf_court.ts`. The source of the office rules is `src/shared/rf_dominion.ts`. Both partners must pledge to hold a seat.

`src/campaign/court.ts` resolves timed social messages, reviews, witness challenges and the treasury. `src/campaign/dominion.ts` applies direct authority and quorum checks. `src/campaign/crossing.ts` keeps the bridge orders and council secretary. The seven seat pairs and four independent agents appear in the ledger. The Cloudflare Worker still handles optional conversations. Gossip and audits do not issue provider calls.

Kingdom memory and trade rules are described in the [seven seats handoff](KINGDOM_IMPLEMENTATION_PLAN.md). Personal dialogue uses the selected provider directly on Pages. Shared chat uses the Function. Local testimony and votes require no model calls.

## Scripted specialists

The kingdom adds [six paid-work contacts](CROWNS.md#six-specialists) alongside its 18 agents. Each has three daily stations, an activity at each, a distinct costume and a fixed dialogue line. The schedule uses the 24-hour simulation clock separately from the 180-second payroll timer. Shared positions in `src/shared/rf_specialists.ts` drive surface rigs, proximity checks and directions. These contacts have no chat, tools, votes, independent wallets or AI memory.

Market escrow backs the fees. Existing institutions sponsor the transactions, so the royal ledger shows the sponsor and job title while the journal identifies the specialist. Campaign state stores personal ranks in `economy.reputation` and the accepted rank bonus in the active contract. The campaign rules validate proximity, revision, current job, payment and deadline. Older saves default to Newcomer. Run `node scripts/test-contracts.ts --specialist` against the Pages preview to verify the offline Mira interaction.
