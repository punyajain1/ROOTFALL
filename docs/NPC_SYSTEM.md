# ROOTFALL — NPC & Autonomous Life System (v2)

## Authority Boundary
- Simulation owns every NPC's authoritative `(x, z, floorId, activity, route, knownFacts, trust, suspicion)` through `rf_npc_sim.ts` and shared campaign rules. Pages executes them in a local Web Worker and Node through `rf_engine.ts`. Optional Pages chat can supply dialogue only.
- Rendering interpolates toward the exact simulated coordinates. Interaction proximity checks run on the same coordinates shown on screen.
- Movement, schedules, rumors, deliveries, and complete investigations require **zero LLM calls**.

## Key Cast & Institutional Roles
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
