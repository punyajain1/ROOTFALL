# ROOTFALL · Playable opening

## Scope

Make the first conversation and the first shipment playable in roughly three minutes. Keep the existing dark-fantasy layout, both cameras, offline campaign authority and save format. Use the existing bridge, agents, notice, dispatch tag, cart model, audio and mission compass.

| Target time | Player experience | Implementation |
| --- | --- | --- |
| 0:00–0:30 | The opening hands over control beside two waiting wagons. Cedric is marked. Walk to him and ask what he can do. | The existing `ready` phase holds the inspection. Show a short objective and two relevant choices. |
| 0:30–1:30 | Ask Cedric to vouch, try a pass, or approach Bram. Bram explains his rule. The watch becomes a threat once engaged. | Authoritative start conditions and existing cover routes. The compass points to recovery contacts and the tag. |
| 1:30–3:00 | Tell Bram which wagon to send. Watch the barrier open and the chosen wagon cross. Hear who benefited. | Reuse the 12-second shipment and the existing market and Cedric outcomes. Present cargo choices first when the player has standing. |

## Implementation and safeguards

- Use a short instruction at the end of the existing skippable montage. Keep the direct Bram shortcut and replays.
- Guide the player to Cedric during `ready`. The spawn is beside Cedric at the wagons. Approach Bram closely, enter his audience, post the bridge notice, take the tag, or request cover through Cedric to start the existing clock. Leaving the staging area is untimed; the bell starts only when Bram spots or receives the player. A successful cover can clear the clock immediately. Keep the current pursuit and custody recovery.
- Use the existing conversation panel. Surface context-specific choices first (two primary actions, with `More actions…` for the rest). Keep free speech, secondary actions, the interaction wheel and the current paper inspection. Return to the world with a voiced caption after Cedric vouches or Bram orders a shipment. An accepted order shows the inspection, steps the NPC aside and closes with a caption; a refusal reveals doubt and offers a way forward.
- Derive each decorative cart from the existing shipment state and terrain height. The selected cart moves across the bridge and leaves the scene when delivered. The shipment timer and economy remain authoritative in the campaign worker. Cart meshes have no physical collision.
- **Bread Before Dawn** uses the same visible approach: the farm cart shows a broken axle, dropped wheel and spilled sack until repaired, hired or covered by Cedric’s favor; the loaded cart follows the route to market and stays visible while the grain bundle unloads; delivery returns a line prefixed `Market receipt · `.
- Preserve the existing access checks and existing stored phase values. Resume scanning and active shipments from their saved state.

## Verification and follow-up

- Test both cargo orders offline and confirm gate, timer, one delivery, economy effect and Cedric’s later reaction. Check reload during scouting and transit, the tag, Bram’s private paper acceptance and refusal, custody recovery, and both cameras.
- Use the existing browser scripts for regressions and the first-bell rules test for both choices. `scripts/test-first-bell.ts` covers the new opening, Cedric’s cover, the dispatch tag, reload and the first wagon; `scripts/test-harvest.ts` covers Bread Before Dawn including the broken axle choice and market receipt. Record whether the player can identify the next action with the journal closed.
- Run five uncoached first-time sessions. Aim for four players to recognize Cedric’s offer and explain what changed after their first action. Aim for three to order their first wagon in about three minutes. Tune pacing and prompts from observations before expanding this flow to other quests.
- If players keep walking past the parked carts or expecting to steer one, add a short arrival interaction at the bridge and test that cue. Keep the actual shipment result worker-authoritative.
