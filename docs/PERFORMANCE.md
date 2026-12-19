# Performance

ROOTFALL is tuned for ordinary laptops (such as MacBook Air devices) using plain Three.js, instanced voxel geometry, and bounded server work.

## Key strategies

- **Instanced voxel geometry** — `art.ts` and `regions.ts` batch static blocks into `InstancedMesh` instances per material/assembly rather than creating thousands of draw calls.
- **Resident character rigs** — `costume()` swaps instance colors and accessory buffers on the two reusable NPC rigs without allocating new GPU buffers per region transition.
- **On-demand region scenes** — Only the active destination (`regionScene`) is mounted in the Three.js scene. Switching regions disposes previous region geometry, materials, and instanced meshes.
- **Zero-LLM simulation ticks** — NPC schedules, pathfinding (`routines.ts` with cached BFS paths), and social rumor propagation (`simulation.ts`) never call language models.
- **Reduced DOM writes** — HUD labels (`#quest`, `aside small`, `#mark`, `#prompt`) update only when their text changes rather than every animation frame.
- **Dynamic background and fog sync** — `scene.background` follows `scene.fog.color` with zero extra passes.
- **Lazy SQLite writes** — `server.ts` writes `saves` only when state changes (new session, mutation op, or a new 45-second tick), avoiding disk churn on idle polls.
- **Configurable graphics quality** — Settings (`P → Settings`) offer Low (`0.5×`), Medium (`0.75×`), and High (`1.0×`) resolution scaling and persist locally. Shadow mapping is automatically disabled on Low quality.
- **Non-blocking inference** — Dialogue requests stream over NDJSON asynchronously and can be cancelled with `Esc` without stalling rendering or input.

## Measured baseline (2026-12-19)

- **Headless Chrome (`verify.ts`, SwiftShader software WebGL2, 1280×800, Medium 0.75× with 16×16 pixel textures + `UnrealBloomPass`)**:
  - Village `requestAnimationFrame` over 30 intervals: **60 fps**.
  - Full Chapter II–XII campaign browser journey (including Guardrail Lab, Scroll Inspector, travel, region scene builds, screenshots, and waits): **~30 s**.
- **Automated unit + integration suite (`node --test`)**:
  - 29 tests in **~0.75 s**.

Note: Headless SwiftShader timing is an automated sanity check, not a GPU benchmark across every browser or display resolution.

## Fractured Kingdom pass
At 1280×800 the Chrome village rAF sample measured 60 over 30 intervals. The revised chapter II–XII script ran in 45.471 s including simulated walk batches, door reloads, the extra waygate return, screenshots and explicit waits. The final 32-test Node run took about 0.76 s excluding lint and compilation. The active cell window stayed at 25 outdoors and zero indoors. This checks object residency and disposal paths. Actual GPU memory and long-run frame stalls still need profiling.

## ROOTFALL v2 Adaptive Graphics & Open World
- `rf_graphics.ts` implements `Auto` (starting at `Medium`) plus manual `Low` (`0.5×`, no shadows/bloom), `Medium` (`0.75×`, 1024px shadows, subtle bloom), `High` (`1×`, 2048px shadows, crisp bloom), and `Ultra` (`1×`, 2048px shadows, rich bloom, denser particles/foliage). Presets switch live without rebuilding the world.
- Auto excludes menus, pauses, hidden tabs, and initial 2.5s warmup, isolates chunk-load travel stalls, steps down after 2×5s windows `>33ms` p95, steps up after 30s `<22ms` p95, and enforces a 10s cooldown.
- Open-world terrain chunks stream in a `5×5` window (`12×12` units/chunk) with nearest-first 2/frame queue and explicit GPU disposal, reusing shared voxel/ground textures, `estates.ts` instanced exteriors, and on-demand `regions.ts` theater-set interiors (released cleanly on exit).
- Measured in headless Chrome (`node rf_playtest.ts`, SwiftShader software WebGL2, 1280×800): **60 fps rAF** at Roadside Camp (60–61 fps across runs), **25 steady resident chunks** outdoors and **400 disposed chunks** across fast-travel hops, interiors, and caves.
- Still unverified: 20-minute Auto frame-time benchmarks on physical integrated, Apple Silicon, and dedicated-GPU laptops, and OS/GPU byte-level memory profiling across repeated loops.
