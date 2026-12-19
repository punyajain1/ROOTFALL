# ROOTFALL redesign and open world

Give the only human in a village of autonomous agents a reason to explore. Follow contradictions in what people remember, what the town records and what its machines do until the player can confront the Architect in the clock tower.

**For the implementing agent** — Read the [detailed implementation plan](docs/ROOTFALL_IMPLEMENTATION.md) alongside [project instructions](AGENTS.md) and [the current build summary](PROJECT_SUMMARY.md). The two design briefs set the new direction. Older chapter and region plans describe the starting build.

## In scope

- One walkable village anchors a continuous dark fantasy world. Aim for 6–10 times the current reachable area, subject to density and laptop performance. Stream scenery as the player moves.
- Make nine institutions affect one another through witnessed events, memory, tools, trade, trust and messages. Keep the single-player server in control of outcomes.
- Replace the chapter checklist with a mystery, physical investigation abilities, multiple evidence paths and lasting consequences. Preserve useful systems.
- **One story, four possible origins.** Players wake with amnesia. Their investigations, decisions and relationships determine which origin becomes true. Players gradually discover whether they are the forbidden outsider, forgotten creator, trapped investigator or subject of the Architect’s experiment. Leave the origin unset at the start. Never assign it randomly or ask players to select it from a menu. Keep the same central mystery and journey to the tower.
- **Five endings.** Include Liberation, Become the Architect, Escape, Restoration and the difficult secret ending Break the Cycle. Earlier actions shape the options and consequences at the clock tower. The player makes the final decision. Each origin can lead to different outcomes.
- **Start the redesigned campaign fresh.** Keep original saves separate and untouched. Continue resumes only a redesigned save. No old progress carries over.
- Support free conversation and autonomous schedules with bounded model calls, free-tier provider limits and an explicit offline fallback.
- Target 15–20 distinctive locations, 20 or more encounters, 15 or more optional quests, 40 or more hidden finds, caves, ruins and recurring travelers. Preserve authored story facts across seeds.
- **Adaptive graphics for laptops.** Offer automatic adjustment and manual Low, Medium, High and Ultra presets. Keep clues, characters, interactions and story outcomes consistent across settings.
- Verify the opening, visual quality, exploration, alternate endings and persistence in the game. Record live, mocked and unverified results separately.

## Handoff and review

Start with milestone M0 in [the implementation plan](docs/ROOTFALL_IMPLEMENTATION.md). Measure the existing build, preserve original saves and map the village before expanding it. Prove the first investigation on foot from camp to village, including a delayed NPC response and a saved consequence. Then complete the wider world, all four origins and all five endings.

The scope decisions above are settled. The opening case, specific ending costs, unlock rules and graphics thresholds are proposals for the implementing agent to test. Record any untested hardware and services explicitly.
