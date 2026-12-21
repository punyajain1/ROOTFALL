# ROOTFALL on Cloudflare Pages

The web release has a landing page at `/` and a playable game at `/play`. Use a dedicated HTTPS origin. Start without any bindings, accounts for players, database, or AI credentials. Visitors can play the whole campaign with authored dialogue. Optional online chat is the only route served by a Pages Function.

## Build and preview

From the project root, with Node 24.13 or later and npm installed, run

```sh
npm ci --ignore-scripts
npm run check
npm run test:chat
npm run preview:pages
```

The chat test uses local D1 and simulated provider responses. It needs no API keys.

Open [the landing page](http://127.0.0.1:4174). Wait for “Ready offline”, click Play now, then start a journey. The preview runs Wrangler locally from `dist` without provider credentials. In a second terminal, run `npm run test:pages` with Chrome installed. Stop the preview with Ctrl+C.

Run `npm run build:pages` alone for a fresh package. It writes three deployable components.

| Path | Purpose |
| --- | --- |
| `dist/rootfall/` | Public site, game, installation manifest, service worker, static headers and routing |
| `dist/functions/api/chat.js` | Bundled Pages Function, served at `POST /api/chat` |
| `dist/budget.sql` | Optional D1 schema for AI usage counters |

Only `rootfall/` is the public asset directory. Never upload the repository, the entire dist directory, a local database or an environment file as static assets.

## Pick a release archive

- Upload `ROOTFALL-Static.zip` through Pages dashboard Direct Upload for authored dialogue only. This archive puts the static site at its root. No Worker or D1 setup is required.
- Extract `ROOTFALL-Pages.zip` for Wrangler with optional live AI. Keep the sibling folders together. Only the inner `rootfall` folder is public.

Both archives are release snapshots. After source changes rebuild and deploy from the new build output.

## Publish with Wrangler

Use a Cloudflare Pages Direct Upload project. The following commands publish externally. Run them from the repository root when ready, after the build. Substitute an available project name for `rootfall`. Skip project creation for an existing Direct Upload project.

```sh
cd dist
../node_modules/.bin/wrangler login
../node_modules/.bin/wrangler pages project create rootfall --production-branch main
../node_modules/.bin/wrangler pages deploy rootfall --project-name rootfall --branch main
```

If using the packaged ZIP instead, extract it, open the folder containing `rootfall/` and `functions/`, and use `npx wrangler@4.176.0` in place of `../node_modules/.bin/wrangler`. The first argument after `deploy` is the folder name, even when the project has a different name.

[Wrangler Direct Upload](https://developers.cloudflare.com/pages/platform/direct-upload/) discovers the sibling functions folder. Dashboard drag-and-drop of the inner `rootfall/` folder alone is suitable for offline play and direct personal keys. It omits the chat Function. For a Git-connected Pages project, use the repository root, Node 24.13+, build command `npm ci --ignore-scripts && npm run build:pages` and output `dist/rootfall`. The repository's `functions/api/chat.ts` is the source entry in that mode. Set `NODE_VERSION=24.13.0` and disable automatic dependency installation with `SKIP_DEPENDENCY_INSTALL=1` when using the explicit npm install step.

Choose a compatibility date of 2026-05-01 or later for the Function. The site uses web APIs. It needs no Node compatibility flag. The [Pages routing rules](https://developers.cloudflare.com/pages/functions/routing/) limit function invocations to `/api/chat`. Keep the included `_routes.json` in the published directory. Use the stable production hostname for actual play. Each preview URL, custom domain and browser profile has separate saves.

## Personal keys on Pages

Start a game, press **P → Live AI · Off**, then choose **Groq** or **Gemini**. Paste your own key into the password field, choose a model available to your account, set the request cap (1–100, default 20) and select **Use for this session**. Check model availability with [Groq](https://console.groq.com/docs/models) or [Gemini](https://ai.google.dev/gemini-api/docs/openai). You can play offline without entering anything.

The browser worker sends typed dialogue directly to the selected provider over HTTPS. No D1 or host credentials are needed for this mode. Keep the two provider origins in the published connection policy. Use a trusted deployment and a restricted key. Page scripts, extensions and browser debugging tools can potentially see a key in use. The game does not store it in saves, exports or web storage. Disconnect under **P → Live AI**, switch providers or reload to discard it. Each connection has its own attempt limit, including failed requests. This is not a billing limit. Provider terms and charges apply. A failure falls back to local dialogue without trying any other provider. Simulated requests passed in Chrome. Real keys, provider acceptance and cross-origin behavior remain unverified.

## Enable optional host-funded dialogue

1. Create one D1 database for usage counters. Run the contents of `cloudflare/budget.sql` (or the packaged `budget.sql`) in its SQL console. Add a [Pages D1 binding](https://developers.cloudflare.com/pages/functions/bindings/) named `AI_BUDGET` for production. Keep preview deployments unbound unless they have separate test budgets.
2. Configure one or more pairs in the Pages project's production settings. Mark API keys as encrypted secrets. Model IDs are ordinary environment variables. Select models available under your provider's own limits.

| Order | Secret | Model variable |
| --- | --- | --- |
| 1 | `GROQ_API_KEY` | `GROQ_MODEL` |
| 2 | `GEMINI_API_KEY` | `GEMINI_MODEL` |
| 3 | `OPENROUTER_API_KEY` | `OPENROUTER_MODEL` |

3. Redeploy after binding or secret changes. In a journey press **P → Live AI · Off → Enable shared dialogue**. Ask a nearby character a question using the text field. An online answer is labeled “Live AI”. If the player declines, is offline or reaches a limit, the authored “Offline guide” still works. Reloading starts offline. Turn it off in the same menu.

Live dialogue requires a new opt-in for the expanded context. Each typed request includes the NPC ID, question (up to 240 characters), trust, suspicion, up to six recent lines (including earlier offline exchanges), up to five ranked kingdom memories, four filtered fact IDs at most and selected flags such as crossing credentials and cargo. The Function supplies the character rules and checks the seven-field response. The browser sends no full save, journal, coordinates or cookies. Keep personal details out of conversations. The game checks actions locally before applying them. Older clients can still send the original two fields. Check the dialogue status for configuration, connection, quota or response errors. The kingdom campaign can be completed offline. Context flags can include rank and whether the current speaker is under review.

The Function requires an exact same-origin JSON POST, a Cloudflare client IP, configured credentials and a working counter binding. A missing configuration returns 503 and makes no provider call. The budget limits provider attempts to 30 per IP per UTC day and 300 per deployment database per UTC day. Each retry counts. It stores daily IP-derived bucket identifiers and counts. The first successful reservation of a new day clears older buckets. Users sharing an IP share a limit. Origin checks do not authenticate a player. The shared cap bounds model attempts even if a client bypasses the UI.

OpenRouter accepts only `openrouter/free` or IDs ending in `:free`. Check Groq and Gemini billing settings separately. Free allowances can change and public traffic can exhaust them. For zero provider usage, leave the secrets unset. Never put credentials into the browser build.

## Saves, updates and troubleshooting

- Open **Saved Journeys** on the game title screen to export all slots, import a trusted v2 JSON backup up to 8 MB, or recover the previous snapshot. Import replaces every slot after confirmation. Backups contain gameplay and conversation history. Store them privately.
- IndexedDB is scoped to a browser profile and origin. Private browsing, storage eviction or clearing site data may remove it. Export before switching domains or computers. There is no automatic cross-device sync. A storage persistence request is best effort.
- Close other game tabs before restoring. A stale tab must reload. Wait for the current interaction to finish before closing the game. Abrupt termination can lose the last movement batch.
- Once cached, the site starts offline in supported browsers. Use the browser's installation command if offered. Release updates precache the entire static set and wait for old tabs to close. Reopen online after deploying. The cache cleanup leaves IndexedDB untouched.
- After publishing, check the landing page, a hard reload of `/play`, offline Continue and a real door transition. Check DevTools for no gameplay API requests. With chat enabled, only typed questions should trigger POST requests. Check the provider dashboard separately for actual usage.
- The Node edition remains available via `npm start` on port 4173. It uses SQLite and real local MCP/A2A transports. The Pages edition simulates their rules in a browser worker. Saves never transfer automatically between editions.

## Updating an offline installation

Open the landing page at `/` while online. The new worker precaches the complete release before taking over and refreshing older landing pages. Already running games can finish without a forced restart. If a tab still shows the tree crest, close that tab and reopen the landing page. Look for **The Unbound Kingdom** and the crown and eye. Do not clear site data, which includes local saves. Use the same browser profile, host and port.

After building, run `node scripts/test-upgrade.mjs` to check an older cache, an offline reload and an IndexedDB marker in an isolated Chrome profile.
