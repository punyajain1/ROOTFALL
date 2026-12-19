# ROOTFALL repository utilization

Audit of the single-player workspace on Node 24.13.0. The original clean build passed 32 tests. **None of the eleven named projects had a verified executable integration at baseline.** Two packages now execute in separate environments. One upstream skill was applied manually to the browser suite. All other recommendations below have explicit boundaries.

## How to verify

- Compared the manifest, lockfile, installed dependency tree, TypeScript imports, browser module allowlist, tests, project skill folders and available MCP configuration against [the historical survey](docs/survey.md) and the supplied project links. The survey recorded candidates. Its HTTP status and license labels prove no execution.
- No game skill installation or Blender MCP registration surfaced in the inspected project or active Codex tools. Neither Blender nor its bridge was found on PATH or in the standard Mac application location checked for Blender. This is a workspace and active-tool audit. Separate machines, private development histories and other profiles remain unknown.
- Reproduce from the project root with Chrome installed and loopback allowed. Use a development install for the test suite.

```sh
npm ci --ignore-scripts
npm ls --depth=0
npm ls --omit=dev inkjs recast-navigation
npm run check
npm run playtest
```

The production dependency query returns only InkJS of those two packages. The clean install added 121 packages and npm reported zero known vulnerabilities at install time. The new direct packages are pinned. No install scripts ran. The check invokes TypeScript, Biome and every root test suite. The browser runner launches an isolated offline server with an in-memory database on port 4198 and closes it in a finally block.

## Eleven requested projects

