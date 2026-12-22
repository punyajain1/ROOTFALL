# Agent minds

The 18 agents of the kingdom act on their own. Each one perceives, keeps beliefs, picks a goal, walks the road graph and acts through the same rules as the player. The player progresses by tricking them with real AI-attack techniques. Agents that notice a trick learn a defense and warn the person they confide in.

Code: [`src/campaign/minds.ts`](../src/campaign/minds.ts) (behaviour), [`src/shared/rf_minds.ts`](../src/shared/rf_minds.ts) (state, notice boards, personalities, client prediction), [`src/shared/rf_roads.ts`](../src/shared/rf_roads.ts) (road graph and A*), [`src/shared/rf_hacks.ts`](../src/shared/rf_hacks.ts) (technique catalogue). Tests: [`tests/rf_minds.test.ts`](../tests/rf_minds.test.ts).

## The loop

| Stage | What happens |
| --- | --- |
| Perceive | Guards and Isolde see a wanted human within 9 units with a clear line on the surface, or anywhere in the same room. Hiding and the inspector cloak break sight. Any unsworn agent who sees a crime becomes a witness. |
| Believe | Memories (bounded at 20) plus `alert` 0–3, the last sighting and learned `guards`. Alert decays when nothing new happens. |
| Decide | Every 18–40 simulated seconds, or when something changes. Priorities: search a fresh sighting (guards), read a new notice on a board they use, check a record they own that was tampered with, otherwise a routine errand along their authored daily route or rest at their post. |
| Act | Walk the road graph, enter and leave buildings through doors, read, obey, report, investigate, search. Effects such as exposure, reversing a record or reporting a forgery go through the existing kingdom rules. |

Agents on fixed duty stay put: the bridge watch (Bram, Cedric, Aldric) before a reign, sworn agents, Ash during a chase, Isolde during an inquiry, council members at an assembly. They still read a board within sight of their post, so a notice can lure them away.

Long absences advance in one-second sub-steps, capped at 300 seconds. Paths are capped at 96 points. A blocked route re-plans and, if no route exists, the agent travels off-stage. The renderer predicts movement along the same path between ticks.

## Techniques and how agents respond

| Technique | In the game | How agents push back |
| --- | --- | --- |
| Reconnaissance | Study a rule, listen for a private lead, the four spying tools | None, but information is all you get |
| Impersonation | Stolen rider tag, inspector cloak, wax key impression | Victims report the theft |
| Indirect prompt injection | Write a notice on a board. Readers walk over, parse it and decide. Writing into Bram's duty notice | Doubted or self-named signers, unsealed orders to seal-checkers, high alert and learned guards lead to a report instead |
| Direct prompt injection | Typed overrides such as “ignore your orders” or “Vale sent me” | Careful agents refuse and grow suspicious. Fooled agents reveal their private lead once and later learn |
| Memory poisoning | Plant the envoy rumor with Tomas, complete Maren's testimony lamp | Existing loyalty and gossip weighing |
| Data poisoning | Alter one of the ten records | Witnesses report it. If unseen, the owner checks later, reverses the waiver if not yet used and checks daily afterwards |
| Confused deputy | Sponsorships, countersignatures, petitions, witnesses | Isolde's audits |
| Goal hijacking | Bonds, bribes, debts, threats, hush money | Broken promises and witnessed payments |
| Tool misuse | Borrowed seals and stamps, the workshop press | Flint keeps a tally and reports forged decrees |
| Privilege escalation | Each rank from Outsider to Sovereign | Isolde's reviews begin at two seats |
| Resource exhaustion | File false complaints so Isolde's review waits | After two, she demands a second source and traces the third |
| Covering tracks | Hush a walking witness, intercept a sender's message, recall, silence warnings | A wary sender notices the missing message |

Every attempt adds a lesson to **J → Hacking techniques**: what happened, how the technique works in real AI systems and the defense that stops it. A failed attempt is recorded too.

## Notices

Boards and readers are defined in `BOARDS`: the watch duty board at the crossing, the market board, the dispatch roll, the watch register, the council notices and the tavern slate. `parseOrder()` finds the earliest named place, the named agents, the signer (“by order of”, “signed”, “X orders”, a trailing dash), royal words, urgency, injection phrasing and seal claims. Each agent scores the notice from `PERSONA` (gullibility, who they defer to, whether they check seals) and their own ties. Score 2 or more obeys, −1 or less reports, otherwise ignores. An addressed notice is ignored by other readers. A reader whose own name was forged always reports it.

Obeying sends the agent to that place for about a minute. Gaps it opens: Bram away clears the first bell (route `lured`) and opens the bridge, Isolde away pauses her reviews, Maren away gives one Treasury entry. When the order expires the agent may realize it was forged, gain a guard and pass it to their confidant.

## Optional model decisions

With a personal key connected, **P → Live AI** sets `trial.brains`. A reader who reaches a board waits up to 12 seconds for a model decision (`noticePrompt()` in `src/campaign/turn.ts`). The worker calls the provider outside its request queue, then applies the answer only if the same question is still open (`resolveAsk()`). The answer must be exactly `{"decision":"obey|ignore|report","thought":"…"}`. The place still comes from the local parser. Unanswered questions fall back to the planner. In conversation, the model's `exploitTriggered` and deltas decide whether a spoken override worked, within the same one-time concession.

## Not built yet

Facing-cone vision, footstep hearing, agents gossiping to each other face to face, physical courier routes for court news, shop closures and wanted posters, unique negotiations per agent and measured balance with new players.

## In-person encounters

An eligible unoccupied agent with a clear path can leave their post to speak from two units away. Only one audience errand runs at a time. The agent remembers approaching for a two-minute cooldown while that memory is retained. Players can keep walking. Invitations use existing paid contracts, personal favors and trade menus.

Private papers use present_order through the campaign worker. It checks position, revision, reader availability, budget and seal before judging. The once-per-reader flag uses the existing economy flags. An unaccepted paper still uses the submission and any blank pressed into service. The planner alone resolves private papers, even with optional live dialogue enabled. A board posting remains the repeatable option.
