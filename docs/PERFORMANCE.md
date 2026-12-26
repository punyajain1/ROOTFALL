# Performance

ROOTFALL is tuned for ordinary laptops (such as MacBook Air devices) using plain Three.js, instanced voxel geometry, and bounded work in the local campaign worker.

## Key strategies

- Instanced voxel geometry and shared materials. Only the current interior is mounted. Leaving a floor disposes its geometry, materials and instances.
- A 5×5 window of 12-unit chunks streams around the camera. A terrain worker prepares a 7×7 window. Out-of-range chunks release their GPU resources.
- Agent minds run in the campaign worker at a few hertz with zero model calls. Routing uses a road graph of 559 nodes built once (under 30 ms) and A* per goal change (about 0.3 ms for the longest route). 240 simulated seconds for 18 agents take about 30 ms in Node.
- The renderer extrapolates agent positions along their saved path between worker ticks, so agents walk smoothly without extra messages.
- HUD text updates only when it changes. Optional model requests are asynchronous and never block input or rendering.

## Bundle

Gzipped JavaScript (`gzip -c dist/rootfall/*.js | wc -c`, 2026-12-26):
- Game bundles: **546,210 bytes** (`game.js` 380,424 + `campaign.js` 160,755 + `terrain.js` 5,031).
- All JS in `dist/rootfall/` (including `landing.js`, `clear-storage.js`, `install.js`, `sw.js`): **551,531 bytes**.
- Historical baseline: 634,155 bytes before the kingdom-only cleanup; 540,065 bytes immediately after it.

## Adaptive graphics and streaming
The camera modes share the same rendering tiers. `rf_game.ts` caps the drawing buffer at about 3.8 megapixels, even on high-DPI displays. The CSS overlay stays at browser resolution.

| Tier | Target scale | Scene effects |
| --- | --- | --- |
| Low | 0.8× | Direct antialiased canvas, shadows and bloom disabled |
| Medium | 1× | 1024 px shadow map, bloom, FXAA |
| High | 1.1–1.25× | 2048 px shadows, bloom, SMAA, half-resolution N8AO |
| Ultra | 1.1–1.5× | Higher AO sample count and up to four MSAA samples on the scene color/depth target, SMAA, bloom |

- Auto excludes menus, pauses, hidden tabs, and initial 2.5s warmup, isolates chunk-load travel stalls, steps down after 2×5s windows `>33ms` p95, steps up after 30s `<22ms` p95, and enforces a 10s cooldown.
- The 5×5 window covers 12×12-unit chunks. One worker prepares terrain in a 7×7 window with a single pending request. Only data outside the active set is retained for prefetch. New seeds, floor exits and quality changes invalidate pending results by generation. Foliage density takes effect as new chunks mount. The same generator runs synchronously on cache misses or without workers.
- During travel one new chunk mounts per frame. Initial loads and distant jumps can still build synchronously. Where `requestIdleCallback` is available one upcoming landmark chunk can be staged off scene and have its materials prepared with `compileAsync`. Out-of-range objects release their per-instance GPU resources. Two shared box geometries and shared terrain textures persist. The nearest two exterior lamps use a fixed light pool.
- `node scripts/test-world.ts` checks chunk residency and release, presets and cameras. It does not measure GPU time.
- Still unverified: 20-minute Auto frame-time benchmarks on physical integrated, Apple Silicon, and dedicated-GPU laptops, and OS/GPU byte-level memory profiling across repeated loops.