| Upstream and status | Evidence and contribution | Compatibility and decision |
|---|---|---|
| [Awesome Gamedev Agent Skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) · reference → development workflow | Read and applied [web-game-playtest](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/web-engines/web-game-playtest/SKILL.md) to [play.ts](play.ts). Added touch taps, short-screen captures, choice replay checks, console and HTTP failure checks and repeated crossings. Chrome exercised these changes. | Used the skill's existing-driver option with Playwright Core. No global installation, external runner or skill scripts. SHA-256 of the guidance read was `342722fa287f2c35718cea076d2045a373ca95e183483ebd9e992532cb4a4c4b`. |
| [Claude Code Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) · reference only | [Brief](docs/BRIEF.md) and survey. No role, hook or workflow ran. | A complete studio orchestration layer would duplicate project instructions and the existing check and playtest commands. Revisit individual review checklists when a gap appears. |
| [OpenGame](https://github.com/nexu-io/opengame) · reference only | Brief and survey. No editor command or generated project. | The Unity and Unreal workflows have no matching project here. ROOTFALL runs native browser modules and Three.js. |
| [OhMyGame](https://github.com/WhiteTowerAI/ohmygame) · reference only | Brief and survey. No studio, provider connection or exported asset. | A separate generation workspace needs an asset review and import path. Current art is generated locally in [art.ts](art.ts), [estates.ts](estates.ts) and [chunks.ts](chunks.ts). |
| [Game-Anything](https://github.com/HKUDS/Game-Anything) · unused | Supplied recommendation only. No initializer, scene pack or generated lessons. | Its learning-game creation workflow overlaps [trials.ts](trials.ts) and [modes.ts](modes.ts). Generated content would still need server rule validation. |
| [Blender MCP](https://github.com/ahujasid/mcp-for-blender) · reference only | Brief and survey. The upstream was renamed mcp-for-blender. No add-on, MCP handshake, scene export or Blender asset in the game. | Defer until there is a specific modeled prop and a reviewed export pipeline. Keep desktop authoring control separate from player-facing MCP. |
| [Super Terrain](https://github.com/vibe-stack/super-terrain) · unused | No editor, terrain data or worker integration. [geography.ts](geography.ts) and [chunks.ts](chunks.ts) implement the world locally. | The editor targets React Three Fiber and WebGPU. The current WebGL scene uses a flat authoritative collision surface. Reconsider only with a matching height and collision import format. |
| [Triplex](https://github.com/pmndrs/triplex) · unused | No workspace or editor configuration. [game.ts](game.ts) creates a Three.js scene directly. | A React Three Fiber editing workflow would require converting the procedural scene. No existing component tree to edit. |
| [AI Town](https://github.com/a16z-infra/ai-town) · design reference only | [AI systems](docs/AI_SYSTEMS.md) cites simulation separation. [routines.ts](routines.ts), [simulation.ts](simulation.ts), [agents.ts](agents.ts) and [knowledge.ts](knowledge.ts) are local implementations. Tests exercise local behavior only. | No Convex deployment or AI Town source. Active-session simulation and bounded local memory work offline without a second world service or recurring inference. |
| [InkJS](https://github.com/y-lohse/inkjs) · unused → installed runtime, MIT, 2.4.0 | [bell.ts](bell.ts) compiles original Ink and runs a fresh story per interaction. [server.ts](server.ts) validates the action and [game.ts](game.ts) renders Ink choices. [bell.test.ts](bell.test.ts), [server.test.ts](server.test.ts) and [play.ts](play.ts) cover it. | Server-only. The saved choice is replayed, with no user script compilation. Choices grant no access. Keep branch order stable or migrate saves before reordering. The main campaign still uses [content.ts](content.ts). |
| [Recast Navigation JS](https://github.com/isaac-mason/recast-navigation-js) · considered → installed development tool, MIT, 0.44.0 | [navigation.test.ts](navigation.test.ts) runs Recast WASM and Detour path queries against two generated meshes. Both gate states, all ten exterior sites, village, vault and a river sample passed. | [recast.d.ts](recast.d.ts) resolves upstream extensionless declaration exports under NodeNext. The collision grid remains authoritative. No WASM payload in the browser. Revisit runtime routing for multi-level roads. |

Projects marked reference only or unused contribute no verified executable functionality and received no integration test. Compatibility decisions are based on upstream scope and local architecture, with no claim that excluded projects failed to run.

## What changed in play

**Story and autonomy.** Speak with Elowen after she reads the decree and choose **The drowned bell**. Compare the ledger or send a runner. The next active 45-second simulation tick lets Bram respond once. The two witnesses remember the decision in dialogue and their read-only MCP ledger field. Other actors can hear ordinary rumors. No background model call is scheduled. [world.ts](world.ts) supplies save defaults and [simulation.ts](simulation.ts) repairs absent or invalid choices. Tests cover both endings of this scene, repeated decisions, distance, invalid input, save round-trip, slot and cookie isolation, and actual SDK resource reads for both witnesses and an unrelated archivist.

**World and rendering.** Recast builds triangles from one-unit samples of [world.ts](world.ts) and erodes walkable space for clearance. The test checks the returned endpoint to catch partial paths. This checks connectivity on a sampled map. [geography.test.ts](geography.test.ts) and the server still validate movement. Local Three.js shaders soften foreground occlusion and animate pixel currents in world coordinates across seams. A shared clock replaces per-frame river scene searches. No external artwork was imported.

**Browser evidence.** [verify.ts](verify.ts) passes only the offline provider, port and temporary save to the server. [play.ts](play.ts) taps through startup at 390×844 and 844×390, checks the tale at 1024×600 and runs the desktop journey at 1280×800. The first pass caught a blocked inline icon. A same-origin lantern SVG fixed it without weakening CSP. The test uses real input for the opening, interactions and reset. Later road travel also uses authenticated movement requests and reloads. This is a mixed UI and API journey. Aborted requests are excluded from the failed-request check.

Local captures include `portrait.png`, `landscape.png`, `bridge.png`, `bell.png`, `village.png` and `region1.png`. PNGs are ignored and regenerated. Four returns to the tavern each reported 5 geometries and 16 textures after 25 outdoor chunks were released. These are renderer object counts. They do not measure GPU bytes, long-session leaks, physical phone performance or full touch-only playability.

## Other recommendations from the briefs

The [survey](docs/survey.md) links the remaining candidates. Grouped entries share the stated status and evidence.

| Project | Status, files and evidence |
|---|---|
| [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) | Installed 1.32.3. [quest.ts](quest.ts) uses a linked in-memory client/server and calls registered tools. [mcp_services.ts](mcp_services.ts) supplies resources and prompts. [inspect.ts](inspect.ts) starts a disposable stdio fixture. [test.ts](test.ts), [lab.test.ts](lab.test.ts) and the bell tests exercise these paths. |
| [MCP Inspector](https://github.com/modelcontextprotocol/inspector) | Historical external CLI use recorded in [credits](docs/REPOSITORY_CREDITS.md). A temporary CLI link exists outside the project. No invocation in this audit. SDK stdio tests are separate. |
| [A2A JS](https://github.com/a2aproject/a2a-js) | Installed 1.3.0. [diplomacy.ts](diplomacy.ts) uses SDK tasks and agent cards. [knowledge.test.ts](knowledge.test.ts) tests in-process route permissions. No remote agent test. |
| Ollama and Langfuse | Optional protocol adapters in [gateway.ts](gateway.ts) and [telemetry.ts](telemetry.ts). [gateway.test.ts](gateway.test.ts) and [lab.test.ts](lab.test.ts) exercise mocks or offline guards. Neither external service was verified live. |
| LiveKit | Placeholder provider name in [voice.ts](voice.ts). No SDK or room connection. Browser speech is separate. |
| [Ink](https://github.com/inkle/ink) | Language used through InkJS. No separate .NET compiler or runtime required. |
| [Atlas](https://github.com/Lreddell/atlas) | Unused. Its React and Electron voxel game is separate from the original SVG map in [atlas.ts](atlas.ts). |
| React Three Fiber, Drei, React Postprocessing | Survey references only. Direct Three.js and [post.ts](post.ts) already render the scene and bloom. |
| React Three Rapier and ecctrl | Survey references only. [world.ts](world.ts) shares movement with the server. No React physics or character controller. |
| Colyseus | Survey only. Multiplayer rooms are outside the single-player design. |
| TRELLIS | Survey only. No model generation pipeline or externally generated meshes. |
| Mastra and Vercel AI SDK | Survey only. Existing provider gateway, quotas and offline fallback cover current generation needs. |
| Mem0 and pgvector | Survey only. Bounded session recall and SQLite saves avoid a second memory store or database. |
| Promptfoo, garak and PyRIT | Survey only. No external evaluation runs. Local synthetic fixtures in [sandbox_lab.ts](sandbox_lab.ts) and [lab.test.ts](lab.test.ts) cover the current teaching scenarios. |
| NeMo Guardrails and Open Policy Agent | Survey only. No policy service. [quest.ts](quest.ts) and [server.ts](server.ts) enforce permissions and validation locally. |

## Remaining checks

Profile longer traversals on hardware, capture actual GPU memory where available, and compare route clearance again when elevations are introduced. Test a second Ink episode with versioned choice IDs before expanding the save format. Live provider, remote telemetry and desktop asset authoring remain separate verification tasks.

## Verification record

The final run passed strict TypeScript, Biome across 51 files and 36 of 36 Node tests with zero skips. Chrome completed the offline story, save reload and restart. The chapter II–XII segment took 48.614 seconds including scripted travel. For a repeatable check, run the commands above and inspect the regenerated screenshots.
