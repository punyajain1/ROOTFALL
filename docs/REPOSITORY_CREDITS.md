# Credits and dependencies

All scenery, characters, icons, map art and audio are procedural or hand-authored for ROOTFALL. No third-party game assets.

## Shipped in the browser

| Package | License | Use |
| --- | --- | --- |
| [Three.js](https://threejs.org) 0.187 | MIT | Rendering, SMAA, FXAA, composer passes |
| [N8AO](https://github.com/N8python/n8ao) 2.1.2 | CC0-1.0 | Ambient occlusion on High and Ultra (`src/client/post.ts`) |
| [postprocessing](https://github.com/pmndrs/postprocessing) 6.39.6 | Zlib | Pass base class required by N8AO |
| [Zod](https://zod.dev) 4 | MIT | Request validation in the campaign worker |

`dist/rootfall/licenses.txt` carries their notices.

## Development only

TypeScript, Biome, esbuild (MIT) for bundling, Playwright Core (Apache-2.0) for browser journeys, and type declarations. See `package-lock.json` for exact versions. Install with `npm ci --ignore-scripts`.

## Inspiration

[AI Town](https://github.com/a16z-infra/ai-town) for separating the world simulation from agent reasoning. [OWASP GenAI risks](https://genai.owasp.org/llm-top-10/) for the technique themes taught in the ledger. Reference images in `ROOTFALL_UI_REFERENCE/` guided lighting, scale and HUD placement.

## Removed in the kingdom-only release

InkJS, the MCP and A2A SDKs, OpenTelemetry, Recast Navigation, Wrangler and Miniflare. They served the retired campaigns, the Node edition or the shared chat Function.
