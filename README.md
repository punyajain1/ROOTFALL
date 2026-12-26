# ROOTFALL · Seize the Kingdom

The king is dead. His orders still stand. You are the only human in a kingdom run by 18 AI agents, and every one of them reads, remembers and decides on its own. Take the kingdom by tricking them with the same techniques used against real AI systems: forged instructions, poisoned records, false rumors, stolen credentials, bribes, borrowed tools and trust chains. Every trick is named in your ledger along with the defense that would stop it. Agents who catch you learn.

The whole game runs in your browser, works offline after the first visit and needs no account. Live AI is optional and uses your own key.

| Title | The watch is coming | A forged order works |
| :---: | :---: | :---: |
| ![Title](images/screenshots/title.png) | ![The opening at the Disputed Crossing](images/screenshots/kingdom-opening.png) | ![Bram leaves his post after reading a forged notice](images/screenshots/kingdom-lured.png) |

[Project summary](PROJECT_SUMMARY.md) · [Roadmap](ROADMAP.md) · [Testing](docs/TESTING.md) · [Development log](DEVELOPMENT_LOG.md)

## How it plays

1. **The first bell.** A 60-second inspection finds a human at the Disputed Crossing. Get a name on the roll, borrow Cedric's seal, have him vouch for you, steal the brass rider's tag, or pin a forged order on the watch duty board that sends Bram away.
2. **The crossing.** Decide which wagon goes first. Grain feeds the village. Silver saves Cedric's horse. Both choices have costs that follow you.
3. **Seven seats.** Every institution has a leader and an operator. Turn both to hold the seat. Four independents can help or expose you. Each agent has a rule, someone they trust, someone they doubt, someone they confide in and a private weakness.
4. **The agents push back.** They walk the map on errands. Witnesses hurry to report what they saw, unless you hush or intercept them. Record owners notice edits and reverse them. An agent fooled once checks more carefully and warns a friend. Isolde audits suspicious offices.
5. **The throne.** With three seats Aldric can slip succession onto the agenda. Rule through the council, through Isolde, or take the crown with all six outside seats, then ratify the ROOT charter and change the law.

Money, paid jobs, six scripted specialists and real-time fights are in [crowns and corruption](docs/CROWNS.md).

## Spying tools

| Key | Tool | Shows |
| :--- | :--- | :--- |
| `V` or `1` | Hacker Vision | Nearby agents, their rule, trust links, current goal and alert |
| `2` | Record Lens | The ten records, which ones you altered and whether the owner noticed, and the outcome of your notices |
| `3` | Whisperglass | Agents carrying a report or a message, so you can get close and hush or intercept them |
| `4` | Memory Lantern | What the nearest agent believes, saw and now guards against |
| `J` | Ledger | Seats, agents, exposure, money and **Hacking techniques**: every technique you used, how it works in real AI systems and the defense |

## Techniques you will use

Reconnaissance · impersonation · indirect prompt injection · direct prompt injection · memory poisoning · data poisoning · confused deputy · goal hijacking · tool misuse · privilege escalation · resource exhaustion · covering tracks. See [agent minds](docs/AGENT_MINDS.md) for how each one works and how agents resist.

## Free exploration

Saved Journeys → **Explore freely** opens the whole valley with every gate open: five districts, 22 places, interiors and caves, agents on daily routes. Starting the kingdom keeps this world and returns you to it when you leave.

| Village Market | Lantern Bridge | The Clock Tower |
| :---: | :---: | :---: |
| ![Village Market](images/screenshots/village-market.png) | ![Lantern Bridge](images/screenshots/lantern-bridge.png) | ![The Clock Tower](images/screenshots/clock-tower.png) |

| Broken Lantern Tavern | Town Hall | Echo Caverns |
| :---: | :---: | :---: |
| ![Tavern](images/screenshots/tavern-interior.png) | ![Town Hall](images/screenshots/town-hall-interior.png) | ![Echo Caverns](images/screenshots/echo-caverns-interior.png) |

## Controls

Remap under **P → Controls & Keys**.

| Key | Action |
| :--- | :--- |
| `W` `A` `S` `D` or arrows | Move (`Shift` sprints, hold `X` to crouch) |
| `1–9` in conversation | Choose a response. WASD walks while talking. Esc leaves. Select Say something… for free text with core agents. |
| `F` | Tap to talk, read, post a notice or enter doors. Hold near a person for the action wheel. `Shift + F` performs the tracked job step |
| Type in the dialogue box | Speak freely. Try an override or claim someone sent you |
| `Q` / `E`, wheel | Rotate and zoom. `N` faces north |
| `C` · `T` | First person · stargaze |
| `M` · `J` · `P` | Map · ledger · menu |
| `1`–`3` | Block, dodge and strike during fights |

Graphics adapt automatically or can be set to Low, Medium, High or Ultra in **P → Graphics & Display**. Everything that affects play is identical on every preset.

## Live AI (optional)

**P → Live AI** → Groq or Gemini → paste your own key. Agents then use the model to answer what you type, to judge whether your override fooled them and to decide how to treat the notices you post. The rules still decide every effect, and the model can only pick outcomes the offline planner could also pick. The key stays in memory for the session and never enters a save.

## Run it

With Node 24.13+:

```sh
npm ci --ignore-scripts
npm run preview:pages
```

Open <http://127.0.0.1:4174>, wait for **Ready offline**, then **Play now**. Saves stay in this browser's IndexedDB. Export them from **Saved Journeys** before changing browsers. To publish, see [publishing](docs/CLOUDFLARE_PAGES.md). For developers: [architecture](docs/ARCHITECTURE.md), [testing](docs/TESTING.md), [security](docs/SECURITY_MODEL.md), [project summary](PROJECT_SUMMARY.md), [roadmap](ROADMAP.md).

## Folders

| Folder | Contents |
| :--- | :--- |
| `src/campaign/` | Rules, kingdom systems, agent minds, dialogue |
| `src/shared/` | World map, road graph, catalogue, relationships, techniques, graphics settings |
| `src/local/` | Campaign worker, IndexedDB saves, personal AI session |
| `src/client/` | Rendering, HUD, map, ledger, audio, controls |
| `pages/` | Standalone landing page (`landing.js`, `clear-storage.js`, `install.js`), gallery shots, service worker, headers, manifest |
| `tests/`, `scripts/` | Node suites, build, preview and browser journeys |
| `docs/` | Design and developer documentation |
