# Local setup

Use a current Node 24 installation with npm. From the project root run `npm ci --ignore-scripts` then `npm start`. The game listens only on 127.0.0.1, default PORT 4173. Open http://127.0.0.1:4173 in Chrome with WebGL2. Restart after editing because the server strips types and loads the fixed asset list once. Node 24.13 prints experimental warnings for SQLite and type stripping.

The default SAVE is world.sqlite. Back it up with the process stopped. Retain the same hostname and browser profile to keep the HttpOnly save cookie. Use one tab and one server process per database. Closing the game abruptly can lose the latest movement batch. Journal actions include destructive reset with confirmation. Keep .env and saves private.

No remote account is required. For Groq, Gemini AI Studio, OpenRouter, Ollama or a trusted compatible endpoint see [provider configuration](PROVIDERS.md). Voice may involve external browser services, including microphone access on push-to-talk. Use synthetic dialogue only. For checks and troubleshooting see [testing](TESTING.md). Public deployment is outside this configuration.

Note: `http://127.0.0.1:4173` serves the redesigned **ROOTFALL v2** open world (`rf_game.ts`, `/api/v2`, SQLite `saves_v2`). Earlier legacy saves in `saves` remain untouched and preserved separately. Run `node rf_playtest.ts` to verify the v2 browser experience against an isolated temporary database on port `4197`.
