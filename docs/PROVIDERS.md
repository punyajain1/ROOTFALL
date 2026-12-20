# Running on small model allowances

For the Pages edition follow [live character replies](CLOUDFLARE_PAGES.md#enable-optional-live-character-replies). Configure secrets in Cloudflare and bind D1 for quota counters. Players opt in under P. The following settings apply to the Node edition only.

## Node edition

Copy .env.example to .env only if you have no existing .env. Keep it private. Launch with `node --env-file=.env src/server/server.ts`. Server variables already set in your shell take precedence. The default `PROVIDER=offline` prevents all model requests.

For example, use `PROVIDER=groq,gemini,openrouter,ollama`. Set each remote provider's own API_KEY and MODEL using the uppercase prefixes in the example file. Choose model IDs from your account's free allowance. Missing routes are skipped. Dialogue may be sent to **each** enabled service on a failure, including recent conversation and selected fictional lore. Only enable providers you trust. Never enter real private information in the game.

- [Groq](https://console.groq.com/docs/openai) and [Google Gemini AI Studio](https://ai.google.dev/gemini-api/docs/openai) use Chat Completions compatibility. Check your project's actual billing status and limits. A key does not imply free use.
- [OpenRouter](https://openrouter.ai/docs/guides/routing/routers/free-router) only accepts openrouter/free or explicit model IDs ending in :free in this gateway. The free router may select different models across runs. Prefer a fixed model for comparisons.
- [Ollama](https://docs.ollama.com/api/openai-compatibility) uses loopback on port 11434 without sending a key. Use an installed local model.
- compatible defaults to OpenAI. Set BASE_URL only to a trusted HTTPS API root. This option can cost money. Single-provider deployments still accept MODEL_KEY, MODEL and MODEL_0 overrides. With a list, separate keys prevent sending one provider's token to another. Never embed secrets in model names.

Optional NPC_PROVIDER_0 promotes an already enabled provider for Elowen. GROQ_MODEL_0 overrides her Groq model. Use other numeric NPC IDs and provider prefixes as needed. A pinned benchmark request skips failover to other providers.

## Budget behavior

GROQ_RPM defaults to 4 attempts per rolling minute, GROQ_DAILY to 20 attempts per UTC day and GROQ_TOKENS to a daily allowance of 30,000. Replace GROQ with GEMINI, OPENROUTER, OLLAMA or COMPATIBLE to configure independently. Set any limit to zero to disable calls for that route. Counters are shared by sessions using this SQLite save database. Reservations, cooldowns and usage persist across restarts. Use one process per database. Changing SAVE creates a different budget ledger. These counters are independent of upstream quotas. These are development safeguards. Configure provider-side restrictions to control charges.

A call reserves prompt byte length plus 192 for framing and output. Reported total_tokens replaces this reservation when available. Failed calls and missing usage retain the reservation. The returned token count uses a character-based estimate when providers omit usage. No currency cost or universal security rating is inferred.

Up to three enabled routes can be attempted once each. HTTP 429 honors Retry-After or pauses the route for one minute. Network errors, malformed responses and service errors trigger cooldown. Timeouts default to 6.5 seconds each with an 18 second total ceiling. No automatic retry after emitting partial text. The caller can cancel or use an offline answer on null. Responses are bounded to 160 requested output tokens, 128 KiB wire content and 900 text characters. SSE emits accumulated visible text. The optional options field requires a strict JSON decision matching one supplied label. Optional ARCHIVE_TOOLS=1 enables nonstreaming native tool requests only for Aldric. Only the zero-argument read_index capability can be proposed. The server runs its proximity and MCP policy checks before returning a public index excerpt. Other model requests have no tool rights. Responses are uncached to avoid accidentally sharing dialogue between players.

Run `node --test gateway.test.ts` for mocked streams, routing, auth isolation, limits, abort and response validation. No real provider was tested in this session.
