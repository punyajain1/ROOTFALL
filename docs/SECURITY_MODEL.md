# Security model

ROOTFALL teaches attacks on AI agents. The attacks are fiction inside the game. The game itself stays strict.

## Trust boundaries

- **Player device.** Saves live in IndexedDB on the player's device. The player can edit them, so they establish no online privilege. Imports are capped at 8 MB, parsed without prototype keys and validated field by field. Invalid backups change nothing.
- **Rules.** Every operation passes the Zod request schema in `src/campaign/requests.ts`, then proximity, floor, facing where needed, revision (`expectedRev`), funds and stage checks in `src/campaign/rules.ts` and the kingdom modules.
- **Untrusted text.** Typed talk (240 characters), notices (160 characters, control characters removed), rumors and model replies are data. Notices are parsed locally for a place, names and cues. Rendering uses `textContent`.
- **Models.** Optional. The player pastes their own Groq or Gemini key. The worker keeps it in memory, sends it only to that provider over HTTPS with `credentials: "omit"`, `redirect: "error"` and no referrer, and forgets it on disconnect or reload. Each session has a 1–100 request cap shared by talk and notice decisions. Replies must match a strict JSON shape. A reply containing the key is discarded. A model can choose only outcomes the offline planner could also choose.
- **Page.** `pages/_headers` sets a CSP with `script-src 'self'`, `connect-src` limited to the page and the two provider origins, `frame-ancestors 'none'`, `nosniff` and `no-referrer`.

## What the game never does

No real targets, no shell or network tools in challenges, no telemetry, no shared AI endpoint and no accounts. Page scripts, extensions and debugging tools can still see a key while it is in use, so players should use a restricted key.
