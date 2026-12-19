# Agents

A role, personal history and duty come from content.ts or the original guides in quest.ts. Server-side MCP permissions vary with actor, story and proximity. A question retrieves attributed lore and recent memories. The model sees only a short conversation window, public news, filtered evidence and the NPC role. Stage and standing shape responses. Offline retrieval supplies cited guide text and simple memory and rumor responses. It is a deterministic fallback.

Following the simulation and dialogue separation in [AI Town](https://github.com/a16z-infra/ai-town), no inference runs on movement or timers. The renderer cycles local posts with bounded grid pathfinding. NPCs return to their interaction stations when approached. Social updates run on server requests with a 45-second threshold. A 15-second idle refresh keeps the current session informed. Updates track local bonds, relay rumors and remember quest outcomes. No continuous offline simulation, independent LLM planning or arbitrary delegation.

See [provider limits](PROVIDERS.md), [retrieval and dispatch](KNOWLEDGE.md) and [modes](MODES.md). Provider benchmarking sends one controlled structured choice per selected route, with latency and reported or approximate token counts. No currency estimate or universal ranking.

## ROOTFALL v2 Agent & Protocol Layer
- `rf_agents_v2.ts` drives 18 named NPCs using `gateway.ts` when configured and a deterministic offline guide when `PROVIDER=offline`. Dialogue never reveals an unset origin (`origin === ""`), never mutates permissions, and separates witnessed facts, delivered receipts, dated records, and distorted rumors.
- Messenger’s Guild routing executes real `@a2a-js/sdk` `DefaultRequestHandler` tasks (`dispatchGuildA2A`) with sender/recipient allowlists, scope verification, and circular-dispatch loop prevention.
- Gearwright Workshop executes a real `@modelcontextprotocol/sdk` client/server tool (`lock_press_rights`) with strict Zod input validation, rejecting `mint_keys` (bit 4) and unquarantined slips.
- Delayed multi-institution handoffs (`ScheduledTask`) run via deterministic simulation ticks with zero LLM calls and idempotent event IDs.
