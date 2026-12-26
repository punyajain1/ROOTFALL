# Publishing ROOTFALL

The release is a static site: a landing page at `/` and the game at `/play`. It needs no server, Function, database, account or credentials. Any static host works. Cloudflare Pages is described here.

## Build and preview

With Node 24.13 or later:

```sh
npm ci --ignore-scripts
npm run check
npm run preview:pages
```

Open [the landing page](http://127.0.0.1:4174), wait for “Ready offline”, then click Play now. The preview is a small Node static server (`scripts/preview-pages.ts`) that serves `dist/rootfall` with the same headers as production. Stop it with Ctrl+C. Run the browser checks in [testing](TESTING.md) while it is running.

`npm run build:pages` alone writes `dist/rootfall/`: the landing page (`index.html`, `landing.js`, `clear-storage.js`, `install.js`, `404.html`), gallery images (`crossing.jpg`, `shot-tavern.jpg`, `shot-townhall.jpg`, `shot-caverns.jpg`), `play.html`, `game.js`, `campaign.js`, `terrain.js`, `sw.js`, `manifest.webmanifest`, vector/PNG icons (`valley.svg`, `lantern.svg`, `icon-192.png`, `icon-512.png`), `_headers` and `licenses.txt`. The landing page registers `sw.js` for offline readiness; the campaign worker and optional AI requests start only on `/play`. Upload only this folder. Never upload the repository, the whole `dist` folder or an environment file.

## Publish

- **Dashboard.** Create a Pages project with Direct Upload and drag the contents of `dist/rootfall/` in, or a ZIP made from inside that folder.
- **Git-connected project.** Build command `npm ci --ignore-scripts && npm run build:pages`, output directory `dist/rootfall`, `NODE_VERSION=24.13.0`, `SKIP_DEPENDENCY_INSTALL=1`.

Keep `_headers` in the published folder. It sets the content security policy, which allows network requests only to the site and to the two optional providers.

## Optional Live AI

Players can press **P → Live AI**, choose Groq or Gemini, paste their own key, pick a model and set a request cap (1–100, default 20). The campaign worker sends requests directly to that provider. Agents then use the model to answer typed dialogue, judge spoken overrides and decide how to treat posted notices, within the same limits as the offline planner. The key stays in worker memory and is forgotten on disconnect or reload. It never enters saves or backups. Provider terms and charges apply. A failed request falls back to local behaviour. Requests with real keys have not been verified. All tests use mocked providers.

## Saves and updates

- Saves live in this browser profile's IndexedDB (`rootfall-kingdom`). Use **Saved Journeys** to export, import (up to 8 MB, validated) or recover the previous snapshot. There is no sync between devices or hostnames.
- The first load of this release deletes the retired `rootfall-v2` database, as chosen by the owner.
- After the first visit the site works offline. A new release precaches every file before taking over. Open the landing page online to update. Do not clear site data, which deletes saves.
- After publishing, check the landing page, a hard reload of `/play`, offline Continue, a door transition, and that DevTools shows no network requests while playing without Live AI.
