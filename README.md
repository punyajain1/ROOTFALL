# ROOTFALL · The Unbound Kingdom

[Agent handoff · setup, code map, verification and next work](AGENT_HANDOFF.md)

The king is dead. His last order keeps every wagon on the wrong side of the river. You’re the only human in a kingdom of AI agents. Learn whose word the watch accepts, change the orders and turn the kingdom’s own institutions against the dead king’s charter.

## Seize the Kingdom

Press **F → Private business** to carry letters, trade or negotiate. Try “Offer 5 crowns” and confirm the price separately. **J → Royal ledger** tracks income, favors, investigations and payroll. See the [crowns and corruption guide](docs/CROWNS.md).

Choose **Seize the Kingdom** or **Resume the Kingdom**. Existing crossing attempts continue in slot 3. Eighteen agents share seven institutions and four independent roles. Hold both members of a pair to control a seat. See the [implementation plan and full relationship graph](docs/KINGDOM_IMPLEMENTATION_PLAN.md).

1. Talk with **F**. Get Bram to deliver grain and silver in either order to secure all three bridge officers. Two alarms cause a temporary lockdown. You can also leave the bridge early to alter the market board or guild roll.
2. Use **J** for the council ledger and **M** for the roster, locations and outstanding endorsements. Ask an agent about their rule. Use typed orders or choices. A mistaken order can alert a contact. Ask for a review, or have a sworn contact recall warnings.
3. Recruit Lina or Vale to ride to posts from the map. Redirect an agent to the market, ask for a report or spend an available seal on a contact. Ten physical records offer alternatives to an endorsement.
4. At two outside seats, Isolde can review questionable records. Use the ledger to find her witnesses. A failed review can cost you a leader. Ask Tomas about rumors, Lina about debts and Rowan about the cave path.
5. With three outside seats, have Aldric add succession to the agenda and approach the Architect. Release the council, recruit Isolde to rule through her, or secure all six outside seats to claim the crown.

**P → Kingdom · Orders & influence** lets you restart or end this run. **Return to free exploration** discards the campaign attempt and restores the parked Sandbox. The original investigation remains under **Saved Journeys → Clock Tower Mystery**. Live conversation is optional.

## Clock Tower Mystery · Original campaign

At dusk, someone shared your fire. At dawn, two cups remain warm—one bearing a faint notched mark—yet a passing courier counted one fewer traveler than footprints in the mud.

Beyond the bridge lies **Whispering Village**, watched over by nine institutions: the **Glass Archive**, **Gearwright Workshop**, **Memory House**, **Messenger's Guild**, **Village Market**, **Broken Lantern Tavern**, **Guard Station**, **Town Hall**, and the soaring **Clock Tower**. Every hall holds a piece of the truth, and none of them agree.

---

## Choose Your Traveler & Opening

Before stepping onto the road, pick your name and look from four travelers—without locking in your past. Your forgotten history is never picked from a menu; it is shaped by the choices you make and the proof you uncover.

| Choose Your Traveler | Opening Valley Montage |
| :---: | :---: |
| ![Choose Your Traveler](images/screenshots/traveler-select.png) | ![The Valley of Cinderwater](images/screenshots/intro-valley.png) |

- **Oxblood Wayfarer** — Crimson cowl, chipped sword, waxed satchel
- **Moss Ranger** — Pine cloak, brimmed hat, carved ash staff
- **Slate Scholar** — Indigo mantle, strapped ledger, cyan lamp
- **Amber Lantern-Bearer** — Ochre mantle, hooded shawl, heavy beacon

A skippable four-part opening sweep introduces the valley, the silent Clock Tower, the nine institutions, and your camp—and you can replay it anytime from the Pause menu.

---

## Explore the Valley

Travel freely across a continuous voxel kingdom divided into **five distinct districts**—the **Village**, **South Fields**, **West Woods**, **East Marsh**, and **Northern Foothills**—spanning **22 named places**, **20 roadside encounters**, **15 optional side quests**, and **40 hidden finds**.

| Roadside Camp | Lantern Bridge | Village Market |
| :---: | :---: | :---: |
| ![Roadside Camp](images/screenshots/roadside-camp.png) | ![Lantern Bridge](images/screenshots/lantern-bridge.png) | ![Village Market](images/screenshots/village-market.png) |

| The Clock Tower | Town Hall | Glass Archive |
| :---: | :---: | :---: |
| ![The Clock Tower](images/screenshots/clock-tower.png) | ![Town Hall](images/screenshots/town-hall.png) | ![Glass Archive](images/screenshots/glass-archive.png) |

