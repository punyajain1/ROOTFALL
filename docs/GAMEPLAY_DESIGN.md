# Gameplay design

## Core loop

1. **Watch.** Use Hacker Vision (V or 1) to see each nearby agent's rule, who they trust, what they are doing and how alert they are. The Record Lens (2) lists the kingdom's records and your notices. Whisperglass (3) marks agents carrying reports or messages. The Memory Lantern (4) reads the nearest agent's beliefs and learned defenses.
2. **Pick a lever.** Every agent has a rule, a trusted source, a doubted source, a confidant and a private weakness ([relationship graph](KINGDOM_IMPLEMENTATION_PLAN.md)). Each lever maps to a real technique ([agent minds](AGENT_MINDS.md)).
3. **Trick them.** Forge a notice, alter a record, talk them out of their orders, plant a rumor, pay a debt, borrow a seal, or have a sworn agent vouch for you.
4. **Live with the response.** Witnesses walk off to report you. Owners find edits. Lured agents return and may realize. Exposure climbs from Unknown to Detained (0–5; see [custody, Treasury entry and ROOT laws](KINGDOM_IMPLEMENTATION_PLAN.md#exposure-custody-treasury-entry-and-charter-laws)). Agents who were fooled learn, so the same trick rarely works twice.
5. **Climb.** Hold both members of an institution to take its seat. Ranks run Outsider, Broker, Manipulator, Shadow Official, Sovereign, then ROOT. Unfinished-seat guidance comes from `src/shared/rf_seat_guide.ts`.

The opening is a 60-second inspection at the Disputed Crossing ([first fifteen minutes](FIRST_FIFTEEN.md)). Money, jobs and combat are in [crowns and corruption](CROWNS.md).

## Free exploration

Slot 3 holds a free-roam world with every gate open, decorative roadside vignettes and agents on fixed daily routes. Starting the kingdom parks it. **P → Kingdom → Return to free exploration** restores it.

## Graphics

`Auto` starts at Medium and adjusts after warmup: down one tier after two five-second windows with p95 frame time above 33 ms, up after 30 seconds below 22 ms, with a 10-second cooldown. Manual Low, Medium, High and Ultra are available. Agents, interactions, collision and outcomes are identical on every preset. See [performance](PERFORMANCE.md).

## Saves

IndexedDB database `rootfall-kingdom`, `schemaVersion: 3`. Export, import and recover from **Saved Journeys**. Saves from the retired campaigns were discarded at the owner's request.
