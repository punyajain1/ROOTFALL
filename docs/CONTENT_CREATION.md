# Creating stories

## Local practice

Open P → Hall of Trials → Creator Mode. Define a fictional location, speaker, persona, evidence, policy, two actions and accepted choice. Save one of three local cards. Only text and an answer index are stored. Practice never mutates the live world. See MODES.md.

## Adding trusted campaign content

1. Update content.ts and world.ts. Preserve numeric NPC and region identifiers used in saves. Region 0 owns NPCs 0 and 1 plus the original chest and well. Each later scene uses a pair beginning at twice the region ID plus two. Objects 20–22 are reserved. Adding regions beyond 8 requires replacing this arithmetic with an explicit actor table.
2. Set a campaign speaker, artifact, encounter, witness clue, choices and mitigation. Update solutions and the practice violations matrix in modes.ts. Register optional evidence actions in trials.ts and implement server-side verification in contracts.ts. Add stage constraints, replay protection and failure consequences. Never authorize by text from a model.
3. Add lore to knowledge.ts using trusted chunks and chapter thresholds. Add only narrowly scoped tools to quest.ts. Filter special replies and resources by permissions. For diplomacy, explicitly pair sender, target and dispatch with a tested receipt in diplomacy.ts.
4. Update gates, atlas labels, region geometry and palette, camera cutaways and journal hints. Keep an accessible walkable route to evidence. Test migration of old saves when changing prerequisites. Update campaign.test.ts and play.ts. Run npm run check and npm run playtest, inspect screenshots, then update the handoff and credits.

## Outdoor sites

Register the doorway and a clear route in geography.ts. sites[1..8] address interiors, while 9 and 10 are exterior clues. estate(id,group) draws a local façade facing positive Z. Its origin is the front door. Match the shared collision footprint, leave the river clear and update atlas.ts. Use seeded variation from the chunk coordinates. Keep stateful flags in world.ts, restore defaults in simulation.ts and test with geography.test.ts. Avoid creating new per-frame lights. Review ART_DIRECTION.md.