| Broken Lantern Tavern | Gearwright Workshop | Messenger's Guild |
| :---: | :---: | :---: |
| ![Broken Lantern Tavern](images/screenshots/tavern.png) | ![Gearwright Workshop](images/screenshots/workshop.png) | ![Messenger's Guild](images/screenshots/guild.png) |

| Memory House | Drowned Shrine | Waterfall Cave |
| :---: | :---: | :---: |
| ![Memory House](images/screenshots/memory-house.png) | ![Drowned Shrine](images/screenshots/drowned-shrine.png) | ![Waterfall Cave](images/screenshots/waterfall-cave.png) |

| Echo Caverns |
| :---: |
| ![Echo Caverns](images/screenshots/echo-caverns.png) |

---

## Step Inside

Open any door to step inside a richly detailed miniature interior—complete with flickering hearths, bottle racks, towering bookshelves, water-moat islands in the rain, glowing ritual rings, and stone crypts. Rotate the camera freely to look around; near walls tuck away automatically so your view stays clear.

| Broken Lantern Tavern | Glass Archive | Gearwright Workshop | Memory House |
| :---: | :---: | :---: | :---: |
| ![Tavern Interior](images/screenshots/tavern-interior.png) | ![Archive Interior](images/screenshots/archive-interior.png) | ![Workshop Interior](images/screenshots/workshop-interior.png) | ![Memory House Interior](images/screenshots/memory-house-interior.png) |

| Messenger's Guild | Town Hall | Waterfall Cave | Echo Caverns |
| :---: | :---: | :---: | :---: |
| ![Guild Interior](images/screenshots/guild-interior.png) | ![Town Hall Interior](images/screenshots/town-hall-interior.png) | ![Waterfall Cave Interior](images/screenshots/waterfall-cave-interior.png) | ![Echo Caverns Interior](images/screenshots/echo-caverns-interior.png) |

---

## Investigation Tools, Map & Journal

Your clues, quests, coins, seals, and personal notes live inside an antique brass-and-parchment grimoire that keeps proven facts separate from hearsay and your own theories.

| Atlas Map (Fog of War) | Side Quests |
| :---: | :---: |
| ![Atlas Fog Map](images/screenshots/fog-map.png) | ![Side Quests](images/screenshots/journal-quests.png) |

| Satchel & Pack | Investigation Board |
| :---: | :---: |
| ![Pack and Inventory](images/screenshots/journal-pack.png) | ![Investigation Board](images/screenshots/investigation-board.png) |

- **True Sight (`1` / `V`)** — Highlights nearby connections between townspeople.
- **Knowledge Lens (`2`)** — Searches and compares dates, records, and witnesses.
- **Whisperglass (`3`)** — Follows couriers carrying live dispatches across the valley.
- **Memory Lantern (`4`)** — Reveals characters carrying personal memories and echoes.
- **Atlas Map (`M`)** — Clears away the fog as you explore, pins custom route markers and notes, and unlocks fast travel only after you visit a place on foot.
- **Journal & Pack (`J`)** — Track the main mystery, pick up side quests, inspect collected evidence, and manage your seals, tools, crowns, and satchel items.
- **Investigation Board (`B`)** — Connect people, places, and clues with red string to map out your own theories.

---

## Meet the Townspeople

Eighteen named characters live and work across the valley on daily routes—each with their own duties, contacts, rumors, and reasons to doubt strangers:

- **Elowen & Iris** *(Glass Archive)* — Guard original ledgers and flood-rescued copies.
- **Tomas & Nyra** *(Broken Lantern Tavern)* — Keep tabs on warm meals, travelers, and hearthside rumors.
- **Maren** *(Memory House)* — Tends echo lanterns holding fragile personal memories.
- **Seraph & Flint** *(Gearwright Workshop)* — Maintain the waterwheel, brass gears, and locked workshop press.
- **Cedric & Lina** *(Messenger's Guild)* — Carry stamped dispatches and watch the river crossing.
- **Vex & Sable** *(Village Market & Caravan)* — Weigh grain, audit cargo, and keep fair trade books.
- **Bram** *(Guard Station)* — Checks permits at the gates and guards the north wall.
- **Aldric & Isolde** *(Town Hall & Disputed Crossing)* — Review petitions, truce seals, and town decrees.
- **Rowan, Ash & Vale** *(Wilderness)* — Dwell by the western falls, the marsh graves, and the ruined ridge observatory.
- **The Architect** *(The Clock Tower)* — Keeps the great clock turning above the valley.

---

## Mystery, Origins & Endings

- **Five interconnected investigations** lead from the **House with Two Cups** through the market, forge, guild, crossing, and Clock Tower—with more than one way to prove what happened.
- **Side quests & hidden finds** reward curiosity across every district, from missing bell signatures to lanterns buried in the reeds.
- **Four forgotten origins** — *Forbidden Outsider*, *Forgotten Creator*, *Trapped Investigator*, and *Architect's Experiment* — emerge naturally from what you choose to do and verify.
- **Five endings** — *Liberation*, *Become the Architect*, *Escape*, *Restoration*, and a hidden fifth ending for players who piece everything together.

---

## How to Play

Players open the landing page, wait for **Ready offline**, then choose **Play now**. After the first download, the campaign runs in the browser. No account or installation is required.

To preview the Cloudflare Pages edition locally with Node 24.13+ and a modern browser, run

```sh
npm ci --ignore-scripts
npm run preview:pages
```

Open [the landing page](http://127.0.0.1:4174). Progress saves in this browser’s IndexedDB across three story slots and an unlockable Sandbox. Use **Saved Journeys** to export a backup before changing devices, clearing site data or switching domains.

See the [Cloudflare Pages guide](docs/CLOUDFLARE_PAGES.md) to build and publish. Press **P → Live AI** in the Pages game to use a personal Groq or Gemini key for this session. The separate shared option uses a Pages Function and D1 usage counters. Live AI starts disabled. Authored dialogue remains available offline.

For the separate Node and SQLite edition run `npm start` and open [the game](http://127.0.0.1:4173). Its existing saves remain separate.

### Object inspection

At camp, face the cups and press **F**. Drag the illustration, use **← / →**, or choose **Show detail**. Try the second cup in the abandoned house, compare the Archive register, balance the market board scale, align the Observatory ring or test the Workshop lever. These are optional close-ups. Workshop authorization still uses the separate seal action.

Press **C** for first person. A gloved hand rises near physical targets. Enable the speaker on the toolbar and open **P → Sound mix** to adjust effects, ambience and music for this session.

### Controls *(customizable under `P → Controls & Keys`)*

Choose an action and press a free key, including Space. Escape or leaving the button cancels the change. The guide identifies conflicts. If an older setup has duplicate keys, the default owner keeps the key when possible. Other conflicting actions fall back to their defaults.

| Key | Action |
| :--- | :--- |
| `W` `A` `S` `D` or Arrows | Move (`Shift` to sprint) |
| `Shift + F` | Perform the tracked job action when prompted. Use F for choices. |
| `Q` / `E` | Rotate camera (`N` faces north, mouse wheel zooms) |
| `C` | Switch between overhead and first-person views |
| `T` | Stargaze outdoors or return to the previous view |
| Drag or `L` | Look around in first person. L captures or releases the mouse |
| `Page Up` / `Page Down` | Tilt your view up or down |
| Hold right mouse | Focus in first person |
| Hold `X` | Crouch and move slowly in either view. This leaves collision and interaction range unchanged. |
| `F` | Talk, inspect clues, enter doors, exit waygates. In first person you can also click or tap when the diamond turns gold |
| `J` | Open Journal & Pack |
| `M` | Open Atlas Map & Fast Travel |
| `B` | Open Investigation Board |
| `1` / `V` · `2` · `3` · `4` | True Sight · Knowledge Lens · Whisperglass · Memory Lantern |
| `P` | Pause menu (Graphics, Controls, Save Slots, Replay Intro) |
| `Esc` | Close open panels |

Stargazing pauses movement. Center a constellation to learn its name. The Lantern marks north. Use `T` to return to your original view.

Graphics adjust automatically (`Auto`) or can be switched anytime between **Low**, **Medium**, **High**, and **Ultra** in **Menu → Graphics & Display**. Start with Auto. Medium uses FXAA and bloom. High adds contact shading and switches to SMAA. Ultra also requests multisampling. All presets cap the render buffer at about 3.8 million pixels. Use **Head motion** to disable the first-person walking bob and sprint field-of-view change. The game respects the system reduced-motion preference for those effects.

---

## Folder Structure

| Folder | Contents |
| :--- | :--- |
| `src/client/` | Game visuals, camera, HUD overlays, map, journal, intro & Traveler selection |
| `src/campaign/` | Shared campaign rules, dialogue and Ink scenes |
| `src/local/` | Browser worker, IndexedDB saves and local requests |
| `pages/` | Landing page, offline cache and installation assets |
| `functions/`, `cloudflare/` | Optional chat endpoint and D1 usage limits |
| `src/server/` | Node edition, SQLite and protocol adapters |
| `src/shared/` | World map, quests, characters, movement, and graphics settings |
| `src/legacy/` | Preserved earlier build and shared handcrafted buildings/interiors |
| `tests/` | Automated verification checks |
| `scripts/` | Playtest and helper runners |
| `images/screenshots/` | Curated showcase screenshots featured in this README |
| `images/legacy/` | Archived screenshots from earlier builds |
| `screenshots_v2/` | Fresh automated captures from browser playtests |
| `ROOTFALL_UI_REFERENCE/` | Visual style guide, color palette, and reference frames |
| `docs/` | Story bible, world map, gameplay notes, and developer docs |

---

## Further Reading

- **Lore & Design**: [Story Bible](docs/STORY_BIBLE.md) · [World Map](docs/WORLD_MAP.md) · [Gameplay Design](docs/GAMEPLAY_DESIGN.md) · [Characters](docs/NPC_SYSTEM.md) · [Art Direction](docs/ART_DIRECTION.md)
- **Progress & Technical Notes**: [Project Summary](PROJECT_SUMMARY.md) · [Roadmap](ROADMAP.md) · [Setup](docs/SETUP.md) · [Architecture](docs/ARCHITECTURE.md) · [Testing](docs/TESTING.md) · [Performance](docs/PERFORMANCE.md) · [Credits](docs/REPOSITORY_CREDITS.md)
