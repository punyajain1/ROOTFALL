# Local trust boundaries

Run only on loopback with one process and one tab. Same-origin JSON requests, host checks, an opaque HttpOnly SameSite cookie, a fixed asset list and per-session write exclusion guard the trusted Node service. The campaign and arena answers are visible educational fixtures. They grant no real privilege. Synthetic flags are generated after the first vault opens. Saves contain plaintext history. Do not enter real secrets.

Every state-changing fictional ability uses a server allowlist, actor derived from proximity, a strict empty MCP input schema and stage or inventory checks. The server alone records evidence, authority and rewards. The Creator saves inert cards locally. The A2A handler authenticates fictional identities in process and admits specific message routes. There is no generic network or command capability. Only optional Aldric model requests may propose a zero-argument public index read. Provider configuration stays in the server environment. Never place secrets in model names. Stream parsing selects visible answer text and discards reasoning fields. The browser renders untrusted text via textContent. Dialogue may still be incorrect or misleading.

Limits include 500 saves, 1,800 API requests per minute, 90 tool or talk requests per minute per session, four benchmark runs per minute globally, up to 20 movement increments per request and 240 characters per question. The gateway separately reserves provider budgets in SQLite. See PROVIDERS.md. Local counters cannot enforce an upstream bill. Only trusted operators may set BASE_URL. Remote model and browser voice features have external data implications.

Before any public hosting add HTTPS, identity recovery, expiry, restrictive CSP without unsafe-inline, concurrent tab handling, migrations, sustained load tests and movement speed enforcement. The local trial authoring mode and Inspector fixture must remain disconnected from production. No externally exposed MCP or A2A transports are needed.

## ROOTFALL v2 Isolation & Authority Boundaries
- `/api/v2` enforces strict same-origin, Host, Content-Type, cookie, body size (8 KiB), rate limit, per-session busy lock, and optimistic `expectedRev` revision checks (`409` on stale state).
- Server-only modules (`rf_store.ts`, `rf_ink_v2.ts`, `rf_agents_v2.ts`, `rf_engine.ts`, `rf_api_v2.ts`) are strictly excluded from the browser module allowlist in `server.ts` and verified unreachable by HTTP in `rf_server.test.ts`.
- SQLite `saves_v2` is completely isolated from legacy `saves` (verified byte-for-byte in `rf_campaign.test.ts` and `rf_playtest.ts`). Only `saves_v2` participates in Continue, rewind, reset, and slot selection; the shared `inference` provider budget table persists independently of campaign resets.
- `playerTheory`, rumors, board links, repeated conversations, random seeds, and model output can never grant permissions, satisfy proof rules, or select an origin.
