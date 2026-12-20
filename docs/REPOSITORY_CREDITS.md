# ROOTFALL / REPOSITORY_CREDITS

See [survey](survey.md) for GitHub metadata checked 19 December 2026. This is a candidate screen, not a source audit. NOASSERTION requires manual license review before reuse. No third-party game assets. Inspiration from [AI Town](https://github.com/a16z-infra/ai-town) and its separation of engine and agent work. Direct Three.js avoids a React runtime for one scene. Grid collision avoids rigid-body overhead. No multiplayer service needed yet.

Runtime uses Three.js (MIT), @modelcontextprotocol/sdk (MIT package), Zod (MIT), OpenTelemetry JS (Apache-2.0) and Node built-ins. Development uses TypeScript, type declarations, Biome and Playwright Core. See package-lock.json for exact dependency metadata and installed packages for applicable notices. Retain notices for distribution. Initial npm install audit reported zero vulnerabilities in the game tree.

MCP Inspector CLI 0.19.0 was used separately for tools/list with node inspect.ts. That release is unsupported. Do not ship it. Upgrade Node before using current Inspector 2.20.0, whose engines exclude local Node 24.13.

The expansion adds [A2A JS](https://github.com/a2aproject/a2a-js) 1.3.0 under Apache-2.0 for local delegation. [OWASP GenAI risks](https://genai.owasp.org/llm-top-10/) informed the original lesson themes. See PROVIDERS.md for compatible inference interfaces. All new scene geometry, pixel icon grids and map paths are procedural or hand authored. No external art, hosted voice SDKs, downloaded models, vector extensions or third-party game scripts are required.

The Fractured Kingdom uses an original deterministic grid and Three.js disposal paths. [Recast Navigation JS](https://github.com/isaac-mason/recast-navigation-js) 0.44.0 (MIT) now runs in navigation.test.ts as a development check. The outdoor collision plane and fixed entry points did not need a second navigation runtime. No external artwork or unreviewed skill installations are included. Reference images guided lighting, scale and interface placement.

[InkJS](https://github.com/y-lohse/inkjs) 2.4.0 runs the optional Ink scene on the server. Retain its MIT license from node_modules/inkjs/LICENSE.md and applicable Recast notices when redistributing those packages. The [Awesome Gamedev web-game-playtest skill](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/web-engines/web-game-playtest/SKILL.md) informed browser checks through manual review. See [repository utilization](../REPOSITORY_UTILIZATION.md) for scope and evidence.

## Camera and rendering update

- Three.js 0.187.0 (MIT) supplies SMAAPass, FXAAShader, RoundedBoxGeometry, MathUtils damping, instancing and shader compilation. The browser imports only the named add-ons served by `src/server/server.ts`.
- [N8AO](https://github.com/N8python/n8ao) 2.1.2 (CC0-1.0) supplies the scene and ambient occlusion pass in `src/legacy/post.ts`. The local declaration in `src/client/n8ao.d.ts` covers the subset used here. Recheck the camera reconfiguration methods on upgrades.
- [postprocessing](https://github.com/pmndrs/postprocessing) 6.39.6 (Zlib) supplies the Pass import required by the N8AO distribution. It supports the installed Three.js version. Keep the original notice in `node_modules/postprocessing/LICENSE.md` when shipping the dependency. The active composer is the existing Three.js composer.
- Worker scheduling and the frame sampler use browser APIs. No physics engine, BVH, mesh decoder or duplicate camera utility is needed for these instanced procedural meshes and existing collision rules.

## Pages tooling

The release build uses esbuild (MIT), Wrangler (MIT OR Apache-2.0), Miniflare (MIT) for local runtime tests, and @cloudflare/workers-types for type checking. See package-lock.json for pinned packages. The generated public site includes licenses.txt for bundled runtime dependencies.
