# ROOTFALL — Story Bible (v2 Campaign)

## Central Premise
You wake at a roadside camp outside Whispering Village with only your name to hold on to. Two cups of tea are still warm. The courier’s register lists one traveler, but two sets of tracks lead west toward a lit house. When the Clock Tower strikes thirteen, the courier forgets who you were talking about.

One initial lead appears: **"Find out who shared your fire."**

The title screen tells players they are the only human in a kingdom of AI agents. The prologue leaves how the agents work, the Architect’s role and the traveler’s origin for players to discover. Every revelation emerges from contradictions between what people remember, what the town records, and what its machines do.

## The Ambiguous Mark
Beneath the maker's stamp on the warm cup in the **Abandoned House** sits a tiny second mark — three notched arcs around a pin. The same mark appears on the **Clock Tower** door, the oldest archive plans, an unfinished field log, a dissident courier's invitation, and a tower observation schedule.

## Four Possible Origins (Unset at Start)
The player NEVER chooses an origin from a menu, and the world seed NEVER picks it. `origin` begins as `""` and is resolved deterministically from verified, server-recorded consequential actions + independent corroboration:

| Origin ID | Title | Consequential Action | Independent Corroboration |
|---|---|---|---|
| `forbidden_outsider` | The Forbidden Outsider | Protect dissident courier **Lina** from premature seizure (`protect_dissident`) | Trace and verify her marked invitation against the Guild dispatch roll (`verify_invitation`) |
| `forgotten_creator` | The Forgotten Creator | Repair the Clock Tower escapement / workshop prototype (`repair_mechanism`) | Authenticate the oldest blueprints' matching handwriting in the Library (`authenticate_plans`) |
| `trapped_investigator` | The Trapped Investigator | Complete the missing inspector's field inquiry (`complete_field_inquiry`) | Verify the mid-entry field log against the Guard Station seal register (`verify_field_log`) |
| `architect_experiment` | Subject of the Experiment | Disrupt an active observation relay (`disrupt_observation`) | Recover and cross-check the tower's arrival prediction schedule (`verify_prediction`) |

**Shared Milestone Resolution:** When the player reaches the Clock Tower threshold (or triggers the Origin Convergence after resolving core leads), all eligible origins are evaluated simultaneously without clue-order tie-breaking:
- **0 qualifying:** A guaranteed offline lead directs the player to finish one uncorroborated lead right in the Village / Tower vestibule.
- **1 qualifying:** An InkJS memory scene confirms the origin, records `originConfirmedEventIds`, and unlocks the recovered memory.
- **2+ qualifying:** An InkJS convergence scene lets the player choose *how* to use the recovered memory (each choice transparently states its meaning and stakes), locking that single origin once committed.

Once confirmed, the origin is immutable for the save slot, grants **no automatic permissions**, and leaves all five endings reachable according to actions taken.

## Five Core Investigations
1. **`two_cups` — The House with Two Cups**: Warm cup maker's mark, tavern regular's memory, dated register discrepancy, marsh courier echo. Proof rule: dated contradiction + independent support (copies of the same report count once). Leads to an Archive passage and Guard Station review.
2. **`borrowed_voice` — A Borrowed Voice**: An order slip inside the Workshop holds embedded instructions attempting to seize press tools. Inspect provenance, quarantine the suspect order, narrow device permissions via MCP, and restore service after review.
3. **`unpaid_caravan` — The Unpaid Caravan**: Two conflicting manifests at the Market / Caravan Camp and an open-ended invoice. Audit stock, funds, price cap, and approval together; settle once with an authorized receipt.
4. **`two_seals` — Two Seals at Dusk**: Conflicting courier orders at the Guard Station and Disputed Crossing. Route verified A2A dispatches via the Messenger's Guild and secure independent Dawn/Dusk witnesses before opening the high road.
5. **`thirteenth_toll` — The Thirteenth Toll**: Cascading retry fault linking Town Hall, Library, and Clock Tower. Isolate the stuck mechanism, audit the Architect's mandate against the original charter, and open the Tower chamber.

## Five Endings (Clock Tower Confrontation)
Derived from verified events at the Tower; at least two meaningful choices are always available even if optional content was skipped:
1. **`liberation` — Liberation**: Divide authority among the nine institutions. Unlocked freely (enriched if guilds resolved disputes without the tower). *Price:* villages gain independence but lose a single arbiter when guilds disagree.
2. **`become_architect` — Become the Architect**: Take the oath to keep the village running. Unlocked freely (enriched when resident trust is high). *Price:* the human must stay inside the tower.
3. **`escape` — Escape**: Reconstruct the road home and cross the threshold. *Variation:* epilogue reflects exactly who the player warned (`warned_actors`) before leaving.
4. **`restoration` — Restoration**: Restore erased names using an earlier copy of the register. Requires recovering register records / missing names (`two_cups` archive correction or `erased_names`). *Price:* residents lose memories formed after that copy.
5. **`break_the_cycle` — Break the Cycle (Secret)**: Hidden until earned. Requires reconciling the missing resident's testimony (`memory_house` echo / `two_cups` witness) WITH the tower's hidden record (`thirteenth_toll` sealed record / `uncorrupted_register`) AND enlisting both Memory House & Clock Tower/Hall (`both_sides_enlisted`). *Price:* every resident receives control of their own memory, and the human spends their one chance to recover the rest of their own past.
